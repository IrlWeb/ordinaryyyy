#pragma once

#include <Windows.h>
#include <string>

// both side have to match or the stub read junk dll_path first then the function
struct inject_context {
    char dll_path[MAX_PATH];
    decltype(&LoadLibraryA) load_library;
};

bool inject_dll(HANDLE process, const std::string& dll_name);
