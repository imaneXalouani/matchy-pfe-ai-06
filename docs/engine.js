// Moteur de matching, port fidèle de matching/engine.py (mêmes seuils, mêmes résultats).
// Fonctionne dans le navigateur, sans serveur ni clé.
const ENGINE = (() => {
  const FUZZY_MIN = 85, NONE_THRESHOLD = 0.45, UNAVAILABLE_PENALTY = 0.7;

  function normalize(text) {
    let t = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    t = t.replace(/[’`]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/'/g, " ");
    t = t.replace(/([a-z])\1{2,}/g, "$1$1");
    return t.replace(/\s+/g, " ").trim();
  }
  const tokens = (t) => t.split(" ").filter((w) => w.length > 1 && !STOPWORDS.has(w));

  // Similarité 0-100 identique à rapidfuzz.fuzz.ratio (distance Indel via plus longue sous-séquence commune).
  function ratio(a, b) {
    if (!a.length && !b.length) return 100;
    const prev = new Array(b.length + 1).fill(0);
    for (let i = 1; i <= a.length; i++) {
      let diag = 0;
      for (let j = 1; j <= b.length; j++) {
        const up = prev[j];
        prev[j] = a[i - 1] === b[j - 1] ? diag + 1 : Math.max(prev[j], prev[j - 1]);
        diag = up;
      }
    }
    return (200 * prev[b.length]) / (a.length + b.length);
  }

  const noisyOr = (xs) => 1 - xs.reduce((r, s) => r * (1 - s), 1);

  function termMatch(term, text, words) {
    if (term.includes(" ")) return ` ${text} `.includes(` ${term} `) ? 1 : 0;
    if (words.includes(term)) return 1;
    if (term.length < 5) return 0;
    const best = Math.max(0, ...words.filter((w) => w.length >= 4).map((w) => ratio(term, w)));
    return best >= FUZZY_MIN ? (0.9 * best) / 100 : 0;
  }

  function categoryScores(text) {
    const words = tokens(text), out = {};
    for (const [cat, terms] of Object.entries(LEX)) {
      const hits = Object.entries(terms).map(([t, w]) => w * termMatch(t, text, words)).filter((h) => h > 0);
      out[cat] = noisyOr(hits);
    }
    return out;
  }

  function descriptionScore(p, words) {
    const desc = tokens(normalize(p.description));
    const hits = words.filter((w) => Math.max(0, ...desc.map((d) => ratio(w, d))) >= FUZZY_MIN).map(() => 0.5);
    return noisyOr(hits);
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const r = 6371, rad = Math.PI / 180;
    const dp = (lat2 - lat1) * rad, dl = (lng2 - lng1) * rad;
    const a = Math.sin(dp / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dl / 2) ** 2;
    return 2 * r * Math.asin(Math.sqrt(a));
  }

  // opts : poids (wSens, wDist, wNote), échelle de distance, filtres de l'interface.
  function match(text, lat, lng, opts = {}) {
    const o = { wSens: 0.6, wDist: 0.25, wNote: 0.15, scaleKm: 8, topK: 5, onlyAvailable: false, maxKm: Infinity, ...opts };
    const norm = normalize(text);
    const scores = categoryScores(norm);
    const best = Math.max(...Object.values(scores));
    const outOfScope = tokens(norm).some((w) => OUT_OF_SCOPE.has(w));
    const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    if (best < NONE_THRESHOLD || (outOfScope && best < 0.8)) {
      return { none: true, scores: ranked, results: [], outOfScope };
    }
    const words = tokens(norm), total = o.wSens + o.wDist + o.wNote || 1;
    let results = [];
    for (const p of PROVIDERS) {
      const cat = scores[p.categorie];
      if (cat < Math.max(0.3, 0.6 * best)) continue;
      const dist = haversineKm(lat, lng, p.lat, p.lng);
      if (dist > o.maxKm || (o.onlyAvailable && !p.disponible)) continue;
      const relevance = 0.75 * cat + 0.25 * descriptionScore(p, words);
      const proximity = Math.exp(-dist / o.scaleKm);
      const rating = Math.min(Math.max((p.note - 3) / 2, 0), 1);
      let score = (o.wSens * relevance + o.wDist * proximity + o.wNote * rating) / total;
      if (!p.disponible) score *= UNAVAILABLE_PENALTY;
      results.push({ ...p, dist, relevance, proximity, rating, score });
    }
    results.sort((a, b) => b.score - a.score);
    const i = results.findIndex((r) => r.disponible);
    if (i > 0) results.unshift(results.splice(i, 1)[0]); // un indisponible n'est jamais n°1
    return { none: false, scores: ranked, results: results.slice(0, o.topK) };
  }

  // Explication d'une phrase construite uniquement à partir des données (même règle que explain.template).
  const fr = (x) => x.toFixed(1).replace(".", ",");
  function explain(p) {
    const d = Math.round(p.dist * 10) / 10;
    const where = d < 8 ? `${d < 2 ? "Tout près de chez vous" : "Proche de chez vous"} (${fr(d)} km, ${p.quartier})` : `À ${fr(d)} km (${p.quartier})`;
    const spec = p.description.split(", ").slice(0, 2).join(", ").toLowerCase();
    return `${where}, ${spec}, noté ${fr(p.note)}/5${p.disponible ? "" : ", actuellement indisponible"}.`;
  }

  return { match, explain, normalize, categoryScores, haversineKm };
})();
if (typeof module !== "undefined") module.exports = ENGINE;
