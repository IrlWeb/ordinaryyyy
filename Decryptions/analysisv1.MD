# RobloxPlayerBeta\_decrypted.exe — Analysis Report

## PE identity

| Field | Value |
| --- | --- |
| ImageBase | `0x140000000` |
| SizeOfImage | `0x0A085000` (160 MB) |
| EntryPoint RVA | `0x063C8C70` |
| Compiler | MSVC 19.29.30154 (GRDK June 2024 Update 2) |
| Timestamp | `0x328FB7FF` |
| Architecture | x86-64, PE32+ |

---

## Hyperion / Byfron

Hyperion is fully statically linked — no `Hyperion*.dll` entries in the IAT. The only artifacts:

- **`.byfron` section** (RVA `0x0A07D000`): contains the string `RobloxPlayerBeta.dll` + `run` — this is the module identity record that Hyperion verifies on load.
- **`tempest` section** (RVA `0x0A07C000`, 4 virtual bytes): magic `0x229D85B3`, remainder `0xCC` fill.

Hyperion functions cannot be extracted statically from this file — all anticheat code lives inside `.text` with no strings and no exports. Reversing it requires dynamic analysis: TLS callbacks, kernel callbacks (`PsSetLoadImageNotifyRoutine` etc.), page guard handlers.

---

## Sections

| Name | RVA | VSize | Notes |
| --- | --- | --- | --- |
| `.text` | `0x00001000` | `0x06806D2C` | Code (104 MB) |
| `.rodata` | `0x06808000` | `0x000008F0` |  |
| `.rdata` | `0x06809000` | `0x01D2BE32` | Read-only data / strings (29 MB) |
| `.data` | `0x08535000` | `0x01630250` | Globals / GVar singletons (22 MB) |
| `.pdata` | `0x09B66000` | `0x0031BC60` | Exception table |
| `.didat` | `0x09E82000` | `0x00000178` |  |
| `CPADinfo` | `0x09E83000` | `0x00000038` |  |
| `_RDATA` | `0x09E84000` | `0x00000230` |  |
| `ls` | `0x09E85000` | `0x00020F70` |  |
| `.xbld` | `0x09EA6000` | `0x000001BD` | Build metadata |
| `.rsrc` | `0x09EA7000` | `0x000B9CB8` | Resources |
| `.reloc` | `0x09F61000` | `0x0011AC34` | Relocations |
| `tempest` | `0x0A07C000` | `0x00000014` | Hyperion magic: `0x229D85B3` |
| `.byfron` | `0x0A07D000` | `0x00000252` | Hyperion tag: `RobloxPlayerBeta.dll` |
| `.idata` | `0x0A07E000` | `0x00006400` | Import table |

---

## Luau VM — RVAs Extracted from File

All values are file-derived RVAs. `VA = ImageBase (0x140000000) + RVA`.

### Strings (.rdata)

| String | RVA | VA |
| --- | --- | --- |
| `"Failed to create Lua state"` | `0x0768CCB0` | `0x14768CCB0` |
| `"setfenv"` | `0x0768CCA8` | `0x14768CCA8` |
| `"getfenv"` | `0x0768CEA0` | `0x14768CEA0` |
| `"loadstring"` | `0x0768CED0` | `0x14768CED0` |
| `"newproxy"` | `0x076AD2D0` | `0x1476AD2D0` |
| `"warn"` | `0x0768CE7C` | `0x14768CE7C` |
| `"require"` | `0x0768CE88` | `0x14768CE88` |
| `"collectgarbage"` | `0x0768CE90` | `0x14768CE90` |
| `"printidentity"` | `0x0768CEC0` | `0x14768CEC0` |
| `"spawn"` | `0x0768CEB4` | `0x14768CEB4` |
| `"tick"` | `0x0768CF3C` | `0x14768CF3C` |

### Engine Class Strings (.rdata)

| Class | RVA | VA |
| --- | --- | --- |
| `"ScriptContext"` | `0x075CA4C0` | `0x1475CA4C0` |
| `"TaskScheduler"` | `0x075A22B8` | `0x1475A22B8` |
| `"DataModel"` | `0x06A59483` | `0x146A59483` |
| `"Workspace"` | `0x0758FB61` | `0x14758FB61` |
| `"Players"` | `0x06A03C46` | `0x146A03C46` |
| `"ReplicatedStorage"` | `0x0759CC1E` | `0x14759CC1E` |
| `"LocalScript"` | `0x06A73280` | `0x146A73280` (approx) |
| `"ModuleScript"` | `0x06A73290` | `0x146A73290` (approx) |

### Functions (confirmed by xref + prologue scan)

| Function | RVA | VA | How Found |
| --- | --- | --- | --- |
| `ScriptContext::ctor` | `0x014DD940` | `0x1414DD940` | xref → `"ScriptContext"` string at `0x014DDCEA` |
| `lua_newstate_wrapper` | `0x04EE4E90` | `0x144EE4E90` | call after `"Failed to create Lua state"` lea at `0x0204EDB0` |
| `Luau_global_register` | `0x01D8E9A0` | `0x141D8E9A0` | called at `loadstring` reg `0x02134368`, `setfenv` reg `0x021376C8` |
| `TaskScheduler_fn` | `0x03683940` | `0x143683940` | xref → `"TaskScheduler"` string at `0x03683A31` |

### Luau\_global\_register Signature

Derived from call sites at the global registration block:

```
Luau_global_register(
    lua_State*       L,
    const char*      name,
    int              capability_mask,
    const char*      namespace,
    lua_CFunction    fn
);
```

### Capability Mask

Visible in the global registration code: `AND r11d, 0x00008000` — this is the capability mask for unprivileged functions. The mask varies per-global; exact values per function require tracing each `Luau_global_register` call in IDA.

---

## Unknown / Needs Verification

| Item | Status |
| --- | --- |
| `lua_pcall` / `lua_resume` / `luaD_throw` RVAs | No strings — needs AOB pattern scan in IDA |
| `lua_State` struct field offsets | Live process only — ReClass on bp at `ScriptContext::ctor` |
| DataModel singleton pointer in `.data` | Live memory scan or trace `game` from `getfenv(0)` stack |
| `Proto`, `Closure`, `TValue` field offsets | Live process — ReClass |
| All Hyperion function RVAs | Dynamic analysis only |
| getfenv/setfenv security identity thread offset | Dynamic analysis only |

---

## Next Steps

1. **IDA / Binary Ninja** — rebase to `0x140000000`
   - Jump to `0x01D8E9A0` (`Luau_global_register`) → xref all callers → full globals table with capability masks
   - Jump to `0x014DD940` (`ScriptContext::ctor`) → recover field layout
   - Jump to `0x04EE4E90` → find the inner `lua_newstate` alloc call, recover `lua_State` allocation size
2. **x64dbg** — attach to live `RobloxPlayerBeta.exe`
   - BP at VA `0x1414DD940` (`ScriptContext::ctor`) → `rcx` = `this` → dump in ReClass → extract `lua_State*` offset
3. **PE-bear / CFF Explorer**
   - Open TLS Directory → `AddressOfCallbacks` → first few TLS callbacks are likely Hyperion init
4. **lua\_newstate exact entry**
   - Inside `0x04EE4E90`, the first `E8` call matching the pattern `48 89 4C 24 08 ... E8` is `lua_newstat``e`

