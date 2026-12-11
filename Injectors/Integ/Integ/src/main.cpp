
#include <Windows.h>
#include <cstdio>
#include <cstdlib>
#include <algorithm>
#include <chrono>
#include <numeric>
#include <random>
#include <vector>

#include "patches.h"
#include "process.h"
#include "memory.h"
#include "shellcode.h"
#include "inject.h"
#include "external.h"

#define TARGET_EXE "RobloxPlayerBeta.exe" // target
#define TARGET_DLL "RobloxPlayerBeta.dll" // dll target
#define MODULE_DLL "Module.dll" // default when launched without an explicit name

static void die(const char* message)
{
    printf("[!] %s\n", message);
    printf("press enter to close\n");
    getchar();
    exit(1);
}

int main(int argc, char** argv)
{
    SetConsoleTitleA("Integ Injector - Latest Version");

    DWORD pid = argc > 1 ? (DWORD)strtoul(argv[1], nullptr, 10) : find_process(TARGET_EXE);
    const char* module_dll = (argc > 2 && argv[2] && argv[2][0]) ? argv[2] : MODULE_DLL;

    if (!pid)
        die("roblox aint running start it first");

    printf("[*] pid %lu\n", pid);
    HANDLE process = OpenProcess(PROCESS_ALL_ACCESS & ~PROCESS_TERMINATE, FALSE, pid);
    if (!process)
        die("OpenProcess failed run this as admin");
    uintptr_t module = module_base(process, TARGET_DLL);
    if (!module)
        die("RobloxPlayerBeta.dll not found wrong pid?");

    printf("[*] %s at 0x%llX\n", TARGET_DLL, (unsigned long long)module);

    // block the scanners before we touch anything
    int hooked = hook_external_scanners();
    printf("[*] external scanners hooked: %d\n", hooked);
    suspend_threads(pid, true);

    if (remap_section(process, module, ".byfron"))
        printf("[+] .byfron remapped as private memory\n");
    else
        printf("[!] .byfron remap failed continuing anyway\n");

    auto groups = GetPatches();
    std::vector<std::pair<uintptr_t, std::vector<uint8_t>>> patches;
    for (const Patch& group : groups) {
        for (uintptr_t rva : group.rvas)
            patches.emplace_back(rva, group.bytes);
    }

    const size_t count = patches.size();

    std::vector<size_t> order(count);
    std::iota(order.begin(), order.end(), 0);
    std::mt19937 rng((unsigned)std::chrono::high_resolution_clock::now().time_since_epoch().count());
    std::shuffle(order.begin(), order.end(), rng);

    int applied = 0;

    for (size_t index : order) {
        if (write_bytes(process, module + patches[index].first, patches[index].second))
            applied++;
    }

    printf("[+] patches applied %d/%zu\n", applied, count);

    suspend_threads(pid, false);

    if (!inject_dll(process, module_dll)) {
        CloseHandle(process);
        char failure[256]{};
        snprintf(failure, sizeof(failure),
            "injection failed: %s could not be loaded (looked in the injector working directory)", module_dll);
        die(failure);
    }

    printf("[+] %s injected good boy told ya this was tuffn", module_dll);

    CloseHandle(process);
    printf("press enter to close\n");
    getchar();

    return 0;
}
