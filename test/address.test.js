// The install address people copy (README, plugin.json, PRD, the CI example) names
// the repository where Syno lives now: Synopus-RM/syno (moved from rishimurugan-synopus/syno, Nov 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const OLD = /rishimurugan-synopus\/syno\b/;

test("§15 the install address is Synopus-RM/syno wherever people copy it", () => {
  assert.match(read("README.md"), /claude plugin marketplace add Synopus-RM\/syno\n/);
  const manifest = JSON.parse(read(".claude-plugin/plugin.json"));
  assert.equal(manifest.homepage, "https://github.com/Synopus-RM/syno");
  assert.equal(manifest.repository, "https://github.com/Synopus-RM/syno");
  for (const file of ["README.md", ".claude-plugin/plugin.json", "examples/ci/github-actions.yml"]) assert.doesNotMatch(read(file), OLD, file);
  assert.match(read("PRD.md"), /claude plugin marketplace add Synopus-RM\/syno\n/);
});

test("§15 plugin.json and package.json carry the same Syno version", () => {
  const manifest = JSON.parse(read(".claude-plugin/plugin.json"));
  const pkg = JSON.parse(read("package.json"));
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.equal(pkg.version, manifest.version);
});
