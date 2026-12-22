(function () {
  var KEY = "specTree";
  var DEFAULT_URL = "https://petstore.swagger.io/v2/swagger.json";

  function validUrl(value) {
    try {
      var parsed = new URL(String(value || "").trim());
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch (err) {
      return false;
    }
  }

  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function empty() {
    return {
      activeSpecId: null,
      sidebarCollapsed: false,
      sidebarWidth: 280,
      nodes: []
    };
  }

  function storageArea(name) {
    return new Promise(function (resolve, reject) {
      if (!window.chrome || !chrome.storage || !chrome.storage[name]) {
        reject(new Error("chrome.storage." + name + " is unavailable"));
        return;
      }
      resolve(chrome.storage[name]);
    });
  }

  function storageGet(area, keys) {
    return storageArea(area).then(function (store) {
      return new Promise(function (resolve, reject) {
        store.get(keys, function (items) {
          if (chrome.runtime && chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }
          resolve(items || {});
        });
      });
    });
  }

  function storageSet(area, value) {
    return storageArea(area).then(function (store) {
      return new Promise(function (resolve, reject) {
        store.set(value, function () {
          if (chrome.runtime && chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }
          resolve();
        });
      });
    });
  }

  function normalize(raw) {
    var state = empty();
    if (!raw || typeof raw !== "object") return state;

    state.sidebarCollapsed = !!raw.sidebarCollapsed;
    var width = Number(raw.sidebarWidth);
    if (width >= 220 && width <= 480) state.sidebarWidth = width;

    var byId = {};
    var nodes = Array.isArray(raw.nodes) ? raw.nodes : [];
    nodes.forEach(function (node) {
      if (!node || !node.id) return;
      if (node.type !== "folder" && node.type !== "spec") return;
      if (node.type === "spec" && !validUrl(node.url)) return;
      var name = String(node.name || "").trim().slice(0, 80);
      byId[String(node.id)] = {
        id: String(node.id),
        parentId: node.parentId ? String(node.parentId) : null,
        type: node.type,
        name: name || (node.type === "folder" ? "Untitled folder" : "Untitled"),
        url: node.type === "spec" ? String(node.url).trim() : undefined,
        order: Number.isFinite(Number(node.order)) ? Number(node.order) : 0,
        expanded: node.type === "folder" ? node.expanded !== false : undefined
      };
    });

    function dropInvalid() {
      var changed = false;
      Object.keys(byId).forEach(function (id) {
        var node = byId[id];
        if (!node.parentId) return;
        var parent = byId[node.parentId];
        if (!parent || parent.type !== "folder") {
          delete byId[id];
          changed = true;
        }
      });
      return changed;
    }

    function depth(id, guard) {
      var node = byId[id];
      if (!node || !node.parentId || guard > 32) return guard;
      return depth(node.parentId, guard + 1);
    }

    Object.keys(byId).forEach(function (id) {
      if (depth(id, 0) > 24) delete byId[id];
    });
    while (dropInvalid()) {}

    state.nodes = Object.keys(byId).map(function (id) {
      return byId[id];
    });
    if (raw.activeSpecId && byId[raw.activeSpecId] && byId[raw.activeSpecId].type === "spec") {
      state.activeSpecId = raw.activeSpecId;
    }
    return state;
  }

  function labelFromUrl(url) {
    try {
      var parsed = new URL(url);
      var parts = parsed.pathname.split("/").filter(Boolean);
      var last = (parts[parts.length - 1] || parsed.host).replace(/\.(json|yaml|yml)$/i, "");
      if (!last || last === "swagger" || last === "openapi") return parsed.host;
      return last.slice(0, 80);
    } catch (err) {
      return "Last opened";
    }
  }

  function withLegacyUrl(state, url) {
    if (!url) return state;
    var folderId = uid();
    var specId = uid();
    state.nodes.push({
      id: folderId,
      parentId: null,
      type: "folder",
      name: "Ungrouped",
      order: 0,
      expanded: true
    });
    state.nodes.push({
      id: specId,
      parentId: folderId,
      type: "spec",
      name: labelFromUrl(url),
      url: url,
      order: 0
    });
    state.activeSpecId = specId;
    return state;
  }

  function load() {
    return storageGet("local", KEY).then(function (local) {
      if (local[KEY]) return normalize(local[KEY]);
      return storageGet("sync", "url").then(function (sync) {
        var state = withLegacyUrl(empty(), sync.url);
        return save(state).then(function () {
          return state;
        });
      }).catch(function () {
        return empty();
      });
    }).catch(function (err) {
      console.warn("Spec tree storage unavailable, using memory only.", err);
      return empty();
    });
  }

  function save(state) {
    var copy = JSON.parse(JSON.stringify(state));
    return storageSet("local", { specTree: copy }).catch(function (err) {
      console.warn("Failed to save spec tree.", err);
    });
  }

  function flattenTree(items, parentId, nodes) {
    items.forEach(function (item, index) {
      if (!item || typeof item !== "object" || !item.name) return;
      var id = uid();
      if (Array.isArray(item.children)) {
        nodes.push({
          id: id,
          parentId: parentId,
          type: "folder",
          name: String(item.name),
          order: index,
          expanded: true
        });
        flattenTree(item.children, id, nodes);
        return;
      }
      if (!validUrl(item.url)) return;
      nodes.push({
        id: id,
        parentId: parentId,
        type: "spec",
        name: String(item.name),
        url: String(item.url).trim(),
        order: index
      });
    });
  }

  function prepareImport(raw) {
    if (typeof raw === "string") raw = JSON.parse(raw);
    if (!Array.isArray(raw)) {
      throw new Error("This file does not contain a spec tree.");
    }
    var nodes = [];
    flattenTree(raw, null, nodes);
    return normalize({
      nodes: nodes,
      activeSpecId: null
    });
  }

  window.SpecStorage = {
    DEFAULT_URL: DEFAULT_URL,
    load: load,
    save: save,
    uid: uid,
    prepareImport: prepareImport
  };
})();
