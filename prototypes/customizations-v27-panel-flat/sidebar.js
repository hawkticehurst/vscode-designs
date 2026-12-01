/* V27 — The session's Customizations panel, one flat list.
   - Needs attention lists sign-ins and errors, each with its button; those servers leave the list while they show.
   - Everything else is one list, by name: plugins, MCP servers and extensions that contribute agent tools. Rows don't
     say what type they are; the sub-line says where each comes from.
   - Switches save for the workspace or for the user (everywhere), never one session; a row's menu can also turn it off
     or on in just this workspace. Extension tool sets switch for the user only and share their state with Manage → Tools.
   - Plugins start collapsed. */
import { store } from "./scope-store.js";
import { toast, openMenu } from "./panel-shell.js";
import { CONNECTIONS, PLUGINS, USER_SKILLS, K, polOf, iconHtml, subs, envOf, hooks } from "./env.js?v=13";
import { USAGE, layout, saveLayout, money } from "./usage.js?v=6";
import { TOOLSETS, toolSetState, setToolSetOn, snapshotToolSet, restoreToolSet } from "./scale.js?v=100";
const { esc } = window.CUST;
const { HARNESSES, TYPES, WORKSPACES, resolve, workspaceLabel } = window.SCOPE;

const skey = () => store.session?.id || "new";
const hereKey = () => K(store.scope.environment, store.scope.harness);
// On/off is saved per workspace (it applies to every session there) or for the user (everywhere); a workspace choice wins.
const wsOn = new Map(), userOn = new Map();
const wsMap = (w = store.scope.workspace) => { if (!wsOn.has(w)) wsOn.set(w, new Map()); return wsOn.get(w); };
const hasWs = () => !!WORKSPACES[store.scope.workspace];
const defOn = (it) => (it.kind === "toolset" ? true : it.kind === "plugin" ? !it.disabled : it.kind === "file" ? !it.blocked : polOf(it).v !== "off");
const userLevel = (it) => (it.kind === "toolset" ? toolSetState(it.setId).on : userOn.has(it.id) ? userOn.get(it.id) : defOn(it));
const ownOn = (it) => (it.kind !== "toolset" && hasWs() && wsMap().has(it.id) ? wsMap().get(it.id) : userLevel(it));
// The repo's own files only switch in the workspace; tool sets only for the user (as in Manage → Tools); everything else for the user unless the workspace overrides it.
const repoOwned = (it) => it.kind === "file" && it.src === "Workspace";
const userOnly = (it) => it.kind === "toolset";
const wsOverride = (it) => hasWs() && wsMap().has(it.id) && wsMap().get(it.id) !== userLevel(it);
const parentOf = (it) => it.origin?.plugin || it.parent;
const isOn = (it) => ownOn(it) && (!parentOf(it) || ownOn(parentOf(it)));
const NEEDS = {
  signin: { status: "Not signed in", action: "Sign In", attr: "data-sb-signin", cls: "is-warn", icon: "warning" },
  error: { status: "Couldn't start", action: "Show Output", attr: "data-sb-output", cls: "is-error", icon: "error" },
};
const WS_TYPES = ["skills", "instructions", "agents", "hooks"];
const FIRST = 5;
const WIDE = 520;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
// Extensions that contribute agent tools, as rows; their switch turns the extension's tools on or off (as in Manage → Tools).
const TOOL_ITEMS = TOOLSETS.extension.map((t) => ({ kind: "toolset", id: `tools:${t.id}`, setId: t.id, name: t.name, icon: t.icon, locked: !!t.locked, origin: "Extension",
  get src() { const s = toolSetState(t.id); return `${t.publisher ? `${t.publisher} extension` : "Extension"} · ${s.enabled > 0 && s.enabled < s.count ? `${s.enabled} of ${s.count} tools` : plural(s.count, "tool")}`; } }));
const typeIcon = (t) => TYPES.find((x) => x.id === t)?.icon || "file";
// V23 tries three looks for the panel's rows and controls: tree (a VS Code view), checklist, and status first.
const LOOK = (() => { const q = new URLSearchParams(location.search).get("look"); return ["tree", "checklist", "status"].includes(q) ? q : window.PANEL_CONFIG?.look || "tree"; })();

export function mountSidebar(root, opts) {
  root.innerHTML = `<div class="sb-panel cv-panel pt-panel"><div class="pt-top" hidden></div><div class="cp-scroll pt-scroll"></div></div>`;
  const $ = (s) => root.querySelector(s);
  // Sections start open (collapsed lists the closed ones); plugins and Show More rows start closed (expanded lists the open ones).
  const collapsed = new Set(), expanded = new Set();
  const isClosedByDefault = (key) => key.startsWith("item:") || key.startsWith("more:");
  let wide = false, filterQ = "";
  const files = new Map();

  // A plugin's skills and other files (every plugin-sourced row in the data belongs to the Security plugin).
  function pluginFiles(p) {
    if (p.id !== "security") return [];
    return window.SCOPE.items.filter((x) => x.source === "plugin" && WS_TYPES.includes(x.type)).map((x) => {
      const id = `pfile:${x.path || x.name}`;
      if (!files.has(id)) files.set(id, { kind: "file", id, type: x.type, name: x.name, path: x.path, parent: p });
      return files.get(id);
    });
  }
  function sourceOf(it) {
    if (it.src) return it.src;
    const p = parentOf(it);
    if (p) return p.id === "security" ? "Security plugin" : p.name;
    if (it.kind === "plugin") return "Marketplace";
    if (it.workspace) return "Workspace";
    return "User";
  }

  // ---- What each row says and can do, shared by every look ----
  const needOf = (it) => (!it.blocked && NEEDS[it.state] && isOn(it) ? NEEDS[it.state] : null);
  const canToggle = (it) => !it.locked && !it.blocked && !(parentOf(it) && !ownOn(parentOf(it)));
  function statusInfo(it) {
    const p = parentOf(it);
    if (it.blocked) return { text: esc(it.blocked.badge), cls: "is-muted" };
    if (p && !ownOn(p)) return { text: "Off with plugin", cls: "is-muted" };
    const own = !repoOwned(it) && wsOverride(it);
    if (!ownOn(it)) return { text: own ? "Off in this workspace" : "Off", cls: "is-muted" };
    if (NEEDS[it.state]) { const n = NEEDS[it.state]; return { text: n.status, cls: n.cls, icon: n.icon }; }
    if (own) return { text: "On in this workspace", cls: "is-muted" };
    if (it.state === "stopped") return { text: "On demand", cls: "is-muted" };
    return null;
  }
  const statusHtml = (s) => (s ? `<span class="ct-status ${s.cls}">${s.icon ? `<span class="codicon codicon-${s.icon}" aria-hidden="true"></span>` : ""}<span class="ct-label">${s.text}</span></span>` : "");
  const iconOf = (it, size = 16) => (it.kind === "toolset" && !it.icon ? '<span class="codicon codicon-tools ct-icon" aria-hidden="true"></span>' : it.kind === "file" || it.kind === "skill" ? `<span class="codicon codicon-${typeIcon(it.type || "skills")} ct-icon" aria-hidden="true"></span>` : iconHtml(it, size));
  const btn = (attrs, icon, label, cls = "") => `<button type="button" class="lk-act ${cls}" ${attrs} aria-label="${esc(label)}" title="${esc(label)}"><span class="codicon codicon-${icon}" aria-hidden="true"></span></button>`;
  const moreBtn = (id, name) => btn(`data-sb-menu="${esc(id)}"`, "ellipsis", `More Actions for ${name}`, "lk-more");
  const sectionAttrs = () => "";
  const sectionMore = () => "";
  const tw = (key, isOpen, label) => `<span class="lk-tw codicon codicon-chevron-${isOpen ? "down" : "right"}" data-pt-toggle="${esc(key)}" role="button" aria-label="${isOpen ? "Collapse" : "Expand"} ${esc(label)}"></span>`;
  const twSpace = '<span class="lk-tw-space"></span>';
  const sw = (it) => { const on = ownOn(it); return `<button class="monaco-switch${on ? " checked" : ""}" type="button" role="switch" aria-checked="${on}" aria-label="${esc(it.name)}" title="${esc(toggleTip(it))}" data-sb-toggle="${esc(it.id)}"><div class="monaco-switch-thumb"></div></button>`; };
  const cb = (it) => `<vsc-checkbox class="lk-cb" ${ownOn(it) ? "checked" : ""}${canToggle(it) ? "" : " disabled"} label="${esc(it.name)}" title="${esc(toggleTip(it))}" data-sb-toggle="${esc(it.id)}"></vsc-checkbox>`;
  // Where a row's switch saves: the workspace for the repo's files or an existing workspace override, else the user.
  const levelOf = (it) => (!userOnly(it) && hasWs() && (repoOwned(it) || wsMap().has(it.id)) ? "workspace" : "user");
  const wsName = () => workspaceLabel(store.scope.workspace);
  const toggleTip = (it) => `${ownOn(it) ? "Turn Off" : "Turn On"} ${levelOf(it) === "workspace" ? `in ${wsName()}` : "Everywhere"}`;
  const needBtn = (it, n) => `<vsc-button secondary class="lk-btn" ${n.attr}="${esc(it.id)}">${n.action}</vsc-button>`;

  // ---- The page as data: sections of entries (item, use, drill, note) ----
  function mainSections() {
    const k = hereKey(), env = envOf(store.scope.environment), agent = HARNESSES[store.scope.harness].label;
    const here = (it) => it.at.has(k) && (!it.workspace || it.workspace === store.scope.workspace);
    const plugins = PLUGINS.filter(here), mcp = CONNECTIONS.filter(here);
    const kidsOf = (p) => [...mcp.filter((c) => parentOf(c) === p), ...pluginFiles(p)];
    const needs = mcp.filter((c) => needOf(c));
    // One list, by name: no one should need to know whether a row is a plugin, an MCP server or an extension.
    const items = [...plugins, ...mcp.filter((c) => !parentOf(c) && !needs.includes(c)), ...TOOL_ITEMS].sort((a, b) => a.name.localeCompare(b.name));
    const none = [{ t: "note", html: `None on ${esc(env.label)} for ${esc(agent)}` }];
    const sections = [
      needs.length ? { id: "needs", label: "Needs attention", entries: needs.map((it) => ({ t: "item", it, need: true })) } : null,
      { id: "installed", label: "Installed", entries: items.length ? items.map((it) => ({ t: "item", it, kids: it.kind === "plugin" ? kidsOf(it) : [] })) : none },
    ].filter(Boolean);
    return { sections, needs, anyShown: true };
  }
  // The Tree look's filter box narrows every section to matching rows (a plugin stays when one of its children matches).
  function applyFilter(sections) {
    const q = filterQ.trim().toLowerCase();
    if (!q) return sections;
    const hit = (name) => String(name).toLowerCase().includes(q);
    return sections.map((s) => {
      const entries = s.entries.flatMap((e) => {
        if (e.t === "note") return [];
        if (e.t !== "item") return hit(e.name) ? [e] : [];
        if (hit(e.it.name)) return [e];
        const kids = (e.kids || []).filter((k) => hit(k.name));
        return kids.length ? [{ ...e, kids, forceOpen: true }] : [];
      });
      return entries.length ? { ...s, entries } : null;
    }).filter(Boolean);
  }

  // ---- Looks ----
  const title = (it) => esc(it.path || it.does || it.name);
  const LOOKS = {
    // Tree: a VS Code view. Pane headers, one-line rows with a muted description, decorations and inline actions on hover.
    tree: {
      head(s, isOpen) {
        const hide = s.section ? btn(`data-sb-hide="${esc(s.section)}"`, "eye-closed", `Hide ${s.label.replace("&amp;", "&")} from This Panel`) : "";
        return `<div class="pt-group lk-head" role="treeitem" aria-level="1" aria-expanded="${isOpen}" tabindex="-1" data-pt-row-toggle="${esc(s.id)}"${sectionAttrs(s)}>
          <span class="lk-tw codicon codicon-chevron-${isOpen ? "down" : "right"}" aria-hidden="true"></span><span class="lk-head-label">${s.label}</span>
          ${s.meta ? `<span class="lk-head-meta">${s.meta}</span>` : ""}${s.badge ? `<vsc-count-badge class="lk-badge is-warn" title="${plural(s.badge, "item")} ${s.badge === 1 ? "needs" : "need"} attention">${s.badge}</vsc-count-badge>` : ""}<span class="lk-head-acts">${hide}${sectionMore(s)}</span></div>`;
      },
      item(it, level, kids, isOpen) {
        const st = statusInfo(it), n = needOf(it), off = !isOn(it) || it.blocked;
        const deco = n ? `<span class="codicon codicon-${n.icon} lk-deco ${n.cls}" aria-hidden="true"></span>` : "";
        const acts = [
          n ? btn(`${n.attr}="${esc(it.id)}"`, n.attr === "data-sb-signin" ? "sign-in" : "output", n.action) : "",
          canToggle(it) ? btn(`data-sb-toggle="${esc(it.id)}"`, ownOn(it) ? "circle-slash" : "pass", toggleTip(it)) : "",
          moreBtn(it.id, it.name),
        ].join("");
        return `<div class="ct-row lk-row${off ? " is-off" : ""}" role="treeitem" tabindex="-1" aria-level="${level}"${kids.length ? ` aria-expanded="${!!isOpen}"` : ""} data-sb-row="${esc(it.id)}" title="${title(it)}" style="--lk-level:${level}">
          ${kids.length ? tw(`item:${it.id}`, isOpen, it.name) : twSpace}${iconOf(it)}<span class="lk-label">${esc(it.name)}</span>${st ? `<span class="lk-desc ${st.cls}">${st.text}</span>` : ""}
          <span class="lk-end"><span class="lk-acts">${acts}</span>${deco}</span></div>`;
      },
      use(e) {
        const st = e.u.stalls ? `<span class="lk-desc is-warn">${plural(e.u.stalls.n, "stall")} · ${e.u.stalls.secs}s</span>` : `<span class="lk-desc">${esc(e.u.wait || e.u.uses)}</span>`;
        return `<div class="ct-row lk-row" role="treeitem" tabindex="-1" aria-level="2" data-sb-use="${esc(e.id)}" title="${esc(useTip(e))}" style="--lk-level:2">${twSpace}${e.icon}<span class="lk-label">${esc(e.name)}</span>${st}
          <span class="lk-end">${e.u.stalls ? '<span class="codicon codicon-warning lk-deco is-warn" aria-hidden="true"></span>' : ""}${layout.cost && e.u.cost ? `<span class="lk-cost">${money(e.u.cost)}</span>` : ""}</span></div>`;
      },
      drill: (e) => `<div class="ct-row lk-row" role="treeitem" tabindex="-1" aria-level="2" ${e.attr} style="--lk-level:2">${twSpace}<span class="codicon codicon-${e.icon} ct-icon" aria-hidden="true"></span><span class="lk-label">${esc(e.name)}</span><span class="lk-desc">${esc(e.text)}</span><span class="lk-end"><span class="codicon codicon-chevron-right lk-deco" aria-hidden="true"></span></span></div>`,
      note: (e) => `<div class="lk-note" style="--lk-level:2">${twSpace}<span>${e.html}</span></div>`,
      more: (e) => `<div class="ct-row lk-row lk-more-row" role="treeitem" tabindex="-1" aria-level="2" data-pt-toggle="${esc(e.key)}" style="--lk-level:2">${twSpace}<span class="lk-label">Show ${e.n} More</span></div>`,
      top: () => `<div class="lk-bar"><div class="lk-filter monaco-inputbox"><span class="codicon codicon-filter" aria-hidden="true"></span><input class="input lk-q" type="text" placeholder="Filter" aria-label="Filter customizations" spellcheck="false"></div>
        <vsc-toolbar label="Customizations Actions"><vsc-action icon="compass" label="Discover" data-sb-browse></vsc-action><vsc-action icon="settings-gear" label="Manage Customizations" data-sb-more-type="plugins"></vsc-action><vsc-action icon="collapse-all" label="Collapse All" data-sb-collapse-all></vsc-action><vsc-action icon="ellipsis" label="More Actions..." data-sb-panel-menu></vsc-action></vsc-toolbar></div>`,
      foot: () => "",
    },
    // Checklist: each row's checkbox is its switch for this session, always visible; sign-ins and errors get a real button.
    checklist: {
      head(s, isOpen) {
        const hide = s.section ? btn(`data-sb-hide="${esc(s.section)}"`, "eye-closed", `Hide ${s.label.replace("&amp;", "&")} from This Panel`) : "";
        return `<div class="pt-group lk-head" role="treeitem" aria-level="1" aria-expanded="${isOpen}" tabindex="-1" data-pt-row-toggle="${esc(s.id)}"${sectionAttrs(s)}>
          <span class="lk-tw codicon codicon-chevron-${isOpen ? "down" : "right"}" aria-hidden="true"></span><span class="lk-head-label">${s.label}</span><span class="lk-head-acts">${hide}${sectionMore(s)}</span>
          ${s.meta || s.badge ? `<span class="lk-head-meta">${s.meta || plural(s.badge, "item")}</span>` : ""}</div>`;
      },
      item(it, level, kids, isOpen) {
        const st = statusInfo(it), n = needOf(it), off = !isOn(it) || it.blocked;
        return `<div class="ct-row lk-row${off ? " is-off" : ""}" role="treeitem" tabindex="-1" aria-level="${level}"${kids.length ? ` aria-expanded="${!!isOpen}"` : ""} data-sb-row="${esc(it.id)}" title="${title(it)}" style="--lk-level:${level}">
          ${kids.length ? tw(`item:${it.id}`, isOpen, it.name) : twSpace}${cb(it)}${iconOf(it)}<span class="lk-label">${esc(it.name)}</span>
          <span class="lk-end">${n ? `${statusHtml(st)}${needBtn(it, n)}` : statusHtml(st)}</span></div>`;
      },
      use(e) {
        const st = e.u.stalls ? statusHtml({ text: `${plural(e.u.stalls.n, "stall")} · ${e.u.stalls.secs}s`, cls: "is-warn", icon: "warning" }) : statusHtml({ text: esc(e.u.wait || e.u.uses), cls: "is-muted" });
        return `<div class="ct-row lk-row" role="treeitem" tabindex="-1" aria-level="2" data-sb-use="${esc(e.id)}" title="${esc(useTip(e))}" style="--lk-level:2">${twSpace}${e.icon}<span class="lk-label">${esc(e.name)}</span>
          <span class="lk-end">${st}${layout.cost ? `<span class="lk-cost">${money(e.u.cost) || "&nbsp;"}</span>` : ""}</span></div>`;
      },
      drill: (e) => `<div class="ct-row lk-row" role="treeitem" tabindex="-1" aria-level="2" ${e.attr} style="--lk-level:2">${twSpace}<span class="codicon codicon-${e.icon} ct-icon" aria-hidden="true"></span><span class="lk-label">${esc(e.name)}</span><span class="lk-end">${statusHtml({ text: esc(e.text), cls: "is-muted" })}<span class="codicon codicon-chevron-right lk-deco" aria-hidden="true"></span></span></div>`,
      note: (e) => `<div class="lk-note" style="--lk-level:2">${twSpace}<span>${e.html}</span></div>`,
      more: (e) => `<div class="ct-row lk-row lk-more-row" role="treeitem" tabindex="-1" aria-level="2" data-pt-toggle="${esc(e.key)}" style="--lk-level:2">${twSpace}<span class="lk-label">Show ${e.n} More</span></div>`,
      top: () => "",
      foot: () => `<div class="lk-foot"><vsc-button secondary icon="compass" data-sb-browse>Discover</vsc-button><vsc-button secondary icon="settings-gear" data-sb-more-type="plugins">Manage</vsc-button>
        <vsc-toolbar label="Panel"><vsc-action icon="ellipsis" label="More Actions..." data-sb-panel-menu></vsc-action></vsc-toolbar></div>`,
    },
    // Status first: what needs you sits on top as notifications; rows have two lines (name, then source and state) and a switch.
    status: {
      head(s, isOpen) {
        return `<div class="pt-group lk-head" role="treeitem" aria-level="1" aria-expanded="${isOpen}" tabindex="-1" data-pt-row-toggle="${esc(s.id)}"${sectionAttrs(s)}>
          <span class="lk-head-label">${s.label}</span>${s.meta ? `<span class="lk-head-meta">${s.meta}</span>` : ""}<span class="lk-head-acts">${sectionMore(s)}</span><span class="lk-tw codicon codicon-chevron-${isOpen ? "up" : "down"}" aria-hidden="true"></span></div>`;
      },
      item(it, level, kids, isOpen, e = {}) {
        const st = statusInfo(it), off = !isOn(it) || it.blocked, sub = [esc(sourceOf(it)), st && !NEEDS[it.state] ? st.text : "", kids.length ? plural(kids.length, "item") : ""].filter(Boolean).join(" · ");
        const n = NEEDS[it.state] && isOn(it) && !it.blocked;
        const two = level === 2;
        if (e.need && n) {
          const nd = NEEDS[it.state];
          return `<div class="ct-row lk-row is-two lk-need" role="treeitem" tabindex="-1" aria-level="2" data-sb-row="${esc(it.id)}" title="${title(it)}" style="--lk-level:2">
            ${iconOf(it, 20)}<span class="lk-text"><span class="lk-label">${esc(it.name)}</span><span class="lk-sub">${esc(sourceOf(it))}</span></span>
            <span class="lk-end">${moreBtn(it.id, it.name)}<span class="codicon codicon-${nd.icon} lk-deco ${nd.cls}" aria-label="${esc(nd.status)}" title="${esc(nd.status)}"></span>${needBtn(it, nd)}</span></div>`;
        }
        return `<div class="ct-row lk-row${two ? " is-two" : ""}${off ? " is-off" : ""}" role="treeitem" tabindex="-1" aria-level="${level}"${kids.length ? ` aria-expanded="${!!isOpen}"` : ""} data-sb-row="${esc(it.id)}" title="${title(it)}" style="--lk-level:${level}">
          ${iconOf(it, two ? 20 : 16)}<span class="lk-text"><span class="lk-label">${esc(it.name)}${n ? ` <span class="codicon codicon-${NEEDS[it.state].icon} lk-deco ${NEEDS[it.state].cls}" aria-label="${NEEDS[it.state].status}"></span>` : ""}</span>${two ? `<span class="lk-sub">${sub}</span>` : ""}</span>
          <span class="lk-end">${kids.length ? btn(`data-pt-toggle="item:${esc(it.id)}"`, isOpen ? "chevron-up" : "chevron-down", `${isOpen ? "Hide" : "Show"} What ${it.name} Brings`) : ""}${moreBtn(it.id, it.name)}${canToggle(it) ? sw(it) : ""}</span></div>`;
      },
      use(e) {
        const sub = [esc(e.src), e.u.stalls ? `<span class="pt-warn-text">${plural(e.u.stalls.n, "stall")} · ${e.u.stalls.secs}s</span>` : esc(e.u.wait || e.u.uses)].join(" · ");
        return `<div class="ct-row lk-row is-two" role="treeitem" tabindex="-1" aria-level="2" data-sb-use="${esc(e.id)}" title="${esc(useTip(e))}" style="--lk-level:2">${e.icon.replace("width:16px;height:16px", "width:20px;height:20px")}<span class="lk-text"><span class="lk-label">${esc(e.name)}</span><span class="lk-sub">${sub}</span></span>
          <span class="lk-end">${layout.cost && e.u.cost ? `<span class="lk-cost">${money(e.u.cost)}</span>` : ""}</span></div>`;
      },
      drill: (e) => `<div class="ct-row lk-row is-two" role="treeitem" tabindex="-1" aria-level="2" ${e.attr} style="--lk-level:2"><span class="codicon codicon-${e.icon} ct-icon" aria-hidden="true"></span><span class="lk-text"><span class="lk-label">${esc(e.name)}</span><span class="lk-sub">${esc(e.src)} · ${esc(e.text)}</span></span><span class="lk-end"><span class="codicon codicon-chevron-right lk-deco" aria-hidden="true"></span></span></div>`,
      note: (e) => `<div class="lk-note">${e.html}</div>`,
      more: (e) => `<div class="ct-row lk-row lk-more-row" role="treeitem" tabindex="-1" aria-level="2" data-pt-toggle="${esc(e.key)}" style="--lk-level:2"><span class="lk-label">Show ${e.n} more</span></div>`,
      top: () => {
        return `<div class="lk-bar"><vsc-toolbar label="Customizations Actions"><vsc-action icon="compass" label="Discover" data-sb-browse></vsc-action><vsc-action icon="settings-gear" label="Manage Customizations" data-sb-more-type="plugins"></vsc-action></vsc-toolbar></div>`;
      },
      foot: () => "",
    },
  };
  const L = () => LOOKS[LOOK];
  const useTip = (e) => `${e.name} · ${e.u.uses}${e.u.tokens ? ` · ${Math.round(e.u.tokens / 100) / 10}k tokens` : ""}${e.u.cost ? ` · ${money(e.u.cost)}` : ""}`;
  function entryHtml(e, level = 2) {
    const look = L();
    if (e.t === "note") return look.note(e);
    if (e.t === "use") return look.use(e);
    if (e.t === "drill") return look.drill(e);
    if (e.t === "more") return look.more(e);
    const kids = e.kids || [], key = `item:${e.it.id}`, isOpen = kids.length && (e.forceOpen || expanded.has(key));
    return look.item(e.it, level, kids, isOpen, e) + (isOpen ? kids.map((k) => look.item(k, level + 1, [], false)).join("") : "");
  }
  const sectionsHtml = (sections, label) => `<div class="lk-list lk-${LOOK}" role="tree" aria-label="${esc(label)}">${sections.map((s) => {
    const isOpen = !!filterQ.trim() || !collapsed.has(s.id);
    return `<div class="lk-sec" role="group" data-section-id="${esc(s.id)}">${L().head(s, isOpen)}${isOpen ? s.entries.map((e) => entryHtml(e)).join("") : ""}</div>`;
  }).join("")}</div>`;
  let lastTop = null;
  function setTop(html) {
    const top = $(".pt-top");
    if (html === lastTop) return;
    lastTop = html; top.innerHTML = html; top.hidden = !html;
    const q = top.querySelector(".lk-q");
    if (q) q.value = filterQ;
  }

  // Used in This Session: a row per customization the agent loaded or called, most expensive first.
  function usageItem(u) {
    if (u.conn) { const c = CONNECTIONS.find((x) => x.id === u.conn); return c && { it: c, icon: iconHtml(c, 16), id: c.id, name: c.name, src: sourceOf(c) }; }
    if (u.skill) { const mine = USER_SKILLS.some((s) => s.name === u.skill); return { icon: `<span class="codicon codicon-${typeIcon("skills")} ct-icon" aria-hidden="true"></span>`, id: `skill:${u.skill}`, name: u.skill, src: mine ? "User" : "Workspace" }; }
    return { icon: `<span class="codicon codicon-${typeIcon(u.type)} ct-icon" aria-hidden="true"></span>`, id: `doc:${u.file}`, name: u.file, src: "Workspace" };
  }

  function renderMain() {
    const { sections, anyShown } = mainSections(), shown = applyFilter(sections);
    setTop(L().top());
    const empty = !anyShown ? `<div class="pt-blank"><p>All sections are hidden.</p><button type="button" class="pt-link" data-sb-panel-menu><span class="codicon codicon-eye" aria-hidden="true"></span>Show Sections</button></div>`
      : !shown.length ? `<div class="pt-blank"><p>No customizations match “${esc(filterQ.trim())}”.</p></div>` : "";
    $(".pt-scroll").innerHTML = (empty || sectionsHtml(shown, "Customizations")) + L().foot();
  }

  function render() {
    const panel = root.querySelector(".pt-panel");
    panel.classList.toggle("is-wide", wide);
    panel.classList.toggle("is-switches-always", !layout.hoverSwitches);
    panel.classList.add(`lk-look-${LOOK}`);
    renderMain();
    // One row in the tree takes Tab; arrows move from there.
    const rows = [...root.querySelectorAll(".pt-scroll :is(.ct-row, .pt-group)")];
    if (rows.length && !rows.some((r) => r.tabIndex === 0)) rows[0].tabIndex = 0;
  }
  // The panel's More Actions (...) menu (Tree look only): row options, like a VS Code view's menu.
  function panelMenu(at) {
    openMenu(at, [{ label: "Show Row Actions on Hover", act: "hover", checked: layout.hoverSwitches }], (m) => {
      if (m.act === "hover") { layout.hoverSwitches = !layout.hoverSwitches; saveLayout(); return render(); }
    });
  }

  const all = () => [...PLUGINS, ...CONNECTIONS, ...TOOL_ITEMS, ...files.values()];
  const byId = (id) => all().find((x) => x.id === id);
  const ctx = () => ({ env: store.scope.environment, ws: store.scope.workspace, agent: store.scope.harness });
  const childrenOf = (p) => CONNECTIONS.filter((c) => parentOf(c) === p && c.at.has(hereKey()));
  function openItem(it) {
    if (it.kind === "file") return toast(`Opened ${it.path || it.name}.`);
    if (it.kind === "toolset") return opts.onConfigure(`${store.scope.harness}:tools`, ctx());
    return hooks.openDetail(it.kind === "plugin" ? "plugins" : it.kind === "skill" ? "skills" : "connections", it.id);
  }
  const focusKey = (sel) => { const el = root.querySelector(sel); (el?.closest(".ct-row, .pt-group") || el)?.focus(); };
  // Turns an item on or off for the workspace (every session in it) or the user (everywhere). Undo restores both levels.
  function toggleItem(it, level = levelOf(it), on = !ownOn(it)) {
    if (userOnly(it)) {
      const snap = snapshotToolSet(it.setId);
      setToolSetOn(it.setId, on);
      focusKey(`.pt-scroll [data-sb-row="${CSS.escape(it.id)}"]`);
      return toast(`${it.name} is ${on ? "on" : "off"} everywhere.`, ["Undo"], () => restoreToolSet(it.setId, snap));
    }
    const w = wsMap(), had = { ws: w.has(it.id), wsv: w.get(it.id), user: userOn.has(it.id), userv: userOn.get(it.id) }, was = ownOn(it);
    if (level === "workspace") w.set(it.id, on);
    else { userOn.set(it.id, on); if (hasWs() && w.get(it.id) === on) w.delete(it.id); }
    if (!repoOwned(it) && w.has(it.id) && w.get(it.id) === userLevel(it)) w.delete(it.id);
    render();
    focusKey(`.pt-scroll [data-sb-row="${CSS.escape(it.id)}"]`);
    const kids = it.kind === "plugin" ? childrenOf(it) : [], now = ownOn(it);
    const also = kids.length && now !== was ? ` ${kids.map((c) => c.name).join(", ")} ${now ? "is back on" : "is off"} with it.` : "";
    const msg = level === "workspace" ? `${it.name} is ${on ? "on" : "off"} in ${wsName()}, for every session there.`
      : `${it.name} is ${on ? "on" : "off"} everywhere.${hasWs() && w.has(it.id) ? ` ${wsName()} keeps its own setting.` : ""}`;
    toast(msg + also, ["Undo"], () => {
      had.ws ? w.set(it.id, had.wsv) : w.delete(it.id);
      had.user ? userOn.set(it.id, had.userv) : userOn.delete(it.id);
      render();
    });
  }
  function signIn(it) { it.state = "ok"; render(); document.dispatchEvent(new CustomEvent("item-signed-in", { detail: { id: it.id } })); toast(`Signed in to ${it.name}.`); }
  // Turn On/Off for the workspace and for the user, as VS Code's Enable/Disable (Workspace) pair.
  function toggleItems(it) {
    const off = !canToggle(it), here = ownOn(it), mine = userLevel(it);
    if (repoOwned(it)) return [{ label: `${here ? "Turn Off" : "Turn On"} in ${wsName()}`, act: "toggle", level: "workspace", on: !here, disabled: off }];
    return [
      ...(hasWs() && !userOnly(it) ? [{ label: `${here ? "Turn Off" : "Turn On"} in ${wsName()}`, act: "toggle", level: "workspace", on: !here, disabled: off }] : []),
      { label: `${mine ? "Turn Off" : "Turn On"} Everywhere`, act: "toggle", level: "user", on: !mine, disabled: off },
      ...(wsOverride(it) ? [{ label: `Use User Setting in ${wsName()}`, act: "reset" }] : []),
    ];
  }
  // Every row's actions in one menu, from its ... button or a right-click.
  function rowMenu(it, at) {
    const n = needOf(it);
    openMenu(at, [
      { label: it.kind === "file" ? "Open File" : "Show Details", act: "open" },
      ...(n ? [{ label: n.action, act: n.attr }] : []),
      "-",
      ...toggleItems(it),
      ...(it.kind !== "file" ? [{ label: "Manage in Customizations...", act: "manage" }] : []),
    ], (m) => {
      if (m.act === "open") return openItem(it);
      if (m.act === "data-sb-signin") return signIn(it);
      if (m.act === "data-sb-output") return hooks.openDetail("connections", it.id, { output: true });
      if (m.act === "toggle") return toggleItem(it, m.level, m.on);
      if (m.act === "reset") { wsMap().delete(it.id); render(); return toast(`${it.name} follows your user setting in ${wsName()} again.`); }
      if (m.act === "manage") return opts.onConfigure(`${store.scope.harness}:${it.kind === "plugin" ? "plugins" : it.kind === "skill" ? "skills" : it.kind === "toolset" ? "tools" : "mcp"}`, ctx());
    });
  }
  root.addEventListener("input", (e) => { if (e.target.matches(".lk-q")) { filterQ = e.target.value; render(); } });
  root.addEventListener("keydown", (e) => { if (e.target.matches(".lk-q") && e.key === "Escape" && filterQ) { e.stopPropagation(); e.target.value = filterQ = ""; render(); } else if (e.target.matches(".lk-q") && e.key === "ArrowDown") { e.preventDefault(); $(".pt-scroll :is(.ct-row, .pt-group)")?.focus(); } });
  root.addEventListener("click", (e) => {
    const t = (s) => e.target.closest(s);
    const menu = t("[data-sb-menu]");
    if (menu) { e.stopPropagation(); return rowMenu(byId(menu.dataset.sbMenu), menu); }
    const pm = t("[data-sb-panel-menu]");
    if (pm) { e.stopPropagation(); return panelMenu(pm); }
    if (t("[data-sb-collapse-all]")) { for (const s of root.querySelectorAll(".pt-scroll [data-pt-row-toggle]")) collapsed.add(s.dataset.ptRowToggle); return render(); }
    const tw = t("[data-pt-toggle]") || t("[data-pt-row-toggle]");
    if (tw) {
      const key = tw.dataset.ptToggle || tw.dataset.ptRowToggle, set = isClosedByDefault(key) ? expanded : collapsed;
      set.has(key) ? set.delete(key) : set.add(key);
      render();
      return focusKey(`[data-pt-row-toggle="${CSS.escape(key)}"], [data-pt-toggle="${CSS.escape(key)}"]`);
    }
    const tg = t("[data-sb-toggle]");
    if (tg) { if (tg.hasAttribute("disabled")) return; return toggleItem(byId(tg.dataset.sbToggle)); }
    const out = t("[data-sb-output]");
    if (out) return hooks.openDetail("connections", out.dataset.sbOutput, { output: true });
    const si = t("[data-sb-signin]");
    if (si) return signIn(byId(si.dataset.sbSignin));
    if (t("[data-sb-browse]")) return opts.onBrowse();
    const mt = t("[data-sb-more-type]");
    if (mt) return opts.onConfigure(`${store.scope.harness}:${mt.dataset.sbMoreType}`, ctx());
    const use = t("[data-sb-use]");
    if (use) {
      const id = use.dataset.sbUse;
      if (id.startsWith("skill:")) return hooks.openDetail("skills", id.slice(6));
      if (id.startsWith("doc:")) return toast(`Opened ${id.slice(4)}.`);
      return hooks.openDetail("connections", id, USAGE[skey()]?.find((u) => u.conn === id)?.stalls ? { output: true } : undefined);
    }
    const rr = t("[data-sb-row]");
    if (rr) return openItem(byId(rr.dataset.sbRow));
  });
  // Right-click a row for its actions.
  root.addEventListener("contextmenu", (e) => {
    const r = e.target.closest("[data-sb-row]");
    if (r && byId(r.dataset.sbRow)) { e.preventDefault(); rowMenu(byId(r.dataset.sbRow), { x: e.clientX, y: e.clientY }); }
  });
  // Keyboard: arrows move between rows, Left/Right collapse and expand, Enter opens.
  root.addEventListener("keydown", (e) => {
    const row = e.target.closest?.(".pt-scroll :is(.ct-row, .pt-group)");
    if (!row || e.target.closest(".monaco-switch, .lk-act, vsc-checkbox, vsc-button, .pt-hide")) return;
    const rows = [...root.querySelectorAll(".pt-scroll :is(.ct-row, .pt-group)")], i = rows.indexOf(row);
    const focusRow = (r) => { if (!r) return; for (const x of rows) x.tabIndex = -1; r.tabIndex = 0; r.focus(); };
    const toggler = row.matches("[data-pt-row-toggle]") ? row : row.querySelector("[data-pt-toggle]");
    if (e.key === " " && row.dataset.sbRow) { const it = byId(row.dataset.sbRow); if (it && canToggle(it)) { e.preventDefault(); return toggleItem(it); } }
    if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
      const it = byId(row.dataset.sbRow); if (it) { e.preventDefault(); return rowMenu(it, row); }
    }
    if (e.key === "ArrowDown") { e.preventDefault(); focusRow(rows[i + 1]); }
    else if (e.key === "ArrowUp") { e.preventDefault(); focusRow(rows[i - 1]); }
    else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && row.hasAttribute("aria-expanded")) {
      const open = row.getAttribute("aria-expanded") === "true";
      if ((e.key === "ArrowLeft") === open) { e.preventDefault(); toggler?.click(); }
    } else if (e.key === "Enter") { e.preventDefault(); (row.matches(".pt-group") ? toggler : row).click(); }
  });
  // Wide panels get a Source column.
  new ResizeObserver(() => { const w = root.clientWidth >= WIDE; if (w !== wide) { wide = w; render(); } }).observe(root);
  // The chat turns an item on in its workspace (Turn On in vscode), and the panel shows it.
  document.addEventListener("workspace-item-on", (e) => { const it = byId(e.detail.id); wsMap(e.detail.workspace).set(e.detail.id, true); if (it && e.detail.workspace === store.scope.workspace && wsMap().get(it.id) === userLevel(it)) wsMap().delete(it.id); render(); });
  subs.add(render);
  // Manage → Tools and this panel share tool on/off; either one's change shows in the other.
  document.addEventListener("toolsets-changed", () => { render(); });
  const reset = () => requestAnimationFrame(render);
  document.addEventListener("session-open", reset);
  document.addEventListener("session-new", reset);
  render();
  return { render, menu: panelMenu };
}
// Whether an item is on in a workspace (its workspace choice, else the user's), or null when neither level set it.
export const workspaceItemOn = (workspace, id) => (wsOn.get(workspace)?.has(id) ? wsOn.get(workspace).get(id) : userOn.has(id) ? userOn.get(id) : null);
window.__workspaceItemOn = workspaceItemOn;
