// Compares every Turkish translation PR with the current main branch.
// Run from the root of a pingdotgg/t3code clone:  node compare-turkish.cjs
const { execFileSync } = require("child_process");
const git = (...a) => execFileSync("git", a, { maxBuffer: 1e9, stdio: ["ignore", "pipe", "ignore"] }).toString();
const up = "https://github.com/pingdotgg/t3code.git";
const prs = [33350, 38681, 39688, 46094, 53727, 53729, 53760, 56031];
git("fetch", "-q", up, "+refs/heads/main:refs/tr/main", ...prs.map((n) => `+refs/pull/${n}/head:refs/tr/${n}`));
git("fetch", "-q", "https://github.com/TalasLabs/t3code.git", "+refs/pull/1/head:refs/tr/talaslabs-1");
git("fetch", "-q", "https://github.com/binharold/t3code.git", "+refs/heads/feat/i18n-turkish:refs/tr/this-pr");
const apps = ["web", "mobile", "desktop"];
const catalog = (ref, app, l) => {
  try { return JSON.parse(git("show", `${ref}:apps/${app}/src/i18n/translations/${l}.json`)); } catch { return {}; }
};
const en = Object.fromEntries(apps.map((a) => [a, Object.keys(catalog("refs/tr/main", a, "en"))]));
const total = apps.reduce((s, a) => s + en[a].length, 0);
console.log(`main ${git("rev-parse", "--short=10", "refs/tr/main").trim()}: ${total} strings (${apps.map((a) => `${a} ${en[a].length}`).join(", ")})`);
for (const n of [...prs, "talaslabs-1", "this-pr"]) {
  const missing = [];
  let stale = 0;
  for (const a of apps) {
    const tr = catalog(`refs/tr/${n}`, a, "tr");
    missing.push(en[a].filter((k) => !(k in tr)).length);
    const known = new Set(en[a]);
    stale += Object.keys(tr).filter((k) => !known.has(k)).length;
  }
  const sum = missing.reduce((x, y) => x + y, 0);
  console.log(String(n).padEnd(12), git("log", "-1", "--format=%cs", `refs/tr/${n}`).trim(), `missing ${missing.join("/")} = ${sum}`.padEnd(38), `covered ${((100 * (total - sum)) / total).toFixed(1)}%`.padEnd(16), `stale ${stale}`);
}
