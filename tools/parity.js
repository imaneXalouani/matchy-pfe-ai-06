// Utilisé par tools/check_parity.py : fait tourner le moteur JavaScript du site sur des CSV.
const fs = require("fs"), path = require("path");
const root = path.resolve(__dirname, "..");
const data = fs.readFileSync(path.join(root, "docs", "data.js"), "utf8");
new Function(data + "\nglobalThis.LEX=LEX;globalThis.OUT_OF_SCOPE=OUT_OF_SCOPE;" +
  "globalThis.STOPWORDS=STOPWORDS;globalThis.PROVIDERS=PROVIDERS;")();
const ENGINE = require(path.join(root, "docs", "engine.js"));
const rows = JSON.parse(fs.readFileSync(0, "utf8"));
const out = {};
for (const r of rows) {
  const res = ENGINE.match(r.texte, r.lat, r.lng);
  out[r.id] = res.none ? ["AUCUN"] : res.results.map((x) => `${x.id}:${x.score.toFixed(3)}`);
}
process.stdout.write(JSON.stringify(out));
