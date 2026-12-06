/**
 * Browser UI-tester mock for Z4 Client.
 * Only installs when Tauri runtime is absent.
 */
(function () {
  "use strict";
  if (window.__TAURI_INTERNALS__) return;

  let cbSeq = 1000;
  let eventIdSeq = 1;
  const eventListeners = new Map();
  const LS_FOLDERS = "z4-ui-tester-folders";

  function transformCallback(callback, once) {
    const id = cbSeq++;
    window["_" + id] = (...args) => {
      try {
        if (typeof callback === "function") callback(...args);
      } finally {
        if (once) delete window["_" + id];
      }
    };
    return id;
  }

  function emitEvent(event, payload) {
    for (const [, rec] of eventListeners) {
      if (rec.event !== event) continue;
      const fn = window["_" + rec.handlerId];
      if (typeof fn === "function") fn({ event, id: rec.id, payload });
    }
  }

  const windowDefaults = {
    is_maximized: false,
    is_minimized: false,
    is_visible: true,
    is_focused: true,
    is_decorated: false,
    is_resizable: true,
    is_maximizable: true,
    is_minimizable: true,
    is_closable: true,
    is_fullscreen: false,
    is_always_on_top: false,
    is_enabled: true,
    is_content_protected: false,
    scale_factor: 1,
    inner_size: { width: 1180, height: 720 },
    outer_size: { width: 1180, height: 720 },
    inner_position: { x: 80, y: 60 },
    outer_position: { x: 80, y: 60 },
    theme: "dark",
    title: "Z4 Client",
    cursor_position: { x: 0, y: 0 },
    available_monitors: [],
    current_monitor: null,
    primary_monitor: null,
    monitor_from_point: null,
    get_all_windows: [{ label: "main" }],
    activity_name: null,
    scene_identifier: null,
  };

  function defaultFolders() {
    return {
      workspace: {
        "main.lua": `-- Z4 UI Tester\nprint("Z4 ready")\n`,
      },
      scripts: {
        "infinite_yield.lua": `loadstring(game:HttpGet("https://raw.githubusercontent.com/EdgeIY/infiniteyield/master/source"))()\n`,
        "demo.lua": `print("Hello from Z4")\nwarn("This is a browser UI preview")\n`,
      },
      autoexecute: {},
    };
  }

  function loadFolders() {
    try {
      const raw = localStorage.getItem(LS_FOLDERS);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return defaultFolders();
  }

  function saveFolders(data) {
    localStorage.setItem(LS_FOLDERS, JSON.stringify(data));
  }

  let folders = loadFolders();
  let attached = false;
  let clients = [];

  const sampleHub = [
    {
      id: "demo-1",
      title: "Infinite Yield",
      author: "Edge",
      game: "Universal",
      image: "",
      views: 2400000,
      key_system: false,
      verified: true,
      content: 'print("Infinite Yield")',
      raw_url: null,
    },
    {
      id: "demo-2",
      title: "Dex Explorer",
      author: "Lore",
      game: "Universal",
      image: "",
      views: 980000,
      key_system: false,
      verified: true,
      content: 'print("Dex")',
      raw_url: null,
    },
    {
      id: "demo-3",
      title: "Auto Farm Pro",
      author: "zzz",
      game: "Blox Fruits",
      image: "",
      views: 420000,
      key_system: true,
      verified: false,
      content: 'print("farm")',
      raw_url: null,
    },
    {
      id: "demo-4",
      title: "ESP Pack",
      author: "night",
      game: "Universal",
      image: "",
      views: 155000,
      key_system: false,
      verified: true,
      content: 'print("esp")',
      raw_url: null,
    },
  ];

  const sampleGames = [
    {
      place_id: 2753915549,
      universe_id: 994732206,
      name: "Blox Fruits",
      creator: "Gamer Robot Inc",
      playing: 820000,
      visits: 45000000000,
      likes: 9800000,
      dislikes: 420000,
      favorites: 12000000,
      max_players: 12,
      description: "Sample game for UI testing.",
      created: "2019-01-01",
      created_ts: 1546300800,
      image: "",
      game_url: "https://www.roblox.com/games/2753915549",
    },
    {
      place_id: 142823291,
      universe_id: 66654135,
      name: "Murder Mystery 2",
      creator: "Nikilis",
      playing: 210000,
      visits: 18000000000,
      likes: 7600000,
      dislikes: 310000,
      favorites: 9000000,
      max_players: 12,
      description: "Sample game for UI testing.",
      created: "2014-01-01",
      created_ts: 1388534400,
      image: "",
      game_url: "https://www.roblox.com/games/142823291",
    },
    {
      place_id: 4924922222,
      universe_id: 2052970782,
      name: "Brookhaven RP",
      creator: "Wolfpaq",
      playing: 450000,
      visits: 30000000000,
      likes: 8200000,
      dislikes: 280000,
      favorites: 8000000,
      max_players: 12,
      description: "Sample game for UI testing.",
      created: "2020-04-01",
      created_ts: 1585699200,
      image: "",
      game_url: "https://www.roblox.com/games/4924922222",
    },
  ];

  const sampleUsers = [
    {
      id: 1,
      name: "Builderman",
      display_name: "Builderman",
      has_verified_badge: true,
      description: "Z4 UI tester sample user.",
      created: "2006",
      created_ts: 1136073600,
      followers: 12000000,
      following: 12,
      friends: 40,
      presence: "Offline",
      presence_detail: "",
      last_place_id: 0,
      avatar: "",
      profile_url: "https://www.roblox.com/users/1/profile",
    },
    {
      id: 156,
      name: "Roblox",
      display_name: "Roblox",
      has_verified_badge: true,
      description: "Official account (preview).",
      created: "2006",
      created_ts: 1136073600,
      followers: 50000000,
      following: 0,
      friends: 0,
      presence: "Online",
      presence_detail: "",
      last_place_id: 0,
      avatar: "",
      profile_url: "https://www.roblox.com/users/156/profile",
    },
  ];

  let accounts = [
    {
      id: "preview-1",
      user_id: 424242,
      username: "z4_preview",
      display_name: "Z4 Preview",
      avatar: "",
      note: "Browser UI tester account",
    },
  ];

  let previewPremium = { active: false, expires_at: null };
  const appMocks = {
    // Preview identity is local to this browser-only mock, never a server login.
    auth_me: () => ({ id: "ui-preview", email: "preview@example.invalid", discord_username: "UI preview", discord_authorized: true, discord_screening_pending: false, premium: previewPremium }),
    auth_login: () => ({ id: "ui-preview", email: "preview@example.invalid", discord_username: "UI preview", discord_authorized: true, discord_screening_pending: false, premium: previewPremium }),
    auth_logout: () => null,
    auth_redeem_key: ({ key }) => {
      previewPremium = { active: true, expires_at: new Date(Date.now() + 86_400_000).toISOString() };
      return previewPremium;
    },
    set_discord_page: () => null,
    disable_corner_rounding: () => null,
    send_script: (p) => {
      const script = (p && p.script) || "";
      console.info("[z4-mock] execute", script.slice(0, 120));
      setTimeout(() => {
        emitEvent("console_log", {
          kind: "print",
          message: "[UI Tester] Script executed (mock)",
        });
      }, 120);
      return null;
    },
    launch_injector: () => {
      attached = true;
      clients = [{ pid: 18432, name: "RobloxPlayerBeta.exe" }];
      emitEvent("attach_status", { attached: true });
      return "C:\\\\Users\\\\Preview\\\\Z4\\\\injector.exe";
    },
    save_script: () => null,
    list_folder: (p) => {
      const folder = (p && p.folder) || "scripts";
      const map = folders[folder] || {};
      return Object.keys(map).map((name) => ({
        name,
        size: String(map[name] || "").length,
      }));
    },
    list_editor_entries: (p) => {
      const map = folders[p.folder] || {};
      const prefix = p.path ? `${p.path}/` : "";
      const entries = new Map();
      for (const [path, content] of Object.entries(map)) {
        if (!path.startsWith(prefix)) continue;
        const tail = path.slice(prefix.length);
        if (!tail) continue;
        const name = tail.split("/")[0];
        const is_dir = tail.includes("/") || content === null;
        entries.set(name, { name, is_dir, size: is_dir ? 0 : String(content).length });
      }
      return [...entries.values()].sort((a, b) => Number(b.is_dir) - Number(a.is_dir) || a.name.localeCompare(b.name));
    },
    create_editor_folder: (p) => {
      if (!folders[p.folder]) folders[p.folder] = {};
      const map = folders[p.folder];
      const prefix = p.parent ? `${p.parent}/` : "";
      let name = "New folder";
      let number = 2;
      const occupied = Object.keys(map).map((path) => path.toLowerCase());
      while (occupied.some((path) => path === `${prefix}${name}`.toLowerCase() || path.startsWith(`${prefix}${name}/`.toLowerCase()))) {
        name = `New folder (${number++})`;
      }
      map[prefix + name] = null;
      saveFolders(folders);
      return name;
    },
    rename_editor_folder: ({ folder, path, name }) => {
      const map = folders[folder] || {};
      if (!name || /[\\/:*?<>|"]|[. ]$/.test(name)) throw "Invalid folder name";
      const target = path.slice(0, path.lastIndexOf("/") + 1) + name;
      const inside = (file, dir) => file === dir || file.startsWith(`${dir}/`);
      const entries = Object.entries(map);
      const children = entries.filter(([file]) => inside(file, path));
      if (!children.length || map[path] != null) throw "Folder not found";
      if (entries.some(([file]) => !inside(file, path) && inside(file.toLowerCase(), target.toLowerCase()))) throw "A file or folder with that name already exists";
      for (const [file] of children) delete map[file];
      for (const [file, value] of children) map[target + file.slice(path.length)] = value;
      saveFolders(folders);
      return null;
    },
    remove_editor_folder: (p) => {
      const map = folders[p.folder] || {};
      if (Object.keys(map).some((name) => name.startsWith(`${p.path}/`))) throw "Only empty folders can be removed";
      delete map[p.path]; saveFolders(folders); return null;
    },
    save_folder_file: (p) => {
      const folder = p.folder;
      const name = p.name;
      if (!folders[folder]) folders[folder] = {};
      folders[folder][name] = p.content ?? "";
      saveFolders(folders);
      return null;
    },
    rename_folder_file: (p) => {
      const map = folders[p.folder] || {};
      if (!(p.oldName in map)) throw `File not found: ${p.oldName}`;
      map[p.newName] = map[p.oldName];
      delete map[p.oldName];
      saveFolders(folders);
      return null;
    },
    delete_folder_file: (p) => {
      const map = folders[p.folder] || {};
      delete map[p.name];
      saveFolders(folders);
      return null;
    },
    read_folder_file: (p) => {
      const map = folders[p.folder] || {};
      if (!(p.name in map)) throw `File not found: ${p.name}`;
      return map[p.name];
    },
    hub_search: (p) => {
      const q = String((p && p.query) || "")
        .trim()
        .toLowerCase();
      let scripts = sampleHub.slice();
      if (q) {
        scripts = scripts.filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.game.toLowerCase().includes(q) ||
            s.author.toLowerCase().includes(q),
        );
      }
      return {
        scripts,
        max_pages: 1,
        source: (p && p.source) || "scriptblox",
        next_cursor: null,
      };
    },
    hub_fetch_raw: () => 'print("fetched raw script")',
    roblox_popular_games: () => sampleGames,
    roblox_search_games: (p) => {
      const q = String((p && p.query) || "")
        .trim()
        .toLowerCase();
      if (!q) return sampleGames;
      return sampleGames.filter((g) => g.name.toLowerCase().includes(q));
    },
    roblox_search_users: (p) => {
      const q = String((p && p.query) || "")
        .trim()
        .toLowerCase();
      if (!q) return sampleUsers;
      return sampleUsers.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.display_name.toLowerCase().includes(q),
      );
    },
    roblox_join_place: () => null,
    detect_launchers: () => ["roblox", "bloxstrap"],
    scripts_dir: () => "C:\\\\Users\\\\Preview\\\\Z4\\\\scripts",
    folder_dir_path: (p) => `C:\\\\Users\\\\Preview\\\\Z4\\\\${(p && p.folder) || "scripts"}`,
    mcp_info: () => ({
      running: true,
      transport: "stdio",
      bridgeUrl: "http://127.0.0.1:49152/rpc",
      discoveryPath: "C:\\Users\\Preview\\AppData\\Roaming\\Z4Client\\mcp-bridge.json",
      adapterPath: "C:\\Users\\Preview\\Downloads\\Z4\\mcp\\server.py",
      tools: [
        { name: "z4_capabilities", access: "Read", summary: "Describe available tools, parameters, limits and freshness." },
        { name: "z4_status", access: "Read", summary: "Read version, sign-in, runtime, clients and attachment state." },
        { name: "z4_list_tabs", access: "Read", summary: "List client or saved in-game editor tabs." },
        { name: "z4_read_tab", access: "Read", summary: "Read a bounded range from one existing tab." },
        { name: "z4_read_console", access: "Read", summary: "Read and filter recent client or in-game console output." },
        { name: "z4_attach", access: "Action", summary: "Attach the verified runtime to an already-running game." },
      ],
    }),
    kill_clients: () => {
      const n = clients.length;
      clients = [];
      attached = false;
      return n;
    },
    check_attached: () => ({ attached }),
    list_clients: () => clients.slice(),
    accounts_list: () => accounts.slice(),
    accounts_add: (p) => {
      const cookie = String((p && p.cookie) || "").trim();
      if (!cookie) throw "Cookie required";
      const info = {
        id: `acc-${Date.now()}`,
        user_id: 1000 + accounts.length,
        username: `user_${accounts.length + 1}`,
        display_name: `Preview ${accounts.length + 1}`,
        avatar: "",
        note: "",
      };
      accounts.push(info);
      return info;
    },
    accounts_remove: (p) => {
      accounts = accounts.filter((a) => a.id !== p.id);
      return null;
    },
    accounts_launch: () => {
      throw "Roblox launch is mocked in the browser UI tester";
    },
  };

  async function invoke(cmd, payload = {}) {
    if (cmd.startsWith("plugin:window|")) {
      const action = cmd.slice("plugin:window|".length);
      if (Object.prototype.hasOwnProperty.call(windowDefaults, action)) {
        return windowDefaults[action];
      }
      return null;
    }

    if (cmd.startsWith("plugin:webviewWindow|") || cmd.startsWith("plugin:webview|")) {
      return null;
    }

    if (cmd === "plugin:event|listen") {
      const id = eventIdSeq++;
      eventListeners.set(id, {
        id,
        event: payload.event,
        handlerId: payload.handler,
      });
      return id;
    }

    if (cmd === "plugin:event|unlisten") {
      eventListeners.delete(payload.eventId);
      return null;
    }

    if (cmd === "plugin:event|emit" || cmd === "plugin:event|emit_to") {
      emitEvent(payload.event, payload.payload);
      return null;
    }

    if (cmd === "plugin:opener|open_url") {
      if (payload && payload.url) window.open(payload.url, "_blank", "noopener,noreferrer");
      return null;
    }

    if (cmd === "plugin:opener|open_path") {
      console.info("[z4-mock] open_path", payload && payload.path);
      return null;
    }

    if (cmd.startsWith("plugin:")) return null;

    if (Object.prototype.hasOwnProperty.call(appMocks, cmd)) {
      return appMocks[cmd](payload);
    }

    console.warn("[z4-mock] unhandled invoke:", cmd, payload);
    return null;
  }

  window.__TAURI_INTERNALS__ = {
    metadata: {
      currentWindow: { label: "main" },
      currentWebview: { label: "main" },
    },
    transformCallback,
    invoke,
    ipc() {},
    postMessage() {},
    unregisterCallback() {},
    convertFileSrc(filePath) {
      return filePath;
    },
  };

  window.__TAURI_EVENT_PLUGIN_INTERNALS__ = {
    unregisterListener() {},
  };

  window.isTauri = true;
  document.documentElement.classList.add("z4-browser-preview");

  console.info("[z4-mock] Browser UI tester ready");
})();
