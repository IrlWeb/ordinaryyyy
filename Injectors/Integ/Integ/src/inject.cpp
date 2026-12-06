#include "inject.h"

#include <filesystem>
#include <cstring>

#include "process.h"
#include "shellcode.h"
#include "thread_pool.h"

// fake address in the stub we swap it for the real one
#define CONTEXT_SENTINEL 0x1000000000ull

// stop the compiler touching this we copy the bytes
#pragma optimize("", off)
__declspec(noinline) static void loader_stub()
{
    auto* ctx = (inject_context*)CONTEXT_SENTINEL;
    ctx->load_library(ctx->dll_path);
}
#pragma optimize("", on)

// put our stuff in the game copy the stub fix the address run it
bool inject_dll(HANDLE process, const std::string& dll_name)
{
    std::error_code error;
    auto path = std::filesystem::current_path(error) / dll_name;

    if (error || !std::filesystem::exists(path))
        return false;

    std::string full = path.string();

    inject_context ctx{};
    if (full.size() >= sizeof(ctx.dll_path))
        return false;

    strcpy_s(ctx.dll_path, full.c_str());

    uintptr_t remote_ctx = (uintptr_t)VirtualAllocEx(process, nullptr, sizeof(inject_context),
        MEM_COMMIT | MEM_RESERVE, PAGE_READWRITE);

    if (!remote_ctx)
        return false;

    uintptr_t kernel32 = module_base(process, "kernel32.dll");
    if (!kernel32)
        return false;

    ctx.load_library = (decltype(&LoadLibraryA))remote_export(process, kernel32, "LoadLibraryA"); // cool loadlbirary
    if (!ctx.load_library)
        return false;

    if (!WriteProcessMemory(process, (PVOID)remote_ctx, &ctx, sizeof(ctx), nullptr))
        return false;

    auto code = copy_function((uintptr_t)loader_stub);

    // if the copy too short it broke and we jump into nothing
    if (code.size() < 16)
        return false;

    rebase_pointer(code, CONTEXT_SENTINEL, remote_ctx);

    uintptr_t remote_code = (uintptr_t)VirtualAllocEx(process, nullptr, code.size(),
        MEM_COMMIT | MEM_RESERVE, PAGE_EXECUTE_READWRITE);

    if (!remote_code)
        return false;

    if (!WriteProcessMemory(process, (PVOID)remote_code, code.data(), code.size(), nullptr))
        return false;

    if (!run_in_thread_pool(process, (PVOID)remote_code))
        return false;

    // wait for the dll to show up 10 sec is plenty ig idk
    for (int i = 0; i < 10000; i++) {
        if (module_base(process, dll_name.c_str()))
            return true;

        Sleep(1);
    }

    return false;
}
