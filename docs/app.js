// Interface Qrib : recherche simple, tuiles de métiers, carte, mode expert.
{
  // Optionnel : URL de l'API Python déployée (api.py) pour des explications rédigées par le LLM.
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

  // Tuiles : un toucher lance la recherche, pas besoin d'écrire.
  const TILES = [
    ["Plomberie", "Plombier", "plombier fuite d'eau"], ["Électricité", "Électricien", "électricien panne de courant"],
    ["Climatisation", "Climatisation", "climatiseur en panne"], ["Ménage", "Ménage", "femme de ménage"],
    ["Serrurerie", "Serrurier", "serrurier porte bloquée"], ["Mécanique auto", "Mécanicien", "mécanicien voiture"],
    ["Électroménager", "Frigo, machine", "réparation frigo machine à laver"], ["Informatique", "PC, Wi-Fi", "réparation pc wifi"],
    ["Menuiserie", "Menuisier", "menuisier placard"], ["Peinture", "Peintre", "peintre repeindre"],
    ["Jardinage", "Jardinier", "jardinier gazon"], ["Déménagement", "Déménagement", "déménagement camion"],
    ["Cours particuliers", "Cours", "cours particuliers maths"], ["Garde d’enfants", "Baby-sitter", "baby sitter"],
    ["Coiffure à domicile", "Coiffure", "coiffeuse à domicile"], ["Photographie", "Photographe", "photographe mariage"],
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

  // Noms fictifs pour la démo (le moteur n'utilise que les données du test).
  const NAMES = { P01: "Karim B.", P02: "Hichem T.", P03: "Anis M.", P04: "Sami K.", P05: "Walid H.", P06: "Mourad J.", P07: "Amine S.",
    P08: "Bilel R.", P09: "Fathi Z.", P10: "Lotfi G.", P11: "Nabil A.", P12: "Riadh D.", P13: "Skander M.", P14: "Fatma C.", P15: "Hela B.",
    P16: "Ines K.", P17: "Sonia L.", P18: "Hamza T.", P19: "Yassine F.", P20: "Oussama N.", P21: "Rania H.", P22: "Amel S.", P23: "Habib O.",
    P24: "Mehdi Z.", P25: "Chokri B.", P26: "Mariem J.", P27: "Aymen K.", P28: "Tarek M." };
  const initials = (id) => NAMES[id].split(" ").map((w) => w[0]).join("");
  const avatar = (p) => `<span class="av" style="background:var(--cobalt);color:var(--bg)" aria-hidden="true">${esc(initials(p.id))}</span>`;
  const HINTS = ["el klim ma tberredch", "ma voiture ne démarre plus", "nheb trisien bech ybadel prise", "j'ai perdu mes clés", "el frigo ma3adech ybarred", "nheb nejjar ya3melli placard"];

  function icon(cat) {
    const [slug, c1, c2, art] = CAT[cat];
    return `<svg viewBox="0 0 100 90" aria-hidden="true"><rect width="100" height="90" fill="${c1}"/><circle cx="84" cy="10" r="26" fill="${c2}" opacity=".5"/>${art}</svg>`;
  }

  // Photo du métier (portrait sur fond noir) ou, à défaut, l'illustration.
  const NO_PHOTO = new Set();
  const photo = (cat, lazy = true) => {
    const slug = CAT[cat][0];
    return NO_PHOTO.has(slug) ? `<svg viewBox="0 0 100 133" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="100" height="133" fill="#000"/><circle cx="50" cy="52" r="34" fill="${CAT[cat][1]}" opacity=".35"/><g transform="translate(12 18) scale(.76)">${CAT[cat][3]}</g></svg>` : `<img src="img/${slug}.webp" alt="" ${lazy ? 'loading="lazy"' : ""}>`;
  };
  const glow = (cat) => CAT[cat][2];
  const COUNT = PROVIDERS.reduce((m, p) => ((m[p.categorie] = (m[p.categorie] || 0) + 1), m), {});

  // ---- état
  const state = { lat: 35.836, lng: 10.596, last: null, showAll: false };
  const opts = () => ({
    wSens: +$("wSens").value, wDist: +$("wDist").value, wNote: +$("wNote").value,
    scaleKm: +$("scale").value, onlyAvailable: $("avail").checked,
    maxKm: Number($("radius").value), topK: +$("topk").value,
  });

  // ---- formulaire, quartier, tuiles
  $("quartier").innerHTML = QUARTIERS.map(([n]) => `<option>${esc(n)}</option>`).join("") + '<option value="carte">Ma position sur la carte</option>';
  function setQuartier(name) {
    const q = QUARTIERS.find((x) => x[0] === name);
    if (q) { state.lat = q[1]; state.lng = q[2]; $("quartier").value = name; }
  }
  function drawTiles() {
    $("tiles").innerHTML = TILES.map(([cat, label], i) => `<button type="button" class="tile" data-i="${i}" style="--i:${i}"><span class="im">${photo(cat)}</span><span class="lbl"><b>${esc(label)}</b><small>${COUNT[cat] || 0} pro${COUNT[cat] > 1 ? "s" : ""}</small></span></button>`).join("");
    $("pills").innerHTML = TILES.map(([, label], i) => `<button type="button" data-i="${i}">${esc(label)}</button>`).join("");
  }
  $("pills").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    $("q").value = TILES[+b.dataset.i][2]; run(true);
  });
  $("tiles").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    $("q").value = TILES[+b.dataset.i][2]; run(true);
  });
  // Inclinaison 3D légère des cartes au survol
  const canTilt = false;
  if (canTilt) {
    $("tiles").addEventListener("pointermove", (e) => {
      const t = e.target.closest(".tile"); if (!t) return;
      const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      t.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-4px)`;
    });
    $("tiles").addEventListener("pointerout", (e) => { const t = e.target.closest(".tile"); if (t && !t.contains(e.relatedTarget)) t.style.transform = ""; });
  }
  $("quartier").addEventListener("change", () => { setQuartier($("quartier").value); run(); });
  $("form").addEventListener("submit", (e) => { e.preventDefault(); run(true); });

  // ---- mode expert
  $("expertBtn").addEventListener("click", () => {
    const on = $("expertBtn").getAttribute("aria-pressed") !== "true";
    $("expertBtn").setAttribute("aria-pressed", String(on));
    $("expert").hidden = !on;
    if (on) $("expert").scrollIntoView();
  });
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

  // ---- résultats en langage simple
  const stars = (n) => "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n));
  const place = () => ($("quartier").value === "carte" ? "votre position" : $("quartier").value);

  async function llmExplanations(text) {
    if (!API_URL) return null;
    try {
      const r = await fetch(`${API_URL}/match?texte=${encodeURIComponent(text)}&lat=${state.lat}&lng=${state.lng}`);
      const data = await r.json();
      return Object.fromEntries(data.resultats.map((p) => [p.id, p.explication]));
    } catch { return null; }
  }

  function run(scroll = false) {
    const text = $("q").value.trim();
    const res = ENGINE.match(text || " ", state.lat, state.lng, opts());
    state.last = res;
    renderBrain(text, res);
    renderMap(res);
    const list = $("results"), none = $("none");
    if (!text) {
      list.innerHTML = ""; none.hidden = false;
      none.innerHTML = `<div class="empty"><h3>Dites-nous ce qui ne va pas</h3><p class="lead">Écrivez votre souci en haut, ou touchez un métier.</p></div>`;
      $("rtitle").textContent = "Les artisans pour vous"; $("rlead").textContent = "";
      $("peeks").innerHTML = "";
      return;
    }
    if (res.none || !res.results.length) {
      list.innerHTML = ""; none.hidden = false;
      none.innerHTML = res.none
        ? `<div class="empty"><h3>Désolé, personne pour ce besoin</h3><p class="lead">${res.outOfScope ? "Ce besoin ne fait pas partie de nos services (artisans et aide à domicile)." : "Nous n'avons pas compris de quel métier il s'agit."} Essayez avec d'autres mots, ou touchez un métier ci-dessus.</p></div>`
        : `<div class="empty"><h3>Personne dans ce rayon</h3><p class="lead">Élargissez le rayon ou décochez « Disponibles seulement » dans le mode expert.</p></div>`;
      $("rtitle").textContent = "Aucun résultat"; $("rlead").textContent = ""; $("demoNote").hidden = true;
      $("peeks").innerHTML = "";
      if (scroll) $("trouver").scrollIntoView();
      return;
    }
    none.hidden = true; $("demoNote").hidden = false;
    const r0 = res.results[0];
    $("rtitle").textContent = `${r0.categorie} près de ${place()}`;
    $("rlead").textContent = `Classés du meilleur au moins bon : proches, bien notés et disponibles d'abord.`;
    $("peeks").innerHTML = res.results.slice(0, 3).map((p, i) => `<div class="peek" style="--i:${i}">${avatar(p)}<div><b>${esc(NAMES[p.id])}</b><span>${esc(p.categorie)} · ${fr(p.dist)} km</span></div><em>${fr(p.note)} ★</em></div>`).join("");
    list.innerHTML = res.results.map((p, i) => {
      const [slug] = CAT[p.categorie];
      return `<li class="res${i === 0 ? " top" : ""}" style="--i:${i}" id="r-${esc(p.id)}" data-open="${esc(p.id)}" tabindex="0" aria-label="Voir le profil de ${esc(NAMES[p.id])}">
        <div class="rank">${i + 1}</div>
        <div><div class="badges">${i === 0 ? '<span class="bdg best">Notre meilleur choix</span>' : ""}${p.disponible ? '<span class="bdg on">Disponible</span>' : '<span class="bdg off">Pas disponible en ce moment</span>'}</div>
        <div class="who">${avatar(p)}<h3>${esc(NAMES[p.id])}</h3></div>
        <p class="trade" style="color:var(--ink)">${esc(p.categorie)} · ${esc(p.quartier)}</p>
        <p data-exp="${esc(p.id)}">${esc(ENGINE.explain(p))}</p>
        <div class="facts"><span><strong>${fr(p.dist)} km</strong> de chez vous</span><span><span class="stars" aria-hidden="true">${stars(p.note)}</span> ${fr(p.note)}/5</span>
        <button type="button" class="see" data-id="${esc(p.id)}">Voir sur la carte</button></div></div></li>`;
    }).join("");
    llmExplanations(text).then((m) => {
      if (!m) return;
      for (const el of list.querySelectorAll("[data-exp]")) if (m[el.dataset.exp]) el.textContent = m[el.dataset.exp];
    });
    if (scroll) $("trouver").scrollIntoView();
  }
  $("results").addEventListener("keydown", (e) => {
    const li = e.target.closest("[data-open]");
    if (li && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openProfile(li.dataset.open); }
  });
  $("results").addEventListener("click", (e) => {
    const b = e.target.closest(".see");
    if (!b) { const li = e.target.closest("[data-open]"); if (li) openProfile(li.dataset.open); return; }
    state.focus = b.dataset.id; renderMap(state.last);
    document.querySelectorAll(".res").forEach((el) => el.classList.toggle("hl", el.id === "r-" + b.dataset.id));
    $("map").scrollIntoView({ block: "center" });
  });

  // ---- fiche artisan
  const level = (x, words) => words[x > 0.8 ? 0 : x > 0.55 ? 1 : x > 0.3 ? 2 : 3];
  function openProfile(id) {
    const p = state.last.results.find((r) => r.id === id); if (!p) return;
    const [slug] = CAT[p.categorie];
    $("dAv").outerHTML = avatar(p).replace('class="av"', 'class="av" id="dAv"');
    $("dName").textContent = NAMES[p.id];
    $("dSub").textContent = `${p.categorie} · ${p.quartier} · ${fr(p.note)}/5`;
    $("dBadges").innerHTML = (p.id === state.last.results[0].id ? '<span class="bdg best">Notre meilleur choix</span>' : "") +
      (p.disponible ? '<span class="bdg on">Disponible</span>' : '<span class="bdg off">Pas disponible en ce moment</span>');
    const rows = [
      ["Votre besoin", p.relevance, level(p.relevance, ["Correspond très bien", "Correspond bien", "Correspond en partie", "Faible"])],
      ["Distance", p.proximity, `${fr(p.dist)} km`],
      ["Avis clients", p.rating, level(p.rating, ["Excellent", "Très bien", "Bien", "Moyen"])],
    ];
    $("dWhy").innerHTML = rows.map(([l, v, t]) => `<div><span>${l}</span><i style="width:${Math.max(6, v * 100).toFixed(0)}%"></i><em>${esc(t)}</em></div>`).join("");
    $("dSkills").innerHTML = p.description.split(", ").map((x) => `<span>${esc(x)}</span>`).join("");
    $("bDone").hidden = true; $("book").hidden = false; $("book").dataset.id = p.id;
    $("dlg").showModal();
  }
  $("dClose").addEventListener("click", () => $("dlg").close());
  $("dlg").addEventListener("click", (e) => { if (e.target === $("dlg")) $("dlg").close(); });
  $("book").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = NAMES[$("book").dataset.id];
    $("book").hidden = true; $("bDone").hidden = false;
    $("bDone").textContent = `Démo : aucune demande n'a été envoyée. Dans la vraie application, ${name} recevrait votre demande (« ${$("bWhen").value} ») et vous répondrait ici.`;
    $("bMsg").value = "";
  });

  // ---- phrases d'exemple qui défilent
  let hintI = 0;
  const showHint = () => { $("hint").textContent = `« ${HINTS[hintI % HINTS.length]} »`; };
  $("hint").addEventListener("click", () => { $("q").value = HINTS[hintI % HINTS.length]; run(true); });
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(() => { hintI++; showHint(); }, 3500);

  function renderBrain(text, res) {
    $("norm").textContent = ENGINE.normalize(text) || "…";
    $("bars").innerHTML = res.scores.slice(0, 5).map(([c, s], i) => `<div class="bar${i === 0 && !res.none ? " win" : ""}"><span>${esc(c)}</span><div><i style="width:${(s * 100).toFixed(0)}%"></i></div><span>${Math.round(s * 100)}%</span></div>`).join("") +
      `<p style="margin:10px 0 0;color:var(--mute);font-size:14px">Seuil pour proposer quelqu'un : 45 %.</p>`;
  }

  // ---- carte (positions GPS réelles projetées)
  const B = { lat0: 35.715, lat1: 35.905, lng0: 10.515, lng1: 10.83 };
  const X = (lng) => 24 + ((lng - B.lng0) / (B.lng1 - B.lng0)) * 512;
  const Y = (lat) => 396 - ((lat - B.lat0) / (B.lat1 - B.lat0)) * 372;
  // ---- vraie carte (OpenStreetMap via Leaflet). Si les fonds de carte ne chargent pas, la carte simple reste.
  const LM = { map: null, layer: null, ready: false, byId: {} };
  function initLeaflet() {
    if (!window.L) return;
    LM.map = L.map("lmap", { zoomControl: true, scrollWheelZoom: false, attributionControl: true }).setView([state.lat, state.lng], 12);
    // Tuiles OpenStreetMap standard : gratuites, sans clé (le mode sombre les inverse en CSS).
    const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">contributeurs OpenStreetMap</a>',
    }).addTo(LM.map);
    $("lmap").hidden = false; // la carte doit être visible pour charger ses tuiles
    LM.map.invalidateSize();
    let loaded = false;
    tiles.once("tileload", () => { loaded = true; LM.ready = true; $("map").style.display = "none"; renderMap(state.last); });
    setTimeout(() => { if (!loaded) { $("lmap").hidden = true; LM.map.remove(); LM.map = null; } }, 6000);
    LM.map.on("click", (e) => { state.lat = e.latlng.lat; state.lng = e.latlng.lng; $("quartier").value = "carte"; state.focus = null; run(); });
    LM.layer = L.layerGroup().addTo(LM.map);
  }
  function renderLeaflet(res) {
    const css = getComputedStyle(document.documentElement);
    const blue = css.getPropertyValue("--cobalt").trim() || "#1b5fa8", coral = css.getPropertyValue("--coral").trim() || "#c4512d";
    LM.layer.clearLayers(); LM.byId = {};
    const chosen = new Set((res?.results || []).map((r) => r.id));
    const pts = [[state.lat, state.lng]];
    for (const p of PROVIDERS) {
      const on = chosen.has(p.id);
      const d = ENGINE.haversineKm(state.lat, state.lng, p.lat, p.lng);
      const m = L.circleMarker([p.lat, p.lng], { radius: on ? 9 : 5, color: "#fff", weight: 2, fillColor: on ? blue : "#8a96a3", fillOpacity: 1 })
        .bindPopup(`<b>${esc(NAMES[p.id])}</b><br>${esc(p.categorie)} · ${esc(p.quartier)}<br>${fr(d)} km · ${fr(p.note)}/5${p.disponible ? "" : "<br>Pas disponible en ce moment"}`)
        .addTo(LM.layer);
      LM.byId[p.id] = m;
      if (on) { pts.push([p.lat, p.lng]); L.polyline([[state.lat, state.lng], [p.lat, p.lng]], { color: blue, weight: 2, dashArray: "5 7", opacity: .8 }).addTo(LM.layer); }
    }
    L.circleMarker([state.lat, state.lng], { radius: 10, color: "#fff", weight: 3, fillColor: coral, fillOpacity: 1 }).bindPopup("Vous êtes ici").addTo(LM.layer);
    if (state.focus && LM.byId[state.focus]) { LM.map.setView(LM.byId[state.focus].getLatLng(), 14); LM.byId[state.focus].openPopup(); }
    else LM.map.fitBounds(L.latLngBounds(pts).pad(0.25), { maxZoom: 14 });
  }

  function renderMap(res) {
    if (LM.ready && LM.map) { renderLeaflet(res); return; }
    const chosen = new Set((res?.results || []).map((r) => r.id));
    const kmPx = X(B.lng0 + 5 / (111.32 * Math.cos(35.8 * Math.PI / 180))) - X(B.lng0);
    let s = `<rect width="560" height="420" fill="var(--bg2)"/>`;
    for (let g = 0; g < 560; g += 40) s += `<path d="M${g} 0V420" stroke="var(--line)"/>`;
    for (let g = 0; g < 420; g += 40) s += `<path d="M0 ${g}H560" stroke="var(--line)"/>`;
    s += QUARTIERS.map(([n, la, lo]) => `<text x="${X(lo)}" y="${Y(la) - 12}" text-anchor="middle" font-size="12" fill="var(--mute)">${esc(n)}</text>`).join("");
    s += (res?.results || []).map((r) => `<line x1="${X(state.lng)}" y1="${Y(state.lat)}" x2="${X(r.lng)}" y2="${Y(r.lat)}" stroke="var(--cobalt)" stroke-width="${r.id === state.focus ? 3 : 1.5}" stroke-dasharray="4 4" opacity=".8"/>`).join("");
    s += PROVIDERS.map((p) => `<circle cx="${X(p.lng)}" cy="${Y(p.lat)}" r="${p.id === state.focus ? 10 : chosen.has(p.id) ? 7 : 4}" fill="${chosen.has(p.id) ? "var(--cobalt)" : "#9eb0d4"}" stroke="var(--card)" stroke-width="2"><title>${esc(p.categorie)} · ${esc(p.quartier)}</title></circle>`).join("");
    s += `<g transform="translate(${X(state.lng)},${Y(state.lat)})"><circle r="16" fill="var(--coral)" opacity=".35" class="pulse"/><circle r="8" fill="var(--coral)" stroke="#fff" stroke-width="3"/></g>`;
    s += `<g transform="translate(24,404)"><path d="M0 0h${kmPx.toFixed(1)}" stroke="var(--mute)" stroke-width="3"/><text x="${(kmPx + 8).toFixed(1)}" y="4" font-size="12" fill="var(--mute)">5 km</text></g>`;
    $("map").innerHTML = s;
  }
  $("map").addEventListener("click", (e) => {
    const svg = $("map"), pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    state.lng = B.lng0 + ((p.x - 24) / 512) * (B.lng1 - B.lng0);
    state.lat = B.lat0 + ((396 - p.y) / 372) * (B.lat1 - B.lat0);
    $("quartier").value = "carte"; state.focus = null; run();
  });

  // ---- évaluation (mode expert)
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
  function runEval(set, label) {
    const rows = set.map(([t, la, lo, exp]) => {
      const r = ENGINE.match(t, la, lo);
      const got = r.none || !r.results.length ? "AUCUN" : r.results[0].id;
      return { t, exp, got, ok: got === exp };
    });
    const ok = rows.filter((r) => r.ok).length;
    $("acc").textContent = `${ok}/${rows.length}`;
    $("accnote").textContent = `bonnes réponses en n°1 sur ${label}`;
    $("evalrows").innerHTML = rows.map((r) => `<tr><td>${esc(r.t)}</td><td>${r.exp}</td><td>${r.got}</td><td class="${r.ok ? "ok" : "ko"}">${r.ok ? "Correct" : "Erreur"}</td></tr>`).join("");
  }
  $("setA").addEventListener("click", () => { runEval(SET_A, "les 10 exemples fournis"); $("setA").setAttribute("aria-pressed", "true"); $("setB").setAttribute("aria-pressed", "false"); });
  $("setB").addEventListener("click", () => { runEval(SET_B, "les 28 demandes difficiles"); $("setB").setAttribute("aria-pressed", "true"); $("setA").setAttribute("aria-pressed", "false"); });

  addEventListener("claude:export", (e) => {
    e.detail.setRows("#results", (state.last?.results || []).map((p, i) => ({ Rang: i + 1, Métier: p.categorie, Quartier: p.quartier, "Distance (km)": fr(p.dist), Note: p.note, Disponible: p.disponible ? "oui" : "non", Explication: ENGINE.explain(p) })));
  });

  // ---- barre du haut opaque après le haut de page, et parallaxe
  const nav = $("nav"), layers = [...document.querySelectorAll("[data-speed]")];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let ticking = false;
  function onScroll() {
    nav.classList.add("solid");
    if (!still) for (const el of layers) {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) continue;
      const mid = r.top + r.height / 2 - innerHeight / 2;
      el.style.transform = `translate3d(0, ${(-mid * +el.dataset.speed).toFixed(1)}px, 0)`;
    }
    ticking = false;
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener("resize", onScroll);

  // ---- démarrage : un exemple déjà lancé
  $("qlist").innerHTML = QUARTIERS.map(([n, la, lo]) => {
    const near = PROVIDERS.filter((p) => ENGINE.haversineKm(la, lo, p.lat, p.lng) <= 5).length;
    return `<button type="button" data-q="${esc(n)}"><span>${esc(n)}</span><small>${near} pros à moins de 5 km</small></button>`;
  }).join("");
  $("qlist").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    setQuartier(b.dataset.q); if (!$("q").value.trim()) $("q").value = "plombier"; run(true);
  });
  syncOutputs(); drawTiles(); showHint(); setQuartier("Sahloul"); onScroll();
  try { initLeaflet(); } catch { /* carte simple */ }
  $("q").value = "il y a de l'eau partout dans ma cuisine";
  run();
  runEval(SET_A, "les 10 exemples fournis");
}
