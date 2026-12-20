// Interface Qrib : recherche, carte, réglages, évaluation.
{
  // Optionnel : URL de l'API Python déployée (api.py) pour des explications rédigées par le LLM.
  // Laisser vide : les explications sont construites à partir des données, sans LLM.
  const API_URL = "";

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fr = (x, d = 1) => x.toFixed(d).replace(".", ",");

  const QUARTIERS = [
    ["Sahloul", 35.836, 10.596], ["Khezama", 35.846, 10.606], ["Sousse Médina", 35.827, 10.637],
    ["Sousse Riadh", 35.803, 10.606], ["Bouhsina", 35.818, 10.62], ["Zaouiet Sousse", 35.79, 10.63],
    ["Hammam Sousse", 35.86, 10.595], ["Kantaoui", 35.891, 10.596], ["Akouda", 35.869, 10.565],
    ["Kalâa Kebira", 35.868, 10.534], ["Msaken", 35.731, 10.581], ["Monastir", 35.766, 10.812],
  ];

  const EXAMPLES = [
    ["Sans mot-clé", "il y a de l'eau partout dans ma cuisine", "Sahloul"],
    ["Darija", "nheb sabbek fi msaken, 3andi mochkla fil robinet", "Msaken"],
    ["Darija", "el klimatizeur mta3i ma3adech yekhdem", "Monastir"],
    ["Fautes", "j ai une fuitte au niveau du lavabo urgen", "Khezama"],
    ["Sans mot-clé", "ma voiture ne démarre plus", "Bouhsina"],
    ["Darija", "nheb n7awel men dar l dar", "Zaouiet Sousse"],
    ["Français", "Je suis bloqué dehors, j'ai perdu mes clés", "Sousse Riadh"],
    ["Hors catalogue", "mon chien est malade il faut un vétérinaire", "Sahloul"],
  ];

  // Style et pictogramme de chaque catégorie (illustration affichée si aucune photo n'est fournie).
  const CAT = {
    "Plomberie": ["plomberie", "#0b63ce", "#64b5f6", '<path d="M30 70h22v-8h10a10 10 0 0 0 10-10V40h8V28H62v12h-8v-6H30z" fill="#fff"/><path d="M76 58c0 6-4 10-8 16-4-6-8-10-8-16a8 8 0 0 1 16 0z" fill="#bfe3ff"/>'],
    "Électricité": ["electricite", "#f29d0b", "#ffd36b", '<path d="M58 14 30 58h18l-6 30 30-46H54z" fill="#fff"/>'],
    "Climatisation": ["climatisation", "#0891b2", "#7ee3f5", '<rect x="18" y="26" width="64" height="24" rx="6" fill="#fff"/><path d="M26 42h48" stroke="#0891b2" stroke-width="3"/><path d="M34 60v16M50 60v20M66 60v16" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'],
    "Menuiserie": ["menuiserie", "#a0612b", "#e6b37c", '<rect x="22" y="56" width="56" height="14" rx="3" fill="#fff"/><path d="M30 56 56 22l10 8-22 26z" fill="#fde7cd"/>'],
    "Peinture": ["peinture", "#d9467a", "#ff9fc0", '<rect x="22" y="24" width="48" height="18" rx="5" fill="#fff"/><path d="M70 33h8v18H48v10" stroke="#fff" stroke-width="4" fill="none"/><rect x="43" y="60" width="10" height="22" rx="3" fill="#fff"/>'],
    "Ménage": ["menage", "#0f9d7a", "#7fe0c4", '<path d="M52 14v40" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M34 54h36l6 30H28z" fill="#fff"/><circle cx="76" cy="24" r="4" fill="#fff"/><circle cx="26" cy="34" r="3" fill="#fff"/>'],
    "Cours particuliers": ["cours", "#5b5bd6", "#a9a9ff", '<path d="M16 34 50 20l34 14-34 14z" fill="#fff"/><path d="M30 42v16c10 8 30 8 40 0V42" fill="#dcdcff"/><path d="M80 36v22" stroke="#fff" stroke-width="3"/>'],
    "Mécanique auto": ["mecanique", "#334155", "#94a3b8", '<path d="M18 58l8-18c2-4 4-6 9-6h30c5 0 7 2 9 6l8 18v12H18z" fill="#fff"/><circle cx="32" cy="70" r="7" fill="#334155" stroke="#fff" stroke-width="3"/><circle cx="68" cy="70" r="7" fill="#334155" stroke="#fff" stroke-width="3"/>'],
    "Photographie": ["photographie", "#7c3aed", "#c4a6ff", '<rect x="18" y="32" width="64" height="42" rx="8" fill="#fff"/><rect x="36" y="24" width="20" height="10" rx="3" fill="#fff"/><circle cx="50" cy="53" r="12" fill="#7c3aed"/><circle cx="50" cy="53" r="6" fill="#c4a6ff"/>'],
    "Coiffure à domicile": ["coiffure", "#c2410c", "#ffb48a", '<circle cx="34" cy="68" r="9" fill="none" stroke="#fff" stroke-width="5"/><circle cx="66" cy="68" r="9" fill="none" stroke="#fff" stroke-width="5"/><path d="M40 61 70 20M60 61 30 20" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'],
    "Jardinage": ["jardinage", "#2f8f3a", "#9ee3a2", '<path d="M50 84V46" stroke="#fff" stroke-width="5"/><path d="M50 50C30 50 22 36 24 22c16 0 26 10 26 28zM50 58c18 0 28-12 26-26-16 0-26 8-26 26z" fill="#fff"/>'],
    "Serrurerie": ["serrurerie", "#b45309", "#fcd34d", '<circle cx="36" cy="44" r="16" fill="none" stroke="#fff" stroke-width="7"/><path d="M48 54 78 82M66 70l8-8M72 76l6-6" stroke="#fff" stroke-width="7" stroke-linecap="round"/>'],
    "Déménagement": ["demenagement", "#1d4ed8", "#93c5fd", '<rect x="14" y="30" width="44" height="36" rx="3" fill="#fff"/><path d="M58 42h16l10 12v12H58z" fill="#dbeafe"/><circle cx="30" cy="70" r="7" fill="#1d4ed8" stroke="#fff" stroke-width="3"/><circle cx="72" cy="70" r="7" fill="#1d4ed8" stroke="#fff" stroke-width="3"/>'],
    "Garde d’enfants": ["garde-enfants", "#db2777", "#fbcfe8", '<circle cx="50" cy="36" r="14" fill="#fff"/><path d="M26 82c2-16 12-26 24-26s22 10 24 26z" fill="#fff"/><circle cx="45" cy="35" r="2" fill="#db2777"/><circle cx="55" cy="35" r="2" fill="#db2777"/>'],
    "Informatique": ["informatique", "#0e7490", "#67e8f9", '<rect x="22" y="24" width="56" height="38" rx="5" fill="#fff"/><rect x="28" y="30" width="44" height="26" rx="2" fill="#0e7490"/><path d="M14 70h72l-6 8H20z" fill="#fff"/>'],
    "Électroménager": ["electromenager", "#475569", "#cbd5e1", '<rect x="26" y="16" width="48" height="68" rx="6" fill="#fff"/><circle cx="50" cy="56" r="17" fill="#475569"/><circle cx="50" cy="56" r="10" fill="#cbd5e1"/><circle cx="36" cy="26" r="3" fill="#475569"/>'],
  };

  // Vignette : vraie photo docs/photos/<categorie>.jpg si présente, sinon illustration.
  function thumb(cat) {
    const [slug, c1, c2, art] = CAT[cat];
    return `<div class="ph"><svg viewBox="0 0 100 90" aria-hidden="true"><defs><linearGradient id="g-${slug}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c2}"/><stop offset="1" stop-color="${c1}"/></linearGradient></defs><rect width="100" height="90" fill="url(#g-${slug})"/><circle cx="84" cy="10" r="26" fill="#fff" opacity=".12"/>${art}</svg><img src="photos/${slug}.jpg" alt="" loading="lazy" onerror="this.remove()"></div>`;
  }

  // ---- état
  const state = { lat: 35.836, lng: 10.596, last: null };
  const opts = () => ({
    wSens: +$("wSens").value, wDist: +$("wDist").value, wNote: +$("wNote").value,
    scaleKm: +$("scale").value, onlyAvailable: $("avail").checked,
    maxKm: Number($("radius").value), topK: +$("topk").value,
  });

  // ---- formulaire et exemples
  $("quartier").innerHTML = QUARTIERS.map(([n]) => `<option>${esc(n)}</option>`).join("") + '<option value="carte">Position sur la carte</option>';
  $("chips").innerHTML = EXAMPLES.map(([k, t], i) => `<button type="button" data-i="${i}"><b>${esc(k)}</b>${esc(t)}</button>`).join("");

  function setQuartier(name) {
    const q = QUARTIERS.find((x) => x[0] === name);
    if (q) { state.lat = q[1]; state.lng = q[2]; $("quartier").value = name; }
  }
  $("chips").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const [, text, quartier] = EXAMPLES[+b.dataset.i];
    $("q").value = text; setQuartier(quartier); run();
  });
  $("quartier").addEventListener("change", () => { setQuartier($("quartier").value); run(); });
  $("form").addEventListener("submit", (e) => { e.preventDefault(); run(); });

  // ---- réglages
  const sliders = [["wSens", "oSens", (v) => fr(+v, 2)], ["wDist", "oDist", (v) => fr(+v, 2)], ["wNote", "oNote", (v) => fr(+v, 2)], ["scale", "oScale", (v) => `${v} km`]];
  function syncOutputs() { for (const [i, o, f] of sliders) $(o).textContent = f($(i).value); }
  for (const id of ["wSens", "wDist", "wNote", "scale", "avail", "radius", "topk"]) {
    $(id).addEventListener("input", () => { markPreset(); syncOutputs(); run(); });
  }
  $("presets").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const [s, d, n] = b.dataset.p.split(",");
    $("wSens").value = s; $("wDist").value = d; $("wNote").value = n; $("scale").value = 8;
    markPreset(); syncOutputs(); run();
  });
  function markPreset() {
    const cur = [$("wSens").value, $("wDist").value, $("wNote").value].map(Number).join(",");
    for (const b of $("presets").children) b.setAttribute("aria-pressed", String(b.dataset.p.split(",").map(Number).join(",") === cur && $("scale").value === "8"));
  }

  // ---- résultats
  async function llmExplanations(text) {
    if (!API_URL) return null;
    try {
      const r = await fetch(`${API_URL}/match?texte=${encodeURIComponent(text)}&lat=${state.lat}&lng=${state.lng}`);
      const data = await r.json();
      return Object.fromEntries(data.resultats.map((p) => [p.id, p.explication]));
    } catch { return null; }
  }

  function run() {
    const text = $("q").value.trim();
    const res = ENGINE.match(text, state.lat, state.lng, opts());
    state.last = res;
    renderBrain(text, res);
    renderMap(res);
    renderSplit(res);
    const list = $("results"), none = $("none");
    if (!text) { list.innerHTML = ""; none.hidden = false; none.innerHTML = "<h4>Décrivez votre besoin</h4><p class='lead'>Par exemple : « mon frigo ne refroidit plus ».</p>"; $("rnote").textContent = ""; return; }
    if (res.none || !res.results.length) {
      list.innerHTML = ""; none.hidden = false;
      none.innerHTML = res.none
        ? `<h4>Aucun prestataire ne correspond</h4><p class="lead">${res.outOfScope ? "Ce besoin sort de notre catalogue (artisans et services à domicile)." : "La demande ne ressemble à aucun métier du catalogue."} Plutôt que de proposer n'importe qui, Qrib préfère le dire.</p>`
        : `<h4>Personne dans ce rayon</h4><p class="lead">Élargissez le rayon ou décochez « Disponibles seulement ».</p>`;
      $("rtitle").textContent = "Résultats"; $("rnote").textContent = "";
      return;
    }
    none.hidden = true;
    const cat = res.results[0].categorie;
    $("rtitle").textContent = `${cat} près de ${$("quartier").value === "carte" ? "votre position" : $("quartier").value}`;
    $("rnote").textContent = `${res.results.length} proposé${res.results.length > 1 ? "s" : ""}`;
    list.innerHTML = res.results.map((p, i) => {
      const o = opts(), tot = o.wSens + o.wDist + o.wNote || 1;
      const parts = [[o.wSens * p.relevance, "var(--blue)"], [o.wDist * p.proximity, "#4fb3e8"], [o.wNote * p.rating, "var(--coral)"]];
      return `<li class="res${i === 0 ? " top" : ""}">${thumb(p.categorie)}
        <div><h4>${esc(p.categorie)} · ${esc(p.quartier)}${p.disponible ? "" : ' <span class="tag off">Indisponible</span>'}${i === 0 ? ' <span class="tag">Meilleur choix</span>' : ""}</h4>
        <p data-exp="${esc(p.id)}">${esc(ENGINE.explain(p))}</p>
        <div class="meta"><span><b>${fr(p.dist)} km</b></span><span><b>${fr(p.note)}</b>/5</span><span>${esc(p.description)}</span></div></div>
        <div class="sc"><strong>${Math.round(p.score * 100)}</strong><span>score sur 100</span>
        <div class="stack3" title="sens, distance, note">${parts.map(([v, c]) => `<i style="width:${(100 * v / tot).toFixed(1)}%;background:${c}"></i>`).join("")}</div></div></li>`;
    }).join("");
    llmExplanations(text).then((m) => {
      if (!m) return;
      for (const el of list.querySelectorAll("[data-exp]")) if (m[el.dataset.exp]) el.textContent = m[el.dataset.exp];
    });
  }

  function renderBrain(text, res) {
    $("norm").textContent = ENGINE.normalize(text) || "…";
    const top = res.scores.slice(0, 5);
    $("bars").innerHTML = top.map(([c, s], i) => `<div class="bar${i === 0 && !res.none ? " win" : ""}"><span>${esc(c)}</span><div><i style="width:${(s * 100).toFixed(0)}%"></i></div><span>${Math.round(s * 100)}%</span></div>`).join("") +
      `<p style="margin:10px 0 0;color:var(--mute);font-size:14px">Seuil pour proposer quelqu'un : 45 %. ${res.none ? "Ici, personne n'est proposé." : ""}</p>`;
  }

  function renderSplit(res) {
    const p = res.results?.[0];
    if (!p) { $("split").innerHTML = ""; $("splitnote").textContent = "Lancez une recherche pour voir le détail du score du n°1."; return; }
    const o = opts(), tot = o.wSens + o.wDist + o.wNote || 1;
    const parts = [["Sens", o.wSens * p.relevance, "var(--blue)"], ["Distance", o.wDist * p.proximity, "#2b8fd6"], ["Note", o.wNote * p.rating, "var(--coral)"]];
    $("split").innerHTML = parts.map(([n, v, c]) => `<i style="width:${Math.max(100 * v / tot / p.score * (p.disponible ? 1 : 0.7), 8).toFixed(1)}%;background:${c}">${n} ${Math.round(100 * v / tot)}</i>`).join("");
    $("splitnote").textContent = `N°1 actuel : ${p.categorie} à ${p.quartier}, ${fr(p.dist)} km, noté ${fr(p.note)}/5, score ${Math.round(p.score * 100)}/100.`;
  }

  // ---- carte (positions GPS réelles projetées, pas de fond de carte)
  const B = { lat0: 35.715, lat1: 35.905, lng0: 10.515, lng1: 10.83 };
  const X = (lng) => 24 + ((lng - B.lng0) / (B.lng1 - B.lng0)) * 512;
  const Y = (lat) => 396 - ((lat - B.lat0) / (B.lat1 - B.lat0)) * 372;
  function renderMap(res) {
    const chosen = new Set((res.results || []).map((r) => r.id));
    const kmPx = X(B.lng0 + 5 / (111.32 * Math.cos(35.8 * Math.PI / 180))) - X(B.lng0);
    let s = `<rect x="0" y="0" width="560" height="420" fill="var(--soft)"/>`;
    s += QUARTIERS.map(([n, la, lo]) => `<text x="${X(lo)}" y="${Y(la) - 12}" text-anchor="middle" font-size="12" fill="var(--mute)">${esc(n)}</text>`).join("");
    s += (res.results || []).map((r) => `<line x1="${X(state.lng)}" y1="${Y(state.lat)}" x2="${X(r.lng)}" y2="${Y(r.lat)}" stroke="var(--blue)" stroke-width="1.5" stroke-dasharray="4 4" opacity=".7"/>`).join("");
    s += PROVIDERS.map((p) => `<circle cx="${X(p.lng)}" cy="${Y(p.lat)}" r="${chosen.has(p.id) ? 7 : 4}" fill="${chosen.has(p.id) ? "var(--blue)" : "#9fb2c8"}" stroke="var(--card)" stroke-width="2"><title>${esc(p.categorie)} · ${esc(p.quartier)}</title></circle>`).join("");
    s += `<g transform="translate(${X(state.lng)},${Y(state.lat)})"><circle r="14" fill="var(--coral)" opacity=".2"/><circle r="7" fill="var(--coral)" stroke="#fff" stroke-width="2.5"/></g>`;
    s += `<g transform="translate(24,404)"><path d="M0 0h${kmPx.toFixed(1)}" stroke="var(--mute)" stroke-width="3"/><text x="${(kmPx + 8).toFixed(1)}" y="4" font-size="12" fill="var(--mute)">5 km</text></g>`;
    $("map").innerHTML = s;
  }
  $("map").addEventListener("click", (e) => {
    const svg = $("map"), pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    state.lng = B.lng0 + ((p.x - 24) / 512) * (B.lng1 - B.lng0);
    state.lat = B.lat0 + ((396 - p.y) / 372) * (B.lat1 - B.lat0);
    $("quartier").value = "carte"; run();
  });

  // ---- évaluation
  const SET_A = [
    ["J’ai une fuite d’eau sous l’évier, besoin d’un plombier", 35.846, 10.606, "P02"], ["nheb sabbek fi msaken, 3andi mochkla fil robinet", 35.731, 10.581, "P04"],
    ["Mon climatiseur ne refroidit plus", 35.836, 10.596, "P08"], ["el klimatizeur mta3i ma3adech yekhdem", 35.764, 10.811, "P09"],
    ["Coupure de courant dans toute la maison", 35.87, 10.535, "P06"], ["nheb trisien bech ybadel prise w dhaw", 35.846, 10.606, "P05"],
    ["Je cherche une femme de ménage pour un appartement", 35.846, 10.606, "P14"], ["nheb nejjar ya3melli placard", 35.869, 10.565, "P10"],
    ["Cours de maths pour mon fils en bac", 35.836, 10.596, "P16"], ["Je suis bloqué dehors, j’ai perdu mes clés", 35.803, 10.606, "P24"],
  ];
  const SET_B = [
    ["il y a de l'eau partout dans ma cuisine", 35.836, 10.596, "P01"], ["j ai une fuitte au niveau du lavabo urgen", 35.846, 10.606, "P02"],
    ["nheb sabek yesla7li el robinet", 35.731, 10.581, "P04"], ["el dhaw ta7 fil dar kamla w disjoncteur ytih", 35.868, 10.534, "P06"],
    ["plus de lumière dans tout l'appartement depuis ce matin", 35.868, 10.534, "P06"], ["la clim fait un bruit bizarre et souffle chaud", 35.766, 10.812, "P09"],
    ["el klim ma tberredch", 35.836, 10.596, "P08"], ["ma voiture ne démarre plus", 35.818, 10.62, "P19"],
    ["karhba mta3i t7eb vidange", 35.868, 10.534, "P18"], ["machine a laver qui fuit et ne tourne plus", 35.79, 10.63, "P28"],
    ["el frigo ma3adech ybarred", 35.79, 10.63, "P28"], ["je voudrais repeindre ma chambre", 35.827, 10.637, "P12"],
    ["nheb n7awel men dar l dar", 35.79, 10.63, "P25"], ["qqn pour garder mon bébé ce soir", 35.86, 10.595, "P26"],
    ["mon pc est très lent et le wifi coupe", 35.827, 10.637, "P27"], ["coiffure et maquillage pour mon mariage samedi", 35.836, 10.596, "P22"],
    ["photographe pour fiancailles", 35.766, 10.812, "P20"], ["nheb chkoun ycoupili el gazon fil jnina", 35.891, 10.596, "P23"],
    ["cours d'anglais pour ma fille", 35.827, 10.637, "P17"], ["j'ai oublié mes clefs à l'intérieur", 35.803, 10.606, "P24"],
    ["nettoyage après travaux de rénovation", 35.86, 10.595, "P15"], ["changer mes fenêtres en alu", 35.818, 10.62, "P11"],
    ["mon chien est malade il faut un vétérinaire", 35.836, 10.596, "AUCUN"], ["je cherche un avocat pour un divorce", 35.846, 10.606, "AUCUN"],
    ["nheb pizza taw", 35.836, 10.596, "AUCUN"], ["bonjour", 35.836, 10.596, "AUCUN"],
    ["le chauffe-eau ne chauffe plus", 35.836, 10.596, "P01"], ["électricien pour installer des prises dans la cuisine", 35.846, 10.606, "P05"],
  ];
  let evalRows = [];
  function runEval(set, label) {
    evalRows = set.map(([t, la, lo, exp]) => {
      const r = ENGINE.match(t, la, lo);
      const got = r.none || !r.results.length ? "AUCUN" : r.results[0].id;
      return { t, exp, got, ok: got === exp };
    });
    const ok = evalRows.filter((r) => r.ok).length;
    $("acc").textContent = `${ok}/${evalRows.length}`;
    $("accnote").textContent = `Top-1 accuracy sur ${label}, réglages par défaut.`;
    $("evalrows").innerHTML = evalRows.map((r) => `<tr><td data-l="Demande">${esc(r.t)}</td><td data-l="Attendu">${r.exp}</td><td data-l="Obtenu">${r.got}</td><td data-l="Résultat" class="${r.ok ? "ok" : "ko"}">${r.ok ? "Correct" : "Erreur"}</td></tr>`).join("");
  }
  $("setA").addEventListener("click", () => { runEval(SET_A, "les 10 exemples fournis"); $("setA").setAttribute("aria-pressed", "true"); $("setB").setAttribute("aria-pressed", "false"); });
  $("setB").addEventListener("click", () => { runEval(SET_B, "les 28 demandes difficiles"); $("setB").setAttribute("aria-pressed", "true"); $("setA").setAttribute("aria-pressed", "false"); });

  addEventListener("claude:export", (e) => {
    e.detail.setRows("#results", (state.last?.results || []).map((p, i) => ({ Rang: i + 1, Catégorie: p.categorie, Quartier: p.quartier, "Distance (km)": fr(p.dist), Note: p.note, Disponible: p.disponible ? "oui" : "non", Score: Math.round(p.score * 100), Explication: ENGINE.explain(p) })));
  });

  // ---- démarrage
  syncOutputs();
  setQuartier("Sahloul");
  run();
  runEval(SET_A, "les 10 exemples fournis");
}
