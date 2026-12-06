#include "process.h"

#include <TlHelp32.h>
#include <Psapi.h>
#include <aclapi.h>
#include <sddl.h>
#include <vector>
#include <cstring>

#pragma comment(lib, "psapi.lib")
#pragma comment(lib, "advapi32.lib")

// find the game by its name
DWORD find_process(const char* exe_name)
{
    HANDLE snapshot = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
    if (snapshot == INVALID_HANDLE_VALUE)
        return 0;

    PROCESSENTRY32 entry{};
    entry.dwSize = sizeof(entry);

    DWORD pid = 0;

    if (Process32First(snapshot, &entry)) {
        do {
            if (_stricmp(entry.szExeFile, exe_name) == 0) {
                pid = entry.th32ProcessID;
                break;
            }
        } while (Process32Next(snapshot, &entry));
    }

    CloseHandle(snapshot);
    return pid;
}

// get where a file sit inside the game
uintptr_t module_base(HANDLE process, const char* module_name)
{
    HMODULE modules[1024];
    DWORD needed = 0;

    if (!EnumProcessModulesEx(process, modules, sizeof(modules), &needed, LIST_MODULES_ALL))
        return 0;

    for (DWORD i = 0; i < needed / sizeof(HMODULE); i++) {
        char name[MAX_PATH]{};

        if (!GetModuleBaseNameA(process, modules[i], name, sizeof(name)))
            continue;

        if (_stricmp(name, module_name) == 0)
            return (uintptr_t)modules[i];
    }

    return 0;
}

// get a function address from inside the game not from here
uintptr_t remote_export(HANDLE process, uintptr_t module, const char* name)
{
    IMAGE_DOS_HEADER dos{};
    if (!ReadProcessMemory(process, (LPCVOID)module, &dos, sizeof(dos), nullptr))
        return 0;

    if (dos.e_magic != IMAGE_DOS_SIGNATURE)
        return 0;

    IMAGE_NT_HEADERS nt{};
    if (!ReadProcessMemory(process, (LPCVOID)(module + dos.e_lfanew), &nt, sizeof(nt), nullptr))
        return 0;

    auto& directory = nt.OptionalHeader.DataDirectory[IMAGE_DIRECTORY_ENTRY_EXPORT];
    if (!directory.VirtualAddress || directory.Size < sizeof(IMAGE_EXPORT_DIRECTORY))
        return 0;

    IMAGE_EXPORT_DIRECTORY exports{};
    if (!ReadProcessMemory(process, (LPCVOID)(module + directory.VirtualAddress), &exports, sizeof(exports), nullptr))
        return 0;

    if (!exports.NumberOfNames || exports.NumberOfNames > 0x8000)
        return 0;

    std::vector<DWORD> names(exports.NumberOfNames);
    std::vector<WORD> ordinals(exports.NumberOfNames);
    std::vector<DWORD> functions(exports.NumberOfFunctions);

    if (!ReadProcessMemory(process, (LPCVOID)(module + exports.AddressOfNames), names.data(), names.size() * sizeof(DWORD), nullptr))
        return 0;

    if (!ReadProcessMemory(process, (LPCVOID)(module + exports.AddressOfNameOrdinals), ordinals.data(), ordinals.size() * sizeof(WORD), nullptr))
        return 0;

    if (!ReadProcessMemory(process, (LPCVOID)(module + exports.AddressOfFunctions), functions.data(), functions.size() * sizeof(DWORD), nullptr))
        return 0;

    char buffer[256];

    for (size_t i = 0; i < names.size(); i++) {
        if (!ReadProcessMemory(process, (LPCVOID)(module + names[i]), buffer, sizeof(buffer), nullptr))
            continue;

        buffer[sizeof(buffer) - 1] = '\0';

        if (strcmp(buffer, name) != 0)
            continue;

        WORD index = ordinals[i];
        if (index >= functions.size())
            return 0;

        return module + functions[index];
    }

    return 0;
}

// leftover never call
void set_path_acl(const char* path, bool allow)
{
    PSECURITY_DESCRIPTOR descriptor = nullptr;
    PACL dacl = nullptr;

    LPCWSTR sddl = allow ? L"D:(A;;FA;;;WD)" : L"D:(D;;FA;;;WD)";

    wchar_t wide[MAX_PATH]{};
    if (!MultiByteToWideChar(CP_UTF8, 0, path, -1, wide, MAX_PATH))
        return;

    if (!ConvertStringSecurityDescriptorToSecurityDescriptorW(sddl, SDDL_REVISION_1, &descriptor, nullptr))
        return;

    BOOL present = FALSE;
    BOOL defaulted = FALSE;
    GetSecurityDescriptorDacl(descriptor, &present, &dacl, &defaulted);

    SetNamedSecurityInfoW(wide, SE_FILE_OBJECT,
        DACL_SECURITY_INFORMATION | PROTECTED_DACL_SECURITY_INFORMATION,
        nullptr, nullptr, dacl, nullptr);

    LocalFree(descriptor);
}
