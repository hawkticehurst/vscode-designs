/* V20 — What each session's agent loaded and called, for the panel's Used in This Session section.
   Each entry names a connection (conn), a skill (skill) or an instructions file (file). cost is in USD; stalls flag a row. */
export const USAGE = {
  "cust-proto": [
    { conn: "sprue", uses: "23 calls", tokens: 412000, cost: 8.4 },
    { skill: "comparison-screenshot", uses: "2 runs", tokens: 38400, cost: 0.77 },
    { conn: "playwright", uses: "6 calls", tokens: 22000, cost: 0.44 },
    { file: "copilot-instructions.md", type: "instructions", uses: "Always loaded", tokens: 3100, cost: 0.06 },
  ],
  "settings-proto": [
    { conn: "workiq", uses: "Waiting", tokens: 0, cost: 0, wait: "Needs sign-in" },
    { skill: "settings-editor", uses: "1 run", tokens: 9800, cost: 0.2 },
    { file: "copilot-instructions.md", type: "instructions", uses: "Always loaded", tokens: 3100, cost: 0.06 },
  ],
  "tree-collapse": [
    { skill: "component-fixtures", uses: "1 run", tokens: 9400, cost: 0.19 },
    { conn: "github", uses: "3 calls", tokens: 6200, cost: 0.12 },
    { file: "tree-widgets.instructions.md", type: "instructions", uses: "Always loaded", tokens: 2400, cost: 0.05 },
  ],
  "settings-ia": [
    { file: "CLAUDE.md", type: "instructions", uses: "Always loaded", tokens: 5800, cost: 0.12 },
    { conn: "github", uses: "2 calls", tokens: 3900, cost: 0.08 },
  ],
  triage: [
    { conn: "github", uses: "14 calls", tokens: 41000, cost: 0.82 },
    { skill: "issue-grouping", uses: "1 run", tokens: 18200, cost: 0.36 },
    { conn: "slack", uses: "Asked once", tokens: 0, cost: 0, wait: "Off in this session" },
  ],
  perf: [
    { conn: "playwright", uses: "4 calls", tokens: 12600, cost: 0.25, stalls: { n: 2, secs: 48 } },
    { skill: "chat-perf", uses: "1 run", tokens: 7900, cost: 0.16 },
  ],
  fedora: [{ file: "CLAUDE.md", type: "instructions", uses: "Always loaded", tokens: 5800, cost: 0.12 }],
  "export-skill": [{ file: "AGENTS.md", type: "instructions", uses: "Always loaded", tokens: 1900, cost: 0.04 }],
};

// The panel's sections, in their order. V25's More Actions (...) menu shows and hides each one.
export const SECTIONS = [
  { id: "needs", label: "Needs attention" },
  { id: "activity", label: "Used in this session" },
  { id: "plugins", label: "Plugins" },
  { id: "mcp", label: "MCP servers" },
  { id: "skills", label: "Skills" },
  { id: "instructions", label: "Instructions" },
  { id: "agents", label: "Agents" },
];

const KEY = "sprue.v25.panel";
const fresh = () => ({ order: SECTIONS.map((s) => s.id), shown: SECTIONS.map((s) => s.id), hoverSwitches: true, cost: true });
function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    if (v && Array.isArray(v.shown)) return { ...fresh(), ...v, order: fresh().order };
  } catch {}
  return fresh();
}
export const layout = load();
export const saveLayout = () => { try { localStorage.setItem(KEY, JSON.stringify(layout)); } catch {} };
export const money = (n) => (n > 0 ? `$${n.toFixed(2)}` : "");
