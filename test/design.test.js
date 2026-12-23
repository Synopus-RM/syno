// Syno UI & UX Design (PRD S-20): BM25 lookup, static anti-slop/WCAG/Astryx checks,
// optional MCP isolation, clean Adam Hayes URL, and mcp_token regression guard.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lookup } from "../scripts/lib/design/lookup.js";
import { checkDesign, contrastRatio } from "../scripts/lib/design/check.js";
import { REPORT_PATH, gateItems } from "../scripts/lib/design/cli.js";
import { redactText } from "../scripts/lib/pulse/redact.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const tmp = () => mkdtempSync(join(tmpdir(), "syno-design-"));
const put = (root, rel, content) => {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), content);
};

test("AC-UX.2 offline BM25 lookup returns relevant styles, palettes, typography and stacks", () => {
  const res = lookup("editorial dark luxury", { limit: 4 });
  assert.ok(res.length > 0);
  assert.equal(lookup("astryx", { kind: "stacks" })[0].item.id, "astryx-3d");
  assert.deepEqual(lookup("   "), []);
  assert.deepEqual(lookup("editorial", { limit: 3 }), lookup("editorial", { limit: 3 }));
});

test("AC-UX.3 detects placeholder copy, low contrast, unlayered Astryx CSS, missing alt and reduced-motion", () => {
  const root = tmp();
  put(root, "package.json", JSON.stringify({ dependencies: { "@astryxdesign/core": "^1.0.0", react: "^19.0.0" } }));
  put(root, "src/styles.css", ":root { --color-bg: #777777; --color-fg: #888888; }\na { color: inherit; }\n.hero { background: linear-gradient(90deg, #6366f1, #a855f7); width: 1200px; transition: opacity 200ms; }\n");
  put(root, "src/Page.tsx", 'export default function Page() { return <div onClick={() => {}}><img src="a.png" />Lorem ipsum</div>; }');
  const r = checkDesign(root, { nowIso: "2026-12-24T00:00:00.000Z" });
  assert.equal(r.verdict, "red");
  const ids = new Set(r.findings.map((f) => f.id));
  for (const expected of ["UX-CONTRAST-001", "UX-ASTRYX-LAYER", "UX-SLOP-PURPLE", "UX-OVERFLOW-001", "UX-A11Y-DIV-CLICK", "UX-A11Y-IMG-ALT", "UX-PLACEHOLDER-001", "UX-MOTION-PREF"]) {
    assert.ok(ids.has(expected), `missing ${expected}`);
  }
  assert.ok(contrastRatio("#FFFFFF", "#000000") > 20);
});

test("AC-UX.3 clean accessible Astryx project passes green", () => {
  const root = tmp();
  put(root, "package.json", JSON.stringify({ dependencies: { "@astryxdesign/core": "^1.0.0" } }));
  put(root, "src/globals.css", "@layer reset { body { margin: 0; } }\n:root { --color-bg: #12110F; --color-fg: #F2ECE1; }\n.fade { transition: opacity 160ms; }\n@media (prefers-reduced-motion: reduce) { .fade { transition: none; } }\n");
  put(root, "src/App.tsx", 'export default () => <main><button type="button">Save</button><img src="logo.png" alt="Logo" /></main>;');
  const r = checkDesign(root, { nowIso: "2026-12-24T00:00:00.000Z" });
  assert.equal(r.verdict, "green");
  assert.equal(r.summary.total, 0);
});

test("AC-UX.4 gateItems returns critical UI/UX blockers on release only", () => {
  const root = tmp();
  assert.deepEqual(gateItems(root, "release"), []);
  put(root, REPORT_PATH, JSON.stringify({ findings: [{ id: "UX-CONTRAST-001", severity: "critical", pass: "color", message: "Low contrast" }, { id: "UX-SLOP-PURPLE", severity: "minor", pass: "color", message: "Gradient" }] }));
  const items = gateItems(root, "release");
  assert.equal(items.length, 1);
  assert.equal(items[0].id, "design:UX-CONTRAST-001");
  assert.deepEqual(gateItems(root, "done"), []);
});

test("AC-UX.5 & AC-UX.6 root .mcp.json stays syno-pulse only, optional-mcp holds magic-mcp & horizonx, and zero mcp_token leaks", () => {
  const rootMcp = JSON.parse(readFileSync(join(ROOT, ".mcp.json"), "utf8"));
  assert.deepEqual(Object.keys(rootMcp.mcpServers), ["syno-pulse"]);
  const optMcp = JSON.parse(readFileSync(join(ROOT, "mcp/optional-mcp.json"), "utf8"));
  assert.ok(optMcp.mcpServers["@21st-dev/magic"]);
  assert.ok(optMcp.mcpServers.horizonx);
  assert.match(optMcp.mcpServers["@21st-dev/magic"].env.API_KEY, /^\$\{/);

  const redacted = redactText("https://adamhayes.xyz/blog/20-tools/?mcp_token=secret123456");
  assert.doesNotMatch(redacted, /secret123456/);
  assert.match(redacted, /\[redacted\]/);

  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
  for (const d of ["skills", "commands", "scripts", "mcp"]) {
    for (const f of walk(join(ROOT, d))) {
      assert.doesNotMatch(readFileSync(f, "utf8"), /mcp_token=/i, f);
    }
  }
  const refs = readFileSync(join(ROOT, "skills/ui-ux-design/references/tools-and-inspiration.md"), "utf8");
  assert.ok(refs.includes("https://adamhayes.xyz/blog/20-tools-to-make-insanely-cool-websites/"));
});
