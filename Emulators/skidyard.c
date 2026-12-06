#include <windows.h>

BOOL WINAPI DllMain(HINSTANCE h, DWORD r, LPVOID x){
    if(r == DLL_PROCESS_ATTACH)
        MessageBoxA(0, "join discord.gg/skidyard for leaks + skidding materials", "skidyard", MB_OK);
    return TRUE;
}
