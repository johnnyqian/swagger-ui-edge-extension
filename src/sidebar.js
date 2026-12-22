(function () {
  var ICONS = {
    project: '<path d="M1.8 5.4 8 2.6l6.2 2.8L8 8.2z"/><path d="M1.8 8.4 8 11.2l6.2-2.8"/><path d="M1.8 11.2 8 14l6.2-2.8"/>',
    folder: '<path d="M2.2 4.3c0-.7.6-1.3 1.3-1.3h3l1.2 1.3h4.8c.7 0 1.3.6 1.3 1.3v6.4c0 .7-.6 1.3-1.3 1.3H3.5c-.7 0-1.3-.6-1.3-1.3V4.3z"/>',
    spec: '<path d="M4 2.2h5.1L12.8 6v7.8H4V2.2z"/><path d="M9 2.5V6h3.5"/>',
    chevron: '<path d="M6 3.6 10.2 8 6 12.4"/>',
    plus: '<path d="M8 3.2v9.6M3.2 8h9.6"/>',
    unfold: '<path d="M3 4.2 8 8l5-3.8"/><path d="M3 8.2 8 12l5-3.8"/>',
    fold: '<path d="M3 7.8 8 4l5 3.8"/><path d="M3 11.8 8 8l5 3.8"/>',
    pencil: '<path d="M9.4 3.1 12.9 6.6 6.2 13.3H2.7V9.8z"/>',
    trash: '<path d="M3.2 4.3h9.6M6.1 4.2V2.8h3.8v1.4M4.5 4.3l.6 9h5.8l.6-9"/>',
    panel: '<rect x="2.2" y="2.6" width="11.6" height="10.8" rx="1.2"/><path d="M6.2 2.6v10.8"/>',
    settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    close: '<path d="M4 4l8 8M12 4l-8 8"/>',
    github: '<path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/>'
  };

  var root, resizer, app, onSelect, state;
  var ui = { query: "", bannerUrl: null, ignored: {}, scrollActive: false, dragId: null, suppressClick: false, status: null, failed: {}, loadTimer: 0 };

  function boot(options) {
    root = options.root;
    resizer = options.resizer;
    app = options.app;
    onSelect = options.onSelect || function () {};
    return SpecStorage.load().then(function (loaded) {
      state = loaded;
      ui.scrollActive = true;
      buildShell();
      applyChrome();
      renderBanner();
      renderTree();
      bindGlobal();
      var active = activeSpec();
      return { initialUrl: active ? active.url : SpecStorage.DEFAULT_URL };
    });
  }

  function el(tag, className) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  function svg(name, className) {
    var holder = document.createElement("span");
    var viewBox = name === "settings" ? "0 0 24 24" : "0 0 16 16";
    holder.innerHTML = '<svg viewBox="' + viewBox + '" aria-hidden="true" class="' + (className || "") + '">' + (ICONS[name] || "") + "</svg>";
    return holder.firstChild;
  }

  function iconButton(icon, label, onClick, extraClass) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "sb-icon-btn" + (extraClass ? " " + extraClass : "");
    button.setAttribute("aria-label", label);
    button.title = label;
    button.appendChild(svg(icon));
    button.addEventListener("click", function (event) {
      event.stopPropagation();
      onClick(event);
    });
    return button;
  }

  function textButton(label, className, onClick) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.addEventListener("click", onClick);
    return button;
  }

  function childrenOf(parentId) {
    return state.nodes.filter(function (node) {
      return node.parentId === parentId;
    }).sort(function (a, b) {
      var rank = (a.type === "folder" ? 0 : 1) - (b.type === "folder" ? 0 : 1);
      return rank || a.order - b.order || a.name.localeCompare(b.name, "zh");
    });
  }

  function find(id) {
    for (var i = 0; i < state.nodes.length; i++) {
      if (state.nodes[i].id === id) return state.nodes[i];
    }
    return null;
  }

  function activeSpec() {
    var node = state.activeSpecId ? find(state.activeSpecId) : null;
    return node && node.type === "spec" ? node : null;
  }

  function nextOrder(parentId) {
    var max = -1;
    state.nodes.forEach(function (node) {
      if (node.parentId === parentId && node.order > max) max = node.order;
    });
    return max + 1;
  }

  function specCount(folderId) {
    var count = 0;
    function walk(id) {
      childrenOf(id).forEach(function (node) {
        if (node.type === "spec") count += 1;
        else walk(node.id);
      });
    }
    walk(folderId);
    return count;
  }

  function folderPaths() {
    var result = [];
    function walk(parentId, prefix) {
      childrenOf(parentId).forEach(function (node) {
        if (node.type !== "folder") return;
        var path = prefix ? prefix + " / " + node.name : node.name;
        result.push({ id: node.id, path: path });
        walk(node.id, path);
      });
    }
    walk(null, "");
    return result;
  }

  function sameUrl(a, b) {
    return String(a || "").trim().replace(/\/$/, "") === String(b || "").trim().replace(/\/$/, "");
  }

  function findByUrl(url) {
    for (var i = 0; i < state.nodes.length; i++) {
      var node = state.nodes[i];
      if (node.type === "spec" && sameUrl(node.url, url)) return node;
    }
    return null;
  }

  function guessName(url) {
    try {
      var parsed = new URL(url);
      var parts = parsed.pathname.split("/").filter(Boolean);
      var last = (parts[parts.length - 1] || parsed.host).replace(/\.(json|yaml|yml)$/i, "");
      if (!last || last === "swagger" || last === "openapi") return parsed.host;
      return last.slice(0, 80);
    } catch (err) {
      return "";
    }
  }

  function validUrl(value) {
    try {
      var parsed = new URL(value);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch (err) {
      return false;
    }
  }

  function expandAncestors(id) {
    var node = find(id);
    while (node && node.parentId) {
      node = find(node.parentId);
      if (!node) break;
      node.expanded = true;
    }
  }

  function persist() {
    SpecStorage.save(state);
  }

  function selectSpec(node, reload) {
    state.activeSpecId = node.id;
    expandAncestors(node.id);
    ui.bannerUrl = null;
    ui.scrollActive = true;
    persist();
    applyChrome();
    renderBanner();
    renderTree();
    if (reload) onSelect(node);
  }

  function removeNode(id) {
    var drop = {};
    function mark(target) {
      drop[target] = true;
      state.nodes.forEach(function (node) {
        if (node.parentId === target) mark(node.id);
      });
    }
    mark(id);
    state.nodes = state.nodes.filter(function (node) {
      return !drop[node.id];
    });
    if (drop[state.activeSpecId]) state.activeSpecId = null;
  }

  function buildShell() {
    root.replaceChildren();
    var header = el("div", "sb-header");
    var title = el("div", "sb-title");
    title.textContent = "Specs";
    var add = iconButton("plus", "New project", openCreateProject, "sb-add");
    var settingsBtn = iconButton("settings", "Settings", openSettings, "sb-settings");
    var treeToggle = iconButton("unfold", "Expand all", toggleTree, "sb-tree-toggle");
    treeToggle.id = "sb-tree-toggle";
    var collapse = iconButton("panel", "Collapse sidebar", toggleCollapsed);
    collapse.id = "sb-collapse";
    header.append(title, add, treeToggle, settingsBtn, collapse);

    var banner = el("div", "sb-banner");
    banner.id = "sb-banner";
    banner.hidden = true;

    var searchWrap = el("label", "sb-search");
    var search = document.createElement("input");
    search.type = "search";
    search.id = "sb-search-input";
    search.placeholder = "Search projects or URLs";
    search.autocomplete = "off";
    search.spellcheck = false;
    search.setAttribute("aria-label", "Search projects or URLs");
    search.addEventListener("input", function () {
      ui.query = search.value.trim().toLowerCase();
      renderTree();
    });
    search.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        var match = firstMatchingSpec();
        if (match) selectSpec(match, true);
        return;
      }
      if (event.key === "Escape" && search.value) {
        event.preventDefault();
        search.value = "";
        ui.query = "";
        renderTree();
      }
    });
    searchWrap.appendChild(search);

    var tree = el("div", "sb-tree");
    tree.id = "sb-tree";
    tree.addEventListener("scroll", closeMenu);

    var status = el("div", "sb-status");
    status.id = "sb-status";
    status.hidden = true;

    root.append(header, banner, searchWrap, status, tree);

    if (resizer) resizer.addEventListener("mousedown", startResize);
  }

  function bindGlobal() {
    document.addEventListener("mousedown", function (event) {
      var menu = document.getElementById("sb-menu");
      if (!menu) return;
      if (menu.contains(event.target) || event.target.closest("[data-menu-toggle]")) return;
      closeMenu();
    });
    document.addEventListener("keydown", function (event) {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "f") {
        var search = document.getElementById("sb-search-input");
        if (search) {
          event.preventDefault();
          if (state.sidebarCollapsed) {
            state.sidebarCollapsed = false;
            persist();
            applyChrome();
            renderBanner();
          }
          search.focus();
          search.select();
        }
        return;
      }
      if (event.key !== "Escape") return;
      if (document.getElementById("sb-modal")) {
        closeDialog();
        return;
      }
      closeMenu();
    });
    document.addEventListener("mousemove", onPointerMove);
    document.addEventListener("mouseup", onPointerUp);
  }

  function applyChrome() {
    var collapsed = !!state.sidebarCollapsed;
    root.classList.toggle("is-collapsed", collapsed);
    app.style.setProperty("--sb-width", (state.sidebarWidth || 280) + "px");
    var collapse = document.getElementById("sb-collapse");
    if (collapse) {
      var label = collapsed ? "Expand sidebar" : "Collapse sidebar";
      collapse.setAttribute("aria-label", label);
      collapse.title = label;
    }
    if (resizer) resizer.hidden = collapsed;
  }

  function toggleCollapsed() {
    state.sidebarCollapsed = !state.sidebarCollapsed;
    closeMenu();
    persist();
    applyChrome();
    renderBanner();
    renderStatus();
  }

  function clearLoadTimer() {
    if (ui.loadTimer) {
      window.clearTimeout(ui.loadTimer);
      ui.loadTimer = 0;
    }
  }

  function beginLoad(url) {
    if (!url || !state) return;
    clearLoadTimer();
    var node = findByUrl(url);
    var key = specKey(url);
    var hadFailed = !!ui.failed[key];
    if (hadFailed) delete ui.failed[key];
    ui.status = {
      state: "loading",
      url: url,
      nodeId: node ? node.id : null,
      name: node ? node.name : (guessName(url) || url)
    };
    var pendingUrl = url;
    ui.loadTimer = window.setTimeout(function () {
      if (ui.status && ui.status.state === "loading" && sameUrl(ui.status.url, pendingUrl)) {
        failLoading("Timed out");
      }
    }, 20000);
    renderStatus();
    if (hadFailed) renderTree();
  }

  function completeLoad() {
    if (!ui.status || ui.status.state !== "loading") return;
    clearLoadTimer();
    ui.status.state = "idle";
    renderStatus();
  }

  function failLoading(message) {
    if (!ui.status || ui.status.state !== "loading") return;
    clearLoadTimer();
    ui.status.state = "error";
    ui.status.message = message || "Request failed";
    ui.failed[specKey(ui.status.url)] = ui.status.message;
    renderStatus();
    renderTree();
  }

  function handleResponse(response) {
    if (!ui.status || ui.status.state !== "loading") return;
    if (!response || !response.url) return;
    if (!sameUrl(response.url, ui.status.url)) return;
    if (response.ok) completeLoad();
    else failLoading("HTTP " + response.status);
  }

  function retryLoad() {
    if (!ui.status) return;
    var node = ui.status.nodeId ? find(ui.status.nodeId) : null;
    if (node && node.type === "spec") selectSpec(node, true);
    else onSelect({ url: ui.status.url });
  }

  function renderStatus() {
    var box = document.getElementById("sb-status");
    if (!box) return;
    box.replaceChildren();
    var status = ui.status;
    if (!status || status.state === "idle" || state.sidebarCollapsed) {
      box.hidden = true;
      box.className = "sb-status";
      return;
    }
    box.hidden = false;
    box.className = "sb-status is-" + status.state;
    if (status.state === "loading") {
      var spinner = el("span", "sb-spinner");
      spinner.setAttribute("aria-hidden", "true");
      var label = el("span", "sb-status-text");
      label.textContent = "Loading " + (status.name || status.url) + "…";
      label.title = status.url;
      box.append(spinner, label);
      return;
    }
    var copy = el("div", "sb-status-text");
    copy.textContent = "Failed to load " + (status.name || status.url) +
      (status.message ? " (" + status.message + ")" : "");
    copy.title = status.url;
    box.append(copy, textButton("Retry", "sb-primary sb-tiny", retryLoad));
  }

  function startResize(event) {
    if (state.sidebarCollapsed) return;
    event.preventDefault();
    var startX = event.clientX;
    var startW = state.sidebarWidth || 280;
    function move(ev) {
      state.sidebarWidth = Math.min(480, Math.max(220, startW + ev.clientX - startX));
      app.style.setProperty("--sb-width", state.sidebarWidth + "px");
    }
    function up() {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", up);
      document.body.classList.remove("sb-resizing");
      persist();
    }
    document.body.classList.add("sb-resizing");
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", up);
  }

  function renderBanner() {
    var banner = document.getElementById("sb-banner");
    if (!banner) return;
    banner.replaceChildren();
    if (!ui.bannerUrl || state.sidebarCollapsed) {
      banner.hidden = true;
      return;
    }
    banner.hidden = false;
    var kicker = el("div", "sb-banner-kicker");
    kicker.textContent = "Unsaved";
    var url = el("div", "sb-banner-url");
    url.textContent = ui.bannerUrl;
    url.title = ui.bannerUrl;
    var actions = el("div", "sb-banner-actions");
    actions.append(
      textButton("Save", "sb-primary sb-tiny", function () {
        openSaveExplored(ui.bannerUrl);
      }),
      textButton("Dismiss", "sb-ghost sb-tiny", function () {
        ui.ignored[ui.bannerUrl] = true;
        ui.bannerUrl = null;
        renderBanner();
      })
    );
    banner.append(kicker, url, actions);
  }

  function renderTree() {
    closeMenu();
    var tree = document.getElementById("sb-tree");
    if (!tree) return;
    var scroll = tree.scrollTop;
    tree.replaceChildren();

    var query = ui.query;
    var roots = childrenOf(null).filter(function (node) {
      return includeNode(node, query);
    });

    if (!state.nodes.length) {
      tree.appendChild(renderEmpty());
    } else if (!roots.length) {
      var none = el("div", "sb-empty");
      none.textContent = "No matching projects or URLs";
      tree.appendChild(none);
    } else {
      roots.forEach(function (node) {
        tree.appendChild(renderNode(node, query, false));
      });
    }

    tree.scrollTop = scroll;
    if (ui.scrollActive) {
      var active = tree.querySelector(".is-active");
      if (active) active.scrollIntoView({ block: "nearest" });
      ui.scrollActive = false;
    }
    syncTreeToggle();
  }

  function treeIsExpanded() {
    var folders = state.nodes.filter(function (node) {
      return node.type === "folder";
    });
    return folders.length > 0 && folders.every(function (node) {
      return node.expanded !== false;
    });
  }

  function toExportNode(node) {
    if (node.type === "spec") {
      return { name: node.name, url: node.url };
    }
    return {
      name: node.name,
      children: childrenOf(node.id).map(toExportNode)
    };
  }

  function exportTree() {
    var blob = new Blob([JSON.stringify(childrenOf(null).map(toExportNode), null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    var day = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = "swagger-specs-" + day + ".json";
    link.click();
    URL.revokeObjectURL(url);
  }

  function specKey(url) {
    return String(url || "").trim().replace(/\/+$/, "").replace(/#.*$/, "").toLowerCase();
  }

  function folderNamed(parentId, name) {
    for (var i = 0; i < state.nodes.length; i++) {
      var node = state.nodes[i];
      if (node.parentId === parentId && node.type === "folder" && node.name === name) return node;
    }
    return null;
  }

  function planMerge(importedNodes) {
    var known = {};
    state.nodes.forEach(function (node) {
      if (node.type === "spec") known[specKey(node.url)] = true;
    });
    var added = 0;
    var skipped = 0;
    importedNodes.forEach(function (node) {
      if (node.type !== "spec") return;
      if (known[specKey(node.url)]) skipped += 1;
      else {
        known[specKey(node.url)] = true;
        added += 1;
      }
    });
    return { added: added, skipped: skipped };
  }

  function applyMerge(importedNodes) {
    var known = {};
    state.nodes.forEach(function (node) {
      if (node.type === "spec") known[specKey(node.url)] = true;
    });
    var idMap = {};

    function resolvedParent(importedParentId) {
      if (!importedParentId) return null;
      return idMap[importedParentId] || null;
    }

    importedNodes.forEach(function (node) {
      var parentId = resolvedParent(node.parentId);
      if (node.type === "folder") {
        var folder = folderNamed(parentId, node.name);
        if (!folder) {
          folder = {
            id: SpecStorage.uid(),
            parentId: parentId,
            type: "folder",
            name: node.name,
            order: nextOrder(parentId),
            expanded: true
          };
          state.nodes.push(folder);
        } else {
          folder.expanded = true;
        }
        idMap[node.id] = folder.id;
        return;
      }
      var key = specKey(node.url);
      if (known[key]) return;
      state.nodes.push({
        id: SpecStorage.uid(),
        parentId: parentId,
        type: "spec",
        name: node.name,
        url: node.url,
        order: nextOrder(parentId)
      });
      known[key] = true;
    });
  }

  function openImport() {
    var input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    input.addEventListener("change", function () {
      var file = input.files && input.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var imported;
        try {
          imported = SpecStorage.prepareImport(String(reader.result || ""));
        } catch (err) {
          openDialog({
            title: "Import failed",
            message: err && err.message ? err.message : "Could not read that file.",
            submitLabel: "OK",
            onSubmit: function () {}
          });
          return;
        }
        var plan = planMerge(imported.nodes);
        var message = plan.added
          ? "Add " + plan.added + " spec" + (plan.added === 1 ? "" : "s") + " from " + file.name + "." +
            (plan.skipped ? " " + plan.skipped + " duplicate URL" + (plan.skipped === 1 ? "" : "s") + " will be skipped." : "")
          : "Every spec in " + file.name + " is already in the tree.";
        openDialog({
          title: "Import specs",
          message: message,
          submitLabel: plan.added ? "Merge" : "OK",
          onSubmit: function () {
            if (!plan.added) return;
            applyMerge(imported.nodes);
            persist();
            ui.scrollActive = true;
            renderTree();
          }
        });
      };
      reader.readAsText(file);
    });
    input.click();
  }

  function openSettings() {
    closeDialog();
    closeMenu();
    var manifest = chrome.runtime && chrome.runtime.getManifest ? chrome.runtime.getManifest() : {};
    var modal = el("div", "sb-modal");
    modal.id = "sb-modal";
    var dialog = el("div", "sb-dialog sb-settings-dialog");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    var head = el("div", "sb-settings-head");
    var title = el("h2", "sb-dialog-title");
    title.id = "sb-dialog-title";
    title.textContent = "Settings";
    dialog.setAttribute("aria-labelledby", "sb-dialog-title");
    head.append(title, iconButton("close", "Close", closeDialog, "sb-dialog-close"));

    var tabs = el("div", "sb-tabs");
    var dataPanel = el("div", "sb-tab-panel");
    var aboutPanel = el("div", "sb-tab-panel");
    aboutPanel.hidden = true;

    function showTab(name) {
      dataPanel.hidden = name !== "data";
      aboutPanel.hidden = name !== "about";
      tabs.querySelectorAll(".sb-tab").forEach(function (tab) {
        var selected = tab.dataset.tab === name;
        tab.classList.toggle("is-selected", selected);
        tab.setAttribute("aria-selected", selected ? "true" : "false");
      });
    }

    function addTab(name, label) {
      var tab = document.createElement("button");
      tab.type = "button";
      tab.className = "sb-tab";
      tab.dataset.tab = name;
      tab.setAttribute("role", "tab");
      tab.textContent = label;
      tab.addEventListener("click", function () { showTab(name); });
      tabs.appendChild(tab);
    }

    addTab("data", "Data");
    addTab("about", "About");

    dataPanel.append(
      settingsRow("Export", "Download the spec tree as JSON.", "Export", exportTree),
      settingsRow("Import", "Merge a JSON file into the tree. Duplicate URLs are skipped.", "Import", openImport)
    );

    var aboutHead = el("div", "sb-about");
    var aboutIcon = document.createElement("img");
    aboutIcon.className = "sb-about-icon";
    aboutIcon.alt = "";
    aboutIcon.src = chrome.runtime && chrome.runtime.getURL
      ? chrome.runtime.getURL("icons/icon128.png")
      : "../icons/icon128.png";
    var aboutText = el("div", "sb-about-text");
    var aboutName = el("div", "sb-about-name");
    aboutName.textContent = manifest.name || "Swagger UI";
    var aboutVersion = el("div", "sb-about-version");
    aboutVersion.textContent = "v" + (manifest.version || "1.2.2");
    aboutText.append(aboutName, aboutVersion);
    aboutHead.append(aboutIcon, aboutText);
    var aboutCopy = el("p", "sb-about-copy");
    aboutCopy.textContent = manifest.description || "Browse and organize OpenAPI specs in a local Swagger UI.";
    var repoUrl = "https://github.com/johnnyqian/swagger-ui-edge-extension";
    var aboutRepo = document.createElement("a");
    aboutRepo.className = "sb-about-repo";
    aboutRepo.href = repoUrl;
    aboutRepo.target = "_blank";
    aboutRepo.rel = "noopener noreferrer";
    aboutRepo.title = repoUrl;
    var repoLabel = el("span");
    repoLabel.textContent = "GitHub";
    aboutRepo.append(svg("github", "sb-github"), repoLabel);
    aboutPanel.append(aboutHead, aboutCopy, aboutRepo);

    dialog.append(head, tabs, dataPanel, aboutPanel);
    modal.addEventListener("mousedown", function (event) {
      if (event.target === modal) closeDialog();
    });
    dialog.addEventListener("mousedown", function (event) {
      event.stopPropagation();
    });
    modal.appendChild(dialog);
    document.body.appendChild(modal);
    showTab("data");
  }

  function settingsRow(title, copy, action, onClick) {
    var row = el("div", "sb-setting-row");
    var text = el("div", "sb-setting-text");
    var heading = el("div", "sb-setting-title");
    heading.textContent = title;
    var detail = el("p");
    detail.textContent = copy;
    text.append(heading, detail);
    row.append(text, textButton(action, "sb-ghost", onClick));
    return row;
  }

  function toggleTree() {
    var expanded = !treeIsExpanded();
    state.nodes.forEach(function (node) {
      if (node.type === "folder") node.expanded = expanded;
    });
    persist();
    renderTree();
  }

  function syncTreeToggle() {
    var button = document.getElementById("sb-tree-toggle");
    if (!button) return;
    var expanded = treeIsExpanded();
    var label = expanded ? "Collapse all" : "Expand all";
    button.title = label;
    button.setAttribute("aria-label", label);
    button.replaceChildren(svg(expanded ? "fold" : "unfold"));
    button.disabled = !state.nodes.some(function (node) {
      return node.type === "folder";
    });
  }

  function matches(node, query) {
    return (node.name + " " + (node.url || "")).toLowerCase().indexOf(query) !== -1;
  }

  function includeNode(node, query) {
    if (!query) return true;
    if (matches(node, query)) return true;
    return childrenOf(node.id).some(function (child) {
      return includeNode(child, query);
    });
  }

  function firstMatchingSpec() {
    if (!ui.query) return null;
    function walk(node) {
      if (node.type === "spec") return matches(node, ui.query) ? node : null;
      var kids = childrenOf(node.id);
      for (var i = 0; i < kids.length; i++) {
        var found = walk(kids[i]);
        if (found) return found;
      }
      return null;
    }
    var roots = childrenOf(null);
    for (var i = 0; i < roots.length; i++) {
      var found = walk(roots[i]);
      if (found) return found;
    }
    return null;
  }

  function appendHighlighted(container, text, query) {
    if (!query) {
      container.textContent = text;
      return;
    }
    var lower = String(text).toLowerCase();
    var start = 0;
    while (start < text.length) {
      var index = lower.indexOf(query, start);
      if (index === -1) {
        container.appendChild(document.createTextNode(text.slice(start)));
        break;
      }
      if (index > start) {
        container.appendChild(document.createTextNode(text.slice(start, index)));
      }
      var mark = document.createElement("mark");
      mark.className = "sb-mark";
      mark.textContent = text.slice(index, index + query.length);
      container.appendChild(mark);
      start = index + query.length;
    }
  }

  function renderEmpty() {
    var box = el("div", "sb-empty");
    var title = el("div", "sb-empty-title");
    title.textContent = "No projects yet";
    var copy = document.createElement("p");
    copy.textContent = "Group OpenAPI URLs by project and spec. The pane on the right is a temporary preview.";
    box.append(title, copy,
      textButton("New project", "sb-primary", openCreateProject),
      textButton("Add Petstore example", "sb-ghost", addDemo)
    );
    return box;
  }

  function renderNode(node, query, showAllChildren) {
    var wrap = el("div", "sb-node" + (node.type === "spec" ? " is-spec" : ""));
    var selfMatched = !!(query && matches(node, query));
    var revealChildren = showAllChildren || selfMatched;
    var isProject = node.type === "folder" && !node.parentId;
    var row = el("div", "sb-row" + (isProject ? " is-project" : node.type === "folder" ? " is-folder" : ""));
    if (node.id === state.activeSpecId) row.classList.add("is-active");
    row.dataset.id = node.id;

    var main = document.createElement("button");
    main.type = "button";
    main.className = "sb-main";
    var chevron = node.type === "folder"
      ? svg("chevron", "sb-chevron" + (isOpen(node, query) ? " is-open" : ""))
      : null;
    var glyph = svg(node.type === "spec" ? "spec" : isProject ? "project" : "folder", "sb-glyph");
    var text = el("span", "sb-main-text");
    var nameLine = el("span", "sb-name-line");
    var name = el("span", "sb-name");
    appendHighlighted(name, node.name, query);
    var failure = node.type === "spec" ? ui.failed[specKey(node.url)] : null;
    if (failure) {
      row.classList.add("is-failed");
      var badge = el("span", "sb-badge-error");
      badge.textContent = "!";
      badge.title = failure;
      nameLine.appendChild(badge);
    }
    name.addEventListener("mousedown", function (event) {
      if (query || event.button !== 0) return;
      pointerDrag = {
        nodeId: node.id,
        startX: event.clientX,
        startY: event.clientY,
        active: false
      };
    });
    nameLine.appendChild(name);
    text.appendChild(nameLine);
    if (chevron) main.appendChild(chevron);
    main.append(glyph, text);
    main.title = node.type === "spec" ? (failure ? node.url + " — " + failure : node.url) : node.name;
    main.addEventListener("click", function () {
      if (ui.suppressClick) {
        ui.suppressClick = false;
        return;
      }
      if (node.type === "folder") {
        node.expanded = !node.expanded;
        persist();
        renderTree();
        return;
      }
      selectSpec(node, true);
    });
    var actions = el("div", "sb-actions");
    if (node.type === "folder") {
      var menuBtn = iconButton("plus", "Add", function (event) {
        toggleMenu(node, event.currentTarget);
      });
      menuBtn.setAttribute("data-menu-toggle", "true");
      actions.appendChild(menuBtn);
    }
    actions.appendChild(iconButton("pencil", "Edit", function () {
      if (node.type === "folder") openEditFolder(node);
      else openEditSpec(node);
    }));
    actions.appendChild(iconButton("trash", "Delete", function () {
      openDelete(node);
    }));

    row.append(main, actions);
    wrap.appendChild(row);

    if (node.type === "folder" && (revealChildren || isOpen(node, query))) {
      var kids = childrenOf(node.id).filter(function (child) {
        return revealChildren || includeNode(child, query);
      });
      if (kids.length) {
        var list = el("div", "sb-children");
        kids.forEach(function (child) {
          list.appendChild(renderNode(child, query, revealChildren));
        });
        wrap.appendChild(list);
      }
    }
    return wrap;
  }

  function containsNode(folderId, nodeId) {
    var current = find(nodeId);
    while (current) {
      if (current.id === folderId) return true;
      current = current.parentId ? find(current.parentId) : null;
    }
    return false;
  }

  var pointerDrag = null;

  function onPointerMove(event) {
    if (!pointerDrag) return;
    var dx = event.clientX - pointerDrag.startX;
    var dy = event.clientY - pointerDrag.startY;
    if (!pointerDrag.active) {
      if (dx * dx + dy * dy < 16) return;
      pointerDrag.active = true;
      ui.dragId = pointerDrag.nodeId;
      ui.suppressClick = true;
      document.body.classList.add("sb-dragging");
      var source = document.querySelector('.sb-row[data-id="' + pointerDrag.nodeId + '"]');
      if (source) source.classList.add("is-dragging");
    }
    updatePointerDrop(event.clientX, event.clientY);
  }

  function onPointerUp() {
    if (!pointerDrag) return;
    var active = pointerDrag.active;
    var dragged = active ? find(pointerDrag.nodeId) : null;
    var drop = ui.projectDrop;
    pointerDrag = null;
    ui.dragId = null;
    ui.projectDrop = null;
    document.body.classList.remove("sb-dragging");
    hideDropLine();
    clearDropMarkers();
    if (active) {
      window.setTimeout(function () { ui.suppressClick = false; }, 0);
    }
    if (dragged && drop) moveNode(dragged, drop.target, drop.mode);
  }

  function updatePointerDrop(clientX, clientY) {
    var dragged = find(ui.dragId);
    if (!dragged) return;
    clearDropMarkers();
    if (isProject(dragged)) {
      var projectDrop = projectInsertion(clientY, dragged);
      ui.projectDrop = projectDrop;
      if (projectDrop) showDropLine(projectDrop);
      else hideDropLine();
      return;
    }
    hideDropLine();
    var under = document.elementFromPoint(clientX, clientY);
    var row = under && under.closest ? under.closest(".sb-row") : null;
    if (!row || !row.dataset.id) {
      ui.projectDrop = null;
      return;
    }
    var drop = resolveDrop(row, clientY, dragged, find(row.dataset.id));
    ui.projectDrop = drop;
    if (!drop) return;
    if (drop.mode === "into") {
      drop.marker.classList.add("is-drop-into");
      return;
    }
    var edge = drop.marker.getBoundingClientRect();
    var tree = document.getElementById("sb-tree").getBoundingClientRect();
    showDropLine({
      y: drop.mode === "before" ? edge.top : edge.bottom,
      left: tree.left + 12,
      width: Math.max(48, tree.width - 24)
    });
  }

  function projectInsertion(clientY, dragged) {
    var items = childrenOf(null).filter(function (node) {
      return isProject(node) && node.id !== dragged.id;
    });
    if (!items.length) return null;
    var tree = document.getElementById("sb-tree");
    var treeRect = tree.getBoundingClientRect();
    var chosen = null;
    for (var i = 0; i < items.length; i++) {
      var row = document.querySelector('.sb-row[data-id="' + items[i].id + '"]');
      if (!row || !row.parentElement) continue;
      var rect = row.parentElement.getBoundingClientRect();
      if (clientY < rect.top + rect.height / 2) {
        chosen = { target: items[i], mode: "before", y: rect.top };
        break;
      }
      chosen = { target: items[i], mode: "after", y: rect.bottom };
    }
    if (!chosen) return null;
    return {
      target: chosen.target,
      mode: chosen.mode,
      y: chosen.y,
      left: treeRect.left + 12,
      width: Math.max(48, treeRect.width - 24)
    };
  }

  function showDropLine(drop) {
    var line = document.getElementById("sb-drop-line");
    if (!line) {
      line = el("div", "sb-drop-line");
      line.id = "sb-drop-line";
      document.body.appendChild(line);
    }
    line.hidden = false;
    line.style.top = drop.y + "px";
    line.style.left = drop.left + "px";
    line.style.width = drop.width + "px";
  }

  function hideDropLine() {
    var line = document.getElementById("sb-drop-line");
    if (line) line.hidden = true;
  }

  function isProject(node) {
    return !!(node && node.type === "folder" && !node.parentId);
  }

  function resolveDrop(row, clientY, dragged, target) {
    if (!dragged || !target || dragged.id === target.id) return null;
    if (dragged.type === "folder" && containsNode(dragged.id, target.id)) return null;
    var rowRect = row.getBoundingClientRect();
    var rowRatio = rowRect.height ? (clientY - rowRect.top) / rowRect.height : 0.5;
    var mode = null;
    if (target.type === "folder" && rowRatio > 0.28 && rowRatio < 0.72) mode = "into";
    else if (dragged.type !== target.type) mode = null;
    else if (dragged.type === "spec" && !target.parentId) mode = null;
    else if (dragged.type === "folder" && target.parentId && containsNode(dragged.id, target.parentId)) mode = null;
    else mode = rowRatio < 0.5 ? "before" : "after";
    if (!mode) return null;
    return { mode: mode, target: target, marker: row };
  }

  function clearDropMarkers() {
    document.querySelectorAll(".is-drop-into").forEach(function (item) {
      item.classList.remove("is-drop-into");
    });
    if (!ui.dragId) {
      document.querySelectorAll(".is-dragging").forEach(function (item) {
        item.classList.remove("is-dragging");
      });
    }
  }

  function moveNode(dragged, target, mode) {
    if (mode === "into") {
      target.expanded = true;
      var siblings = state.nodes.filter(function (item) {
        return item.parentId === target.id && item.type === dragged.type && item.id !== dragged.id;
      });
      dragged.parentId = target.id;
      dragged.order = siblings.reduce(function (max, item) {
        return Math.max(max, item.order);
      }, -1) + 1;
    } else {
      var parentId = target.parentId;
      var ordered = state.nodes.filter(function (item) {
        return item.parentId === parentId && item.type === dragged.type && item.id !== dragged.id;
      }).sort(function (a, b) {
        return a.order - b.order || a.name.localeCompare(b.name, "zh");
      });
      var index = 0;
      for (var i = 0; i < ordered.length; i++) {
        if (ordered[i].id === target.id) {
          index = mode === "after" ? i + 1 : i;
          break;
        }
      }
      ordered.splice(index, 0, dragged);
      dragged.parentId = parentId;
      ordered.forEach(function (item, order) {
        item.order = order;
      });
    }
    expandAncestors(dragged.id);
    persist();
    ui.scrollActive = true;
    renderTree();
  }

  function isOpen(node, query) {
    return !!query || node.expanded !== false;
  }

  function toggleMenu(node, anchor) {
    var existing = document.getElementById("sb-menu");
    if (existing && existing.dataset.for === node.id) {
      closeMenu();
      return;
    }
    closeMenu();
    var menu = el("div", "sb-menu");
    menu.id = "sb-menu";
    menu.dataset.for = node.id;
    menu.append(
      textButton("Subfolder", "", function () {
        closeMenu();
        openCreateFolder(node.id);
      }),
      textButton("Spec", "", function () {
        closeMenu();
        openCreateSpec(node.id);
      })
    );
    document.body.appendChild(menu);
    var rect = anchor.getBoundingClientRect();
    var width = menu.offsetWidth;
    menu.style.top = Math.min(rect.bottom + 4, window.innerHeight - menu.offsetHeight - 8) + "px";
    menu.style.left = Math.max(8, rect.right - width) + "px";
  }

  function closeMenu() {
    var menu = document.getElementById("sb-menu");
    if (menu) menu.remove();
  }

  function closeDialog() {
    var modal = document.getElementById("sb-modal");
    if (modal) modal.remove();
  }

  function openDialog(config) {
    closeDialog();
    closeMenu();
    var modal = el("div", "sb-modal");
    modal.id = "sb-modal";
    var dialog = el("form", "sb-dialog" + (config.className ? " " + config.className : ""));
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    var title = el("h2", "sb-dialog-title");
    title.id = "sb-dialog-title";
    title.textContent = config.title;
    dialog.setAttribute("aria-labelledby", "sb-dialog-title");
    dialog.appendChild(title);

    if (config.message) {
      var message = el("p", "sb-dialog-message");
      message.textContent = config.message;
      dialog.appendChild(message);
    }

    var fields = {};
    (config.fields || []).forEach(function (field) {
      var label = el("label", "sb-field");
      var caption = document.createElement("span");
      caption.textContent = field.label;
      label.appendChild(caption);
      var input;
      if (field.type === "select") {
        input = document.createElement("select");
        (field.options || []).forEach(function (option) {
          var item = document.createElement("option");
          item.value = option.value;
          item.textContent = option.label;
          input.appendChild(item);
        });
      } else {
        input = document.createElement("input");
        input.type = field.type || "text";
        input.placeholder = field.placeholder || "";
        input.autocomplete = "off";
        input.spellcheck = false;
        if (field.readonly) input.readOnly = true;
      }
      input.value = field.value || "";
      input.required = !!field.required;
      label.appendChild(input);
      if (field.suggestions && field.suggestions.length) {
        label.appendChild(renderSuggestions(input, field.suggestions));
      }
      fields[field.key] = input;
      dialog.appendChild(label);
    });

    var actions = el("div", "sb-dialog-actions");
    var cancel = textButton("Cancel", "sb-ghost", function (event) {
      event.preventDefault();
      closeDialog();
    });
    var submit = document.createElement("button");
    submit.type = "submit";
    submit.className = config.danger ? "sb-danger" : "sb-primary";
    submit.textContent = config.submitLabel || "Save";
    actions.append(cancel, submit);
    dialog.appendChild(actions);

    dialog.addEventListener("submit", function (event) {
      event.preventDefault();
      var values = {};
      Object.keys(fields).forEach(function (key) {
        values[key] = fields[key].value.trim();
      });
      var error = config.validate ? config.validate(values, fields) : null;
      if (error) return;
      closeDialog();
      config.onSubmit(values);
    });

    modal.addEventListener("mousedown", function (event) {
      if (event.target === modal) closeDialog();
    });
    dialog.addEventListener("mousedown", function (event) {
      event.stopPropagation();
    });
    modal.appendChild(dialog);
    document.body.appendChild(modal);
    var first = dialog.querySelector("input, select, button");
    if (first) first.focus();
    if (config.afterRender) config.afterRender(fields);
  }

  var SPEC_NAME_TAGS = ["PROD", "STG", "DEV", "UAT", "TEST", "QA"];

  function renderSuggestions(input, suggestions) {
    var tags = el("div", "sb-tags");
    suggestions.forEach(function (suggestion) {
      var tag = document.createElement("button");
      tag.type = "button";
      tag.className = "sb-tag";
      tag.textContent = suggestion;
      tag.addEventListener("click", function () {
        input.value = suggestion;
        showError(input, "");
        syncSuggestion(tags, suggestion);
        input.focus();
      });
      tags.appendChild(tag);
    });
    input.addEventListener("input", function () {
      syncSuggestion(tags, input.value.trim());
    });
    syncSuggestion(tags, input.value.trim());
    return tags;
  }

  function syncSuggestion(tags, value) {
    tags.querySelectorAll(".sb-tag").forEach(function (tag) {
      tag.classList.toggle("is-selected", tag.textContent === value);
    });
  }

  function showError(input, message) {
    input.classList.toggle("is-invalid", !!message);
    var next = input.nextElementSibling;
    if (next && next.classList.contains("sb-field-error")) next.remove();
    if (!message) return;
    var error = el("div", "sb-field-error");
    error.textContent = message;
    input.after(error);
  }

  function requireName(values, fields) {
    if (!values.name) {
      showError(fields.name, "Name is required");
      return true;
    }
    showError(fields.name, "");
    return false;
  }

  function requireUrl(values, fields) {
    if (!values.url || !validUrl(values.url)) {
      showError(fields.url, "Enter an http or https URL");
      return true;
    }
    showError(fields.url, "");
    return false;
  }

  function openCreateProject() {
    openDialog({
      title: "New project",
      fields: [
        { key: "name", label: "Project name", required: true }
      ],
      validate: requireName,
      onSubmit: function (values) {
        state.nodes.push({
          id: SpecStorage.uid(),
          parentId: null,
          type: "folder",
          name: values.name,
          order: nextOrder(null),
          expanded: true
        });
        persist();
        renderTree();
      }
    });
  }

  function openCreateFolder(parentId) {
    openDialog({
      title: parentId ? "New subfolder" : "New project",
      fields: [{ key: "name", label: "Name", required: true }],
      validate: requireName,
      onSubmit: function (values) {
        var parent = parentId ? find(parentId) : null;
        if (parent) parent.expanded = true;
        state.nodes.push({
          id: SpecStorage.uid(),
          parentId: parentId,
          type: "folder",
          name: values.name,
          order: nextOrder(parentId),
          expanded: true
        });
        persist();
        renderTree();
      }
    });
  }

  function openCreateSpec(parentId) {
    openSpecDialog({
      title: "New spec",
      parentId: parentId,
      onSubmit: function (values) {
        var parent = find(values.parentId);
        if (parent) parent.expanded = true;
        var spec = {
          id: SpecStorage.uid(),
          parentId: values.parentId,
          type: "spec",
          name: values.name,
          url: values.url,
          order: nextOrder(values.parentId)
        };
        state.nodes.push(spec);
        selectSpec(spec, true);
      }
    });
  }

  function openEditFolder(node) {
    openDialog({
      title: node.parentId ? "Edit folder" : "Edit project",
      fields: [{ key: "name", label: "Name", value: node.name, required: true }],
      validate: requireName,
      onSubmit: function (values) {
        node.name = values.name;
        persist();
        applyChrome();
        renderTree();
      }
    });
  }

  function openEditSpec(node) {
    openSpecDialog({
      title: "Edit spec",
      name: node.name,
      url: node.url,
      parentId: node.parentId,
      excludeId: node.id,
      onSubmit: function (values) {
        node.name = values.name;
        node.url = values.url;
        if (node.parentId !== values.parentId) {
          node.parentId = values.parentId;
          node.order = nextOrder(values.parentId);
          expandAncestors(node.id);
        }
        if (state.activeSpecId === node.id) selectSpec(node, true);
        else {
          persist();
          renderTree();
        }
      }
    });
  }

  function openSpecDialog(config) {
    var folders = folderPaths();
    if (!folders.length) {
      openCreateProject();
      return;
    }
    openDialog({
      title: config.title,
      className: "sb-spec-dialog",
      fields: [
        { key: "name", label: "Spec name", value: config.name || "", required: true, placeholder: "e.g. stg", suggestions: config.name ? null : SPEC_NAME_TAGS },
        { key: "url", label: "OpenAPI URL", type: "url", value: config.url || "", required: true },
        {
          key: "parentId",
          label: "Place in",
          type: "select",
          value: config.parentId || folders[0].id,
          options: folders.map(function (folder) {
            return { value: folder.id, label: folder.path };
          })
        }
      ],
      validate: function (values, fields) {
        if (requireName(values, fields)) return true;
        if (requireUrl(values, fields)) return true;
        var key = specKey(values.url);
        var duplicate = state.nodes.some(function (node) {
          return node.type === "spec" && node.id !== config.excludeId && specKey(node.url) === key;
        });
        if (duplicate) {
          showError(fields.url, "This URL is already in the sidebar");
          return true;
        }
        showError(fields.url, "");
        if (!find(values.parentId)) {
          showError(fields.parentId, "Choose a folder");
          return true;
        }
        return false;
      },
      afterRender: function (fields) {
        if (config.name || !fields.url) return;
        fields.url.addEventListener("blur", function () {
          if (!fields.name.value.trim()) fields.name.value = guessName(fields.url.value);
        });
      },
      onSubmit: config.onSubmit
    });
  }

  function openSaveExplored(url) {
    var folders = folderPaths();
    var fields = [
      { key: "name", label: "Spec name", value: guessName(url), required: true },
      { key: "url", label: "OpenAPI URL", type: "url", value: url, readonly: true }
    ];
    if (!folders.length) {
      fields.unshift({ key: "project", label: "Project name", required: true });
    } else {
      fields.push({
        key: "parentId",
        label: "Place in",
        type: "select",
        value: folders[0].id,
        options: folders.map(function (folder) {
          return { value: folder.id, label: folder.path };
        })
      });
    }
    openDialog({
      title: "Save to sidebar",
      fields: fields,
      validate: function (values, fieldEls) {
        if (values.project !== undefined && !values.project) {
          showError(fieldEls.project, "Project name is required");
          return true;
        }
        if (requireName(values, fieldEls)) return true;
        return false;
      },
      onSubmit: function (values) {
        var parentId = values.parentId;
        if (!parentId) {
          parentId = SpecStorage.uid();
          state.nodes.push({
            id: parentId,
            parentId: null,
            type: "folder",
            name: values.project,
            order: nextOrder(null),
            expanded: true
          });
        }
        var spec = {
          id: SpecStorage.uid(),
          parentId: parentId,
          type: "spec",
          name: values.name,
          url: url,
          order: nextOrder(parentId)
        };
        state.nodes.push(spec);
        var parent = find(parentId);
        if (parent) parent.expanded = true;
        state.activeSpecId = spec.id;
        ui.bannerUrl = null;
        ui.scrollActive = true;
        persist();
        applyChrome();
        renderBanner();
        renderTree();
      }
    });
  }

  function openDelete(node) {
    var count = node.type === "folder" ? specCount(node.id) : 0;
    var message = node.type === "spec"
      ? "Delete spec \"" + node.name + "\"? This only removes it from the sidebar."
      : "Delete " + (node.parentId ? "folder" : "project") + " \"" + node.name + "\"?" +
        (count ? " " + count + " spec" + (count === 1 ? "" : "s") + " inside will also be deleted." : " This empty folder will be removed.");
    openDialog({
      title: "Delete",
      message: message,
      submitLabel: "Delete",
      danger: true,
      onSubmit: function () {
        removeNode(node.id);
        persist();
        applyChrome();
        renderTree();
      }
    });
  }

  function addDemo() {
    var folderId = SpecStorage.uid();
    var spec = {
      id: SpecStorage.uid(),
      parentId: folderId,
      type: "spec",
      name: "Petstore",
      url: SpecStorage.DEFAULT_URL,
      order: 0
    };
    state.nodes.push({
      id: folderId,
      parentId: null,
      type: "folder",
      name: "Example",
      order: nextOrder(null),
      expanded: true
    });
    state.nodes.push(spec);
    selectSpec(spec, true);
  }

  function noteExploredUrl(url) {
    if (!url || !state) return;
    var existing = findByUrl(url);
    if (existing) {
      ui.bannerUrl = null;
      if (state.activeSpecId !== existing.id) {
        state.activeSpecId = existing.id;
        expandAncestors(existing.id);
        ui.scrollActive = true;
        persist();
        applyChrome();
        renderTree();
      }
      renderBanner();
      return;
    }
    if (ui.ignored[url]) return;
    ui.bannerUrl = url;
    renderBanner();
  }

  window.SpecSidebar = {
    boot: boot,
    beginLoad: beginLoad,
    completeLoad: completeLoad,
    handleResponse: handleResponse,
    noteExploredUrl: noteExploredUrl
  };
})();
