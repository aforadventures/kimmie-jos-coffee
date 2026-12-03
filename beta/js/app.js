// Kimmie Jo's Coffee — main app. Everything is saved on this phone only.
(function () {
  const A = window.KJCAstro, P = window.KJCPuzzle;
  const C = window.KJC_CREATURES, JOKES = window.KJC_JOKES, NOTES = window.KJC_NOTES || {};
  // The beta copy (…/beta/) keeps its own save, so testing never touches the real café.
  const BETA = /\/beta\//.test(location.pathname);
  const KEY = BETA ? "kjc-beta" : "kjc-v1";
  const EVOLVE_COST = 12;
  const TILE_COST = 6; // moonbeans to show an evolved regular's new form on their puzzle tile
  const $ = (sel, el = document) => el.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

  // ---------- state ----------
  const fresh = () => ({
    v: 2, tutorialDone: false, met: [], evolved: {}, caff: {}, cups: {}, poops: {}, nudged: {}, beans: 0, gems: 0, moonstones: 0,
    giftCups: 0, tileEvo: {}, daily: {}, puz: {}, shuffles: {}, spice: 2, contacts: [], contactLimit: 1, sound: true, puzzleSize: 4,
    test: { offset: 0, magnet: false },
    mug: null, mugsDone: 0, decor: { owned: [], using: null }, seen3b: false
  });
  let S;
  // Saves from before puzzle tiles cost anything keep the evolved tiles they already had.
  const keepEvolvedTiles = (raw) => { if (!raw.tileEvo) { S.tileEvo = {}; for (const id in S.evolved) if (S.evolved[id]) S.tileEvo[id] = true; } };
  try { const raw = JSON.parse(localStorage.getItem(KEY) || "{}"); S = Object.assign(fresh(), raw); keepEvolvedTiles(raw); } catch (e) { S = fresh(); }
  S.test = Object.assign({ offset: 0, magnet: false }, S.test);
  S.decor = Object.assign({ owned: [], using: null }, S.decor);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } };

  // The test panel can move the clock forward, so every date goes through now().
  const now = () => new Date(Date.now() + (S.test.offset || 0) * 86400000);
  const today = () => A.dayKey(now());
  const day = () => (S.daily[today()] = S.daily[today()] || {});
  const magnet = () => !!S.test.magnet || A.isMoneyMagnetDay(now());
  const testing = () => !!(S.test.offset || S.test.magnet);

  // ---------- little helpers ----------
  let audio;
  function sound(kind) {
    if (!S.sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const t = audio.currentTime;
      const notes = kind === "plop" ? [[620, 110, 0, 0.18]] : kind === "chime" ? [[784, 784, 0, .25], [988, 988, .12, .25], [1319, 1319, .24, .5]] : [[880, 880, 0, .12]];
      for (const [f1, f2, at, dur] of notes) {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = "sine"; o.frequency.setValueAtTime(f1, t + at); o.frequency.exponentialRampToValueAtTime(f2, t + at + dur);
        g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(0.25, t + at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + at + dur);
        o.connect(g).connect(audio.destination); o.start(t + at); o.stop(t + at + dur + .05);
      }
    } catch (e) { /* no sound, no problem */ }
  }
  let toastTimer;
  function toast(msg) {
    const el = $("#toast"); el.textContent = msg; el.hidden = false;
    el.style.animation = "none"; void el.offsetWidth; el.style.animation = "";
    clearTimeout(toastTimer); toastTimer = setTimeout(() => (el.hidden = true), 2400);
  }
  function sparkle(x, y, n = 10) {
    for (let i = 0; i < n; i++) {
      const s = document.createElement("div"); s.className = "burst"; s.textContent = i % 3 ? "✦" : "✧";
      const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 80;
      s.style.left = x + "px"; s.style.top = y + "px";
      s.style.setProperty("--dx", Math.cos(a) * d + "px"); s.style.setProperty("--dy", Math.sin(a) * d + "px");
      document.body.appendChild(s); setTimeout(() => s.remove(), 1000);
    }
  }
  // Recharge Day: a gentle shower of gold sevens and sparkles.
  function sevenShower() {
    for (let i = 0; i < 28; i++) {
      const s = document.createElement("div"); s.className = "rain"; s.textContent = i % 3 === 0 ? "7" : "✦";
      s.style.left = Math.random() * 100 + "vw"; s.style.animationDelay = Math.random() * 1.6 + "s";
      s.style.fontSize = 18 + Math.random() * 18 + "px";
      document.body.appendChild(s); setTimeout(() => s.remove(), 4200);
    }
  }
  function addBeans(n, why) {
    const total = magnet() ? n * 7 : n;
    S.beans += total; save();
    toast(`+${total} moonbean${total === 1 ? "" : "s"}${magnet() ? " (×7 Money Magnet!)" : ""}${why ? " · " + why : ""}`);
  }
  const JUP = `<svg class="jupiter" viewBox="0 0 24 24" aria-label="Jupiter"><path d="M5 6.5c1.5-2.5 6-2.8 6.4.4.3 2.6-2.4 5.3-5.9 8.6h12.5M15.5 3.5v17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const ICON = {
    bean: `<svg viewBox="0 0 64 64"><ellipse cx="32" cy="32" rx="18" ry="24" transform="rotate(-25 32 32)" fill="#8A5A3C"/><path d="M22 14c10 8 10 28 20 36" stroke="#F2C14E" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="44" cy="14" r="4" fill="#FFF6EA"/></svg>`,
    gem: `<svg viewBox="0 0 64 64"><path d="M14 24 24 12h16l10 12-18 28z" fill="#4E7DD8"/><path d="M14 24h36L32 52z" fill="#3561B8"/><path d="M24 12l-4 12h24l-4-12" fill="#8DB4F2"/><path d="M26 18h6" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`,
    moonstone: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="22" fill="#DDE3F2"/><path d="M38 14a20 20 0 1 0 12 30 16 16 0 1 1-12-30z" fill="#A9B7DA"/><circle cx="25" cy="24" r="4" fill="#fff" opacity=".9"/></svg>`
  };
  const longDate = (d) => d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  // ---------- jokes ----------
  function dayNumber(d = now()) { return Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(2026, 0, 1)) / 86400000); }
  function jokeOfDay() {
    const order = P.shuffle(JOKES.map((_, i) => i), P.mulberry32(20261202));
    const pool = order.filter((i) => JOKES[i][2] <= S.spice);
    const j = JOKES[pool[((dayNumber() % pool.length) + pool.length) % pool.length]];
    return { setup: j[0], punch: j[1] };
  }
  function shareText(text) {
    if (navigator.share) navigator.share({ text }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast("Copied!"));
  }
  const smsLink = (phone, text) => `sms:${encodeURIComponent(phone.replace(/[^\d+]/g, ""))}&body=${encodeURIComponent(text)}`;
  const contacts = () => S.contacts.filter((c) => c.name && c.phone);

  // ---------- Money Magnet ----------
  function daysBetween(a, b) { return Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000); }
  function nextMagnet() { return A.moneyMagnetDays(now(), 2).find((x) => A.dayKey(x) !== today()); }
  function magnetReminder() {
    if (magnet()) return "♃ 7 Today is Money Magnet Multiplier Recharge Day! ✨";
    const m = nextMagnet(), n = daysBetween(now(), m);
    return `♃ 7 Money Magnet Multiplier Recharge Day is ${longDate(m)}${n === 1 ? " (tomorrow!)" : ` (${n} days away)`} ✨`;
  }

  // ---------- creatures ----------
  const form = (id) => (S.evolved[id] && C[id].evolvesTo ? C[id].evolvesTo : id);
  const cupsShared = () => (S.cups[today()] = S.cups[today()] || {});
  const canEvolve = (id) => !!C[id].evolvesTo && !S.evolved[id] && (S.poops[id] || 0) >= 1;
  const readyToEvolve = () => S.met.filter(canEvolve);

  function rollTreasure(first) {
    if (first) return "bean";
    const r = Math.random();
    return r < 0.05 ? "moonstone" : r < 0.3 ? "gem" : "bean";
  }
  function grantTreasure(kind) {
    if (kind === "bean") addBeans(3, "treasure!");
    else if (kind === "gem") { S.gems++; save(); toast("A sapphire gem!"); }
    else { S.moonstones++; save(); toast("A rare moonstone!!"); }
  }
  const treasureName = { bean: "a glowing moonbean", gem: "a sapphire gem", moonstone: "a rare moonstone" };

  async function shareSticker(id) {
    const c = C[id];
    try {
      const blob = await (await fetch(c.img)).blob();
      const file = new File([blob], `${id}.webp`, { type: "image/webp" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: c.name }); return; }
    } catch (e) { if (e && e.name === "AbortError") return; }
    toast("This phone can't share stickers yet");
  }

  // ---------- modal ----------
  function openModal(html, onMount) {
    const m = $("#modal"); m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false;
    if (onMount) onMount(m.firstElementChild);
  }
  function closeModal() { $("#modal").hidden = true; $("#modal").innerHTML = ""; render(); }
  $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal" && S.tutorialDone) closeModal(); });

  const meterHTML = (k) => [0, 1, 2].map((i) => `<i class="${i < k ? "on" : ""}">☕</i>`).join("");

  function evolveBlock(baseId) {
    if (!canEvolve(baseId)) return "";
    const c = C[baseId], short = Math.max(0, EVOLVE_COST - S.beans);
    return `<div class="evo-ready"><p class="label">Something's stirring…</p>
      <p>${esc(c.name)} has been fully caffeinated and is ready to evolve. You choose when.</p>
      <button class="btn wide gold" id="evolve" ${short ? "disabled" : ""}>✨ Evolve for ${EVOLVE_COST} moonbeans</button>
      ${short ? `<p class="small">You have ${S.beans}. ${short} more to go.</p>` : ""}</div>`;
  }

  function creatureSheet(baseId) {
    const id = form(baseId), c = C[id], shared = !!cupsShared()[baseId], n = S.caff[baseId] || 0;
    const from = c.evolvedFrom ? `<p class="small">Evolved from ${esc(C[c.evolvedFrom].name)}</p>` : "";
    openModal(`
      <img class="creature-big" id="cimg" src="${c.img}" alt="${esc(c.name)}">
      <h3>${esc(c.name)}</h3>${from}
      <p>${esc(c.blurb)}</p>
      <p class="facts"><b>Likes:</b> ${esc(c.likes)}<br><b>Dislikes:</b> ${esc(c.dislikes)}</p>
      <div id="evo-slot">${evolveBlock(baseId)}</div>
      <p class="label" style="margin-top:14px">Caffeination</p>
      <div class="meter">${meterHTML(n)}</div>
      <div id="poop"></div>
      <div class="row">
        <button class="btn wide" id="cup" ${shared ? "disabled" : ""}>${shared ? "Had a cup today. See you tomorrow!" : "Share a cup ☕"}</button>
        <div id="gift-slot" style="width:100%"></div>
        <button class="btn ghost" id="stk">Send sticker</button>
        <button class="btn ghost" id="cls">Close</button>
      </div>`, (sh) => {
      $("#cls", sh).onclick = closeModal;
      $("#stk", sh).onclick = () => shareSticker(id);
      const wireEvolve = () => { const b = $("#evolve", sh); if (b) b.onclick = () => evolveScene(baseId); };
      const giftButton = () => {
        const slot = $("#gift-slot", sh);
        slot.innerHTML = cupsShared()[baseId] && S.giftCups > 0 && !$("#collect", sh)
          ? `<button class="btn wide gold" id="gift">🎁 Use a gift cup (you have ${S.giftCups})</button>` : "";
        const g = $("#gift", sh); if (g) g.onclick = (ev) => pour(ev, true);
      };
      const pour = (ev, gift) => {
        if (gift) { if (S.giftCups < 1) return; S.giftCups--; }
        else { if (cupsShared()[baseId]) return; cupsShared()[baseId] = true; }
        S.caff[baseId] = (S.caff[baseId] || 0) + 1; save();
        sound("tap"); sparkle(ev.clientX, ev.clientY, 6);
        const k = S.caff[baseId];
        $(".meter", sh).innerHTML = meterHTML(k);
        const btn = $("#cup", sh); btn.disabled = true; btn.textContent = "Had a cup today. See you tomorrow!";
        if (k >= 3) {
          $("#gift-slot", sh).innerHTML = "";
          poopSequence(sh, baseId, false, () => {
            if (canEvolve(baseId) && !S.nudged[baseId]) { S.nudged[baseId] = true; save(); }
            $("#evo-slot", sh).innerHTML = evolveBlock(baseId); wireEvolve(); giftButton();
          });
        } else giftButton();
      };
      $("#cup", sh).onclick = (ev) => pour(ev, false);
      wireEvolve(); giftButton();
    });
  }

  function poopSequence(sh, baseId, first, after) {
    const img = $("#cimg", sh);
    img.classList.remove("wiggle"); void img.offsetWidth; img.classList.add("wiggle");
    setTimeout(() => {
      sound("plop");
      const kind = rollTreasure(first);
      S.caff[baseId] = 0; S.poops[baseId] = (S.poops[baseId] || 0) + 1; save();
      $("#poop", sh).innerHTML = `<div class="plop">plop!</div><div class="treasure">${ICON[kind]}</div>
        <p>${esc(C[form(baseId)].name)} was fully caffeinated and pooped out ${treasureName[kind]}!</p>
        <button class="btn gold" id="collect">Collect it</button>`;
      $(".meter", sh).innerHTML = meterHTML(0);
      $("#collect", sh).onclick = (e) => { sparkle(e.clientX, e.clientY, 12); grantTreasure(kind); $("#poop", sh).innerHTML = ""; if (after) after(); };
    }, 950);
  }

  // The evolution moment: glow, swap, sparkle. Owlstellation's tutorial scene uses the same steps.
  function evolutionHTML(fromId) {
    return `<p class="label">Wait… something's happening!</p>
      <img class="creature-big glow" id="evo" src="${C[fromId].img}" alt=""><div id="after"></div>`;
  }
  function playEvolution(sh, toId, onShown) {
    setTimeout(() => {
      sound("chime");
      const img = $("#evo", sh); img.src = C[toId].img; img.alt = C[toId].name; img.classList.remove("glow"); img.classList.add("reveal");
      const r = img.getBoundingClientRect(); sparkle(r.left + r.width / 2, r.top + r.height / 2, 18);
      onShown($("#after", sh));
    }, 1800);
  }
  function evolveScene(baseId) {
    if (!canEvolve(baseId) || S.beans < EVOLVE_COST) return;
    const toId = C[baseId].evolvesTo;
    S.beans -= EVOLVE_COST; S.evolved[baseId] = true; save();
    openModal(evolutionHTML(baseId), (sh) => playEvolution(sh, toId, (after) => {
      after.innerHTML = `<h3>${esc(C[toId].name)}!</h3><p>${esc(C[baseId].name)} evolved. ${esc(C[toId].blurb)}</p>
        <p class="facts"><b>Likes:</b> ${esc(C[toId].likes)}<br><b>Dislikes:</b> ${esc(C[toId].dislikes)}</p>
        ${window.KJC_TILES.includes(baseId) ? `<p class="small">Their puzzle tile can evolve too, over in the Puzzle tab.</p>` : ""}
        <div class="row"><button class="btn wide gold" id="nx">Wonderful</button></div>`;
      $("#nx", after).onclick = closeModal;
    }));
  }

  // ---------- tutorial ----------
  function tutorial() {
    const steps = [
      () => openModal(`<p style="font-size:64px;margin:0">☕🌙</p><h3>Welcome to Kimmie Jo's Coffee</h3>
        <p>Every morning: peek at the moon, read your joke, solve a little picture puzzle, and see who drops by the Moonlit Café.</p>
        <div class="row"><button class="btn wide" id="nx">Next</button></div>`, (sh) => ($("#nx", sh).onclick = next)),
      () => { sound("chime"); openModal(`<p class="label">A visitor has arrived!</p><img class="creature-big reveal" src="${C.owlmericano.img}" alt="Owlmericano">
        <h3>Owlmericano</h3><p>${esc(C.owlmericano.blurb)}</p>
        <div class="row"><button class="btn wide" id="nx">Say hello</button></div>`, (sh) => ($("#nx", sh).onclick = next)); },
      () => openModal(`<img class="creature-big" id="cimg" src="${C.owlmericano.img}" alt="Owlmericano"><h3>Share a cup with him</h3>
        <p>Every regular loves a cup with you. Tap to pour, three times.</p>
        <div class="meter">${meterHTML(0)}</div><div id="poop"></div>
        <div class="row"><button class="btn wide" id="pour">Pour a cup ☕</button></div>`, (sh) => {
        let k = 0;
        $("#pour", sh).onclick = (e) => {
          k++; sound("tap"); sparkle(e.clientX, e.clientY, 5);
          $(".meter", sh).innerHTML = meterHTML(k);
          if (k >= 3) {
            $("#pour", sh).remove();
            poopSequence(sh, "owlmericano", true, () => setTimeout(next, 500));
          }
        };
      }),
      () => openModal(evolutionHTML("owlmericano"), (sh) => playEvolution(sh, "owlstellation", (after) => {
        after.innerHTML = `<h3>Owlstellation!</h3><p>Owlmericano evolved into an owl made of night sky.</p>
          <div class="row"><button class="btn wide gold" id="nx">Wonderful</button></div>`;
        $("#nx", after).onclick = next;
      })),
      () => openModal(`<h3>How the café works</h3>
        <p>🧩 Solve the daily picture puzzle and a new visitor drops by.</p>
        <p>☕ Share one cup with each regular every day. Three cups and they're fully caffeinated… and they poop a treasure.</p>
        <p>✨ A regular who's been fully caffeinated is ready to evolve. Evolving costs ${EVOLVE_COST} moonbeans, and you choose when.</p>
        <div class="row"><button class="btn wide" id="nx">Next</button></div>`, (sh) => ($("#nx", sh).onclick = next)),
      () => openModal(`<h3>A few more things</h3>
        <p>🎁 Send someone a care package each day to earn a gift cup: one extra cup for any regular.</p>
        <p>${JUP} On Money Magnet Days, every moonbean counts ×7.</p>
        <p>🫖 Steep a mystery mug for a few days, then scratch it to see who climbs out.</p>
        <p>💎 Gems buy decorations for your mugs. Moonstones? Tuck them away. They'll matter later.</p>
        <div class="row"><button class="btn wide" id="nx">Let's go!</button></div>`, (sh) => ($("#nx", sh).onclick = next))
    ];
    let i = 0;
    function next() {
      i++;
      if (i === 1) { if (!S.met.includes("owlmericano")) S.met.push("owlmericano"); save(); }
      if (i === 3) { S.evolved.owlmericano = true; S.tileEvo.owlmericano = true; save(); } // the tutorial's tile is a gift
      if (i >= steps.length) { S.tutorialDone = true; S.seen3b = true; save(); closeModal(); dailyOpen(); return; }
      steps[i]();
    }
    steps[0]();
  }

  // ---------- daily ritual ----------
  function dailyOpen() {
    if (!S.tutorialDone) return;
    const d = day();
    if (!d.opened) { d.opened = true; save(); setTimeout(() => addBeans(1, "good morning"), 600); }
    if (magnet() && !d.shower) { d.shower = true; save(); setTimeout(sevenShower, 300); }
  }
  function visitorArrives() {
    const d = day();
    if (d.visitor) return;
    d.visitor = true;
    const nextId = window.KJC_ARRIVALS.find((id) => !S.met.includes(id));
    save();
    if (!nextId) return;
    S.met.push(nextId); save(); sound("chime");
    const c = C[nextId];
    openModal(`<p class="label">A visitor has arrived!</p><img class="creature-big reveal" src="${c.img}" alt="${esc(c.name)}">
      <h3>${esc(c.name)}</h3><p>${esc(c.blurb)}</p><p class="facts"><b>Likes:</b> ${esc(c.likes)}<br><b>Dislikes:</b> ${esc(c.dislikes)}</p>
      <div class="row"><button class="btn wide" id="ok">Welcome to the café!</button></div>`, (sh) => ($("#ok", sh).onclick = closeModal));
  }

  // ---------- care packages ----------
  function carePackageText() {
    const d = day(), lines = ["☕🌙 A care package from Kimmie Jo's Coffee"];
    for (const n of [6, 4]) {
      if (!d["p" + n]) continue;
      const h = d["hints" + n] || 0;
      lines.push(`I solved today's ${n}×${n} picture puzzle${h ? ` (with ${h} hint${h === 1 ? "" : "s"})` : " with no hints!"}`);
      break;
    }
    if (d.jokeRead) { const j = jokeOfDay(); lines.push("", j.setup, j.punch); }
    lines.push("", "Thinking of you 💙");
    return lines.join("\n");
  }
  function careHTML() {
    const d = day(), list = contacts();
    if (!list.length) return `<section class="card care"><p class="label">🎁 Care package</p>
      <p>Add someone in Settings to send them a care package and earn a gift cup.</p>
      <div class="row"><button class="btn wide ghost" id="go-set">Open Settings</button></div></section>`;
    if (d.careDone) return `<section class="card care"><p class="label">🎁 Care package</p>
      <p>Sent to ${esc(d.careDone)} ✓ You earned a gift cup. Use it on any regular in the café.</p></section>`;
    const pending = d.carePending != null ? list[d.carePending] : null;
    return `<section class="card care"><p class="label">🎁 Care package</p>
      <p>Send a little love${d.p4 || d.p6 ? " and today's puzzle result" : ""}. It earns a gift cup: one extra cup for any regular.</p>
      <div class="row">${list.map((c, i) => `<a class="btn ${pending ? "ghost" : ""}" data-care="${i}" href="${smsLink(c.phone, carePackageText())}">Send to ${esc(c.name)}</a>`).join("")}</div>
      ${pending ? `<p style="margin-top:14px">Did it go? Type their name to confirm.</p>
        <div class="field"><input id="care-name" placeholder="Their name" autocomplete="off"><button class="btn" id="care-ok">Confirm</button></div>` : ""}
    </section>`;
  }
  function wireCare(el) {
    const gs = $("#go-set", el); if (gs) gs.onclick = () => setTab("settings");
    el.querySelectorAll("[data-care]").forEach((a) => a.addEventListener("click", () => { day().carePending = +a.dataset.care; save(); setTimeout(render, 400); }));
    const ok = $("#care-ok", el);
    if (ok) ok.onclick = (e) => {
      const c = contacts()[day().carePending], typed = $("#care-name", el).value.trim().toLowerCase();
      const name = (c ? c.name : "").trim().toLowerCase();
      if (!typed || !(typed === name || typed === name.split(/\s+/)[0])) { toast("That name doesn't match. Try again?"); return; }
      const d = day(); d.careDone = c.name; delete d.carePending; S.giftCups++; save();
      sound("chime"); sparkle(e.clientX, e.clientY, 14); toast("🎁 Gift cup earned!"); render();
    };
  }

  // ---------- mystery mugs (release 3b) ----------
  const STEEP_DAYS = 3, DECOR_COST = 2;
  const DECOR = [
    { id: "crescent", name: "Crescent Moon", emoji: "🌙" }, { id: "stardust", name: "Stardust", emoji: "✨" },
    { id: "crystal", name: "Crystal Ball", emoji: "🔮" }, { id: "herb", name: "Herb Garden", emoji: "🌿" },
    { id: "autumn", name: "Autumn Leaves", emoji: "🍂" }, { id: "mothwing", name: "Moth Wing", emoji: "🦋" }
  ];
  const decorOf = (id) => DECOR.find((d) => d.id === id);
  const keyToDate = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
  const mugDaysLeft = () => (S.mug ? Math.max(0, STEEP_DAYS - daysBetween(keyToDate(S.mug.start), now())) : 0);
  const mugReady = () => !!S.mug && mugDaysLeft() === 0;
  const nextMugRegular = () => (window.KJC_MUG_REGULARS || []).find((id) => !S.met.includes(id));
  function rollMugPrize() {
    const r = Math.random(), bonus = r < 0.6 ? { kind: "beans", n: 5 } : r < 0.85 ? { kind: "gem", n: 1 } : { kind: "gift", n: 1 };
    const who = nextMugRegular() || null;
    if (!who) bonus.n *= 2; // no one left to climb out: a luckier ticket instead
    return { who, bonus };
  }
  const bonusText = (b) => b.kind === "beans" ? `🌙 ${b.n} moonbeans` : b.kind === "gem" ? `💎 ${b.n} gem${b.n === 1 ? "" : "s"}` : `🎁 ${b.n} gift cup${b.n === 1 ? "" : "s"}`;
  function mugVisual(cls = "") {
    const d = S.decor.using ? decorOf(S.decor.using) : null;
    return `<div class="mug ${cls}"><span class="cup">☕</span>${d ? `<span class="deco">${d.emoji}</span>` : ""}${cls.includes("steep") ? `<span class="steam">〰️</span>` : ""}</div>`;
  }
  function mugCardHTML() {
    if (!S.mug) return `<section class="card mugcard"><div class="mug-row">${mugVisual()}
        <div><p class="label">🫖 Mystery mug</p><p>Steep a mug for ${STEEP_DAYS} days, then scratch it to see who climbs out. Free.</p></div></div>
        <div class="row"><button class="btn wide" id="mug-start">Start steeping</button></div></section>`;
    if (!mugReady()) { const n = mugDaysLeft();
      return `<section class="card mugcard"><div class="mug-row">${mugVisual("steep")}
        <div><p class="label">🫖 Mystery mug</p><p>Steeping… ready in ${n} day${n === 1 ? "" : "s"}. Something is stirring in there.</p></div></div></section>`; }
    return `<section class="card mugcard ready"><div class="mug-row">${mugVisual("steep wiggle-slow")}
        <div><p class="label">🫖 Mystery mug</p><p>It's ready! Something is climbing out…</p></div></div>
        <div class="row"><button class="btn wide gold" id="mug-scratch">Scratch to reveal ✦</button></div></section>`;
  }
  function shelfHTML() {
    return `<section class="card shelf"><p class="label">💎 Mug shelf</p>
      <p class="small">Decorate your mystery mug. ${DECOR_COST} gems each; you have ${S.gems}.</p>
      <div class="shelf-grid">${DECOR.map((d) => { const owned = S.decor.owned.includes(d.id), on = S.decor.using === d.id;
        return `<button class="deco-item ${owned ? "owned" : ""} ${on ? "on" : ""}" data-deco="${d.id}">
          <span class="e">${d.emoji}</span><span class="nm">${esc(d.name)}</span>
          <span class="st">${on ? "On your mug" : owned ? "Use it" : `💎 ${DECOR_COST}`}</span></button>`; }).join("")}</div></section>`;
  }
  function wireMugs(el) {
    const st = $("#mug-start", el);
    if (st) st.onclick = (e) => { S.mug = { start: today() }; save(); sound("tap"); sparkle(e.clientX, e.clientY, 8); toast(`Steeping! Check back in ${STEEP_DAYS} days.`); render(); };
    const sc = $("#mug-scratch", el); if (sc) sc.onclick = scratchTicket;
    el.querySelectorAll("[data-deco]").forEach((b) => (b.onclick = (e) => {
      const id = b.dataset.deco;
      if (S.decor.owned.includes(id)) { S.decor.using = S.decor.using === id ? null : id; save(); render(); return; }
      if (S.gems < DECOR_COST) { toast(`${DECOR_COST - S.gems} more gem${DECOR_COST - S.gems === 1 ? "" : "s"} to go`); return; }
      S.gems -= DECOR_COST; S.decor.owned.push(id); S.decor.using = id; save();
      sound("chime"); sparkle(e.clientX, e.clientY, 12); toast(`${decorOf(id).name} is on your mug!`); render();
    }));
  }
  function scratchTicket() {
    if (!mugReady()) return;
    if (!S.mug.prize) { S.mug.prize = rollMugPrize(); save(); } // decided once, so closing the app can't reroll it
    const { who, bonus } = S.mug.prize;
    const c = who ? C[who] : null;
    openModal(`<p class="label">Moonlit Café scratch-off</p>
      <div class="ticket"><div class="ticket-in">
        <div class="t-who">${c ? `<img src="${c.img}" alt=""><div class="t-name">${esc(c.name)}</div>` : `<div class="t-big">🍀</div><div class="t-name">A lucky mug!</div>`}</div>
        <div class="t-bonus">+ ${bonusText(bonus)}</div></div>
        <canvas id="scratch" aria-label="Scratch-off coating"></canvas></div>
      <p class="small" id="sc-hint">Scratch the silver with your finger.</p>
      <div class="row"><button class="btn ghost" id="sc-all">Scratch it all</button></div>
      <div id="sc-after"></div>`, (sh) => {
      const cv = $("#scratch", sh), box = cv.parentElement, dpr = window.devicePixelRatio || 1;
      const w = box.clientWidth, h = box.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + "px"; cv.style.height = h + "px";
      const g = cv.getContext("2d"); g.scale(dpr, dpr);
      const grad = g.createLinearGradient(0, 0, w, h); grad.addColorStop(0, "#d9dde8"); grad.addColorStop(0.5, "#aeb6c8"); grad.addColorStop(1, "#e6e9f1");
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(60,70,100,.55)"; g.font = "600 22px Crimson, Georgia, serif"; g.textAlign = "center";
      g.fillText("✦ scratch here ✦", w / 2, h / 2 + 8);
      g.globalCompositeOperation = "destination-out";
      let down = false, moves = 0, done = false;
      const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      const scratch = (x, y) => { g.beginPath(); g.arc(x, y, 22, 0, Math.PI * 2); g.fill(); };
      const cleared = () => { const d = g.getImageData(0, 0, cv.width, cv.height).data; let clear = 0, n = 0;
        for (let i = 3; i < d.length; i += 4 * 16) { n++; if (d[i] < 40) clear++; } return clear / n; };
      const finish = () => {
        if (done) return; done = true;
        cv.classList.add("gone"); sound("chime");
        const r = box.getBoundingClientRect(); sparkle(r.left + r.width / 2, r.top + r.height / 2, 18);
        $("#sc-hint", sh).remove(); $("#sc-all", sh).remove();
        $("#sc-after", sh).innerHTML = `${c ? `<h3>${esc(c.name)}!</h3><p>${esc(c.blurb)}</p>
            <p class="facts"><b>Likes:</b> ${esc(c.likes)}<br><b>Dislikes:</b> ${esc(c.dislikes)}</p>` : `<h3>Lucky mug!</h3><p>Everyone's already here, so the mug doubled your bonus.</p>`}
          <div class="row"><button class="btn wide gold" id="sc-claim">${c ? "Welcome to the café!" : "Collect it"}</button></div>`;
        $("#sc-claim", sh).onclick = () => {
          if (who && !S.met.includes(who)) S.met.push(who);
          if (bonus.kind === "beans") addBeans(bonus.n, "lucky scratch-off");
          else if (bonus.kind === "gem") { S.gems += bonus.n; toast(`+${bonus.n} gem${bonus.n === 1 ? "" : "s"}!`); }
          else { S.giftCups += bonus.n; toast(`+${bonus.n} gift cup${bonus.n === 1 ? "" : "s"}!`); }
          S.mug = null; S.mugsDone = (S.mugsDone || 0) + 1; save(); closeModal();
        };
      };
      cv.addEventListener("pointerdown", (e) => { down = true; cv.setPointerCapture(e.pointerId); scratch(...at(e)); });
      cv.addEventListener("pointermove", (e) => { if (!down || done) return; scratch(...at(e)); if (++moves % 12 === 0 && cleared() > 0.5) finish(); });
      cv.addEventListener("pointerup", () => { down = false; if (!done && cleared() > 0.5) finish(); });
      $("#sc-all", sh).onclick = finish;
    });
  }
  function introduce3b() {
    if (S.seen3b || !S.tutorialDone) return;
    S.seen3b = true; save();
    openModal(`<p class="label">New at the Moonlit Café</p><div style="font-size:64px">🫖✨</div><h3>Mystery mugs</h3>
      <p>Steep a mug for ${STEEP_DAYS} days, then scratch off the silver to see who climbs out, plus a little bonus.</p>
      <p>💎 Gems now buy decorations for your mug, on the new mug shelf.</p>
      <div class="row"><button class="btn wide" id="ok">Let's steep one</button></div>`, (sh) => ($("#ok", sh).onclick = closeModal));
  }

  // ---------- screens ----------
  let tab = "today";
  function setTab(t) { tab = t; document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("on", b.dataset.tab === t)); render(); window.scrollTo(0, 0); }
  document.querySelectorAll(".tab").forEach((b) => (b.onclick = () => setTab(b.dataset.tab)));

  function render() {
    const el = $("#screen");
    const banner = (BETA ? `<div class="testbar betabar">Beta · Gaius's test copy</div>` : "") + (testing() ? `<div class="testbar">Test mode${S.test.offset ? ` · +${S.test.offset} day${S.test.offset === 1 ? "" : "s"}` : ""}${S.test.magnet ? " · Recharge preview" : ""}</div>` : "");
    if (tab === "today") el.innerHTML = banner + todayHTML(), wireToday(el);
    else if (tab === "cafe") el.innerHTML = banner + cafeHTML(), wireCafe(el);
    else if (tab === "puzzle") renderPuzzle(el, banner);
    else el.innerHTML = banner + settingsHTML(), wireSettings(el);
  }

  function greeting() { const h = now().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; }

  function magnetHTML() {
    const list = contacts(), text = magnetReminder();
    const buttons = `<div class="row"><button class="btn" id="mm-share">Share a reminder</button>
      ${list.map((c) => `<a class="btn ghost" href="${smsLink(c.phone, text)}">Text ${esc(c.name)}</a>`).join("")}</div>`;
    if (magnet()) return `<section class="card magnet"><div class="jup">${JUP}</div><div class="big">Money Magnet Multiplier Recharge Day</div>
      <div class="seven">7</div><p class="small" style="color:#fff">Every moonbean counts ×7 today.</p>${buttons}</section>`;
    const m = nextMagnet(), n = daysBetween(now(), m);
    return `<section class="card mm-count"><div class="mm-top"><div class="jup">${JUP}<span class="seven">7</span></div>
      <div><p class="label">Money Magnet Day</p><div class="name">${n === 1 ? "Tomorrow!" : `in ${n} days`}</div>
      <div class="detail">${longDate(m)} · every moonbean ×7</div></div></div>${buttons}</section>`;
  }

  function todayHTML() {
    const m = A.moonInfo(now()), d = day(), j = jokeOfDay(), note = NOTES[today()];
    const moonDetail = m.name === "Full Moon" ? "Bright and full tonight." : m.name === "New Moon" ? "A dark, fresh-start sky." :
      m.daysToFull < 14 ? `${Math.round(m.illum * 100)}% lit · full moon in ${Math.round(m.daysToFull)} day${Math.round(m.daysToFull) === 1 ? "" : "s"}` :
      `${Math.round(m.illum * 100)}% lit · new moon in ${Math.round(m.daysToNew)} day${Math.round(m.daysToNew) === 1 ? "" : "s"}`;
    const puzzled = d.p4 || d.p6, ready = readyToEvolve();
    return `
      <h1 class="title">${greeting()}, Kimmie Jo</h1>
      <p class="sub">${longDate(now())}</p>
      ${magnet() ? magnetHTML() : ""}
      ${mugReady() ? `<section class="card evo-card"><p class="label">🫖 Your mystery mug is ready</p>
        <p>Something is climbing out. Scratch it to see who!</p>
        <div class="row"><button class="btn wide gold" id="go-mug">Go scratch</button></div></section>` : ""}
      ${ready.length ? `<section class="card evo-card"><p class="label">✨ Something's stirring in the café</p>
        <p>${ready.map((id) => esc(C[id].name)).join(" and ")} ${ready.length === 1 ? "is" : "are"} ready to evolve.</p>
        <div class="row"><button class="btn wide gold" id="go-evo">Go see</button></div></section>` : ""}
      <section class="card moon"><div>${A.moonSVG(m.frac, 104)}</div>
        <div><p class="label">Tonight's moon</p><div class="name">${m.name}</div><div class="detail">${moonDetail}</div></div></section>
      ${note ? `<section class="card note"><p class="label">A note for you</p><div class="setup" style="font-size:23px">${esc(note.text)}</div><div class="from">— ${esc(note.from)}</div></section>` : ""}
      <section class="card joke"><p class="label">Joke of the day</p>
        <div class="setup">${esc(j.setup)}</div>
        ${d.jokeRead ? `<div class="punch">${esc(j.punch)}</div>
          <div class="row"><button class="btn" id="share">Share it</button>
          ${contacts().map((c) => `<a class="btn ghost" href="${smsLink(c.phone, j.setup + "\n" + j.punch + "\n☕🌙")}">To ${esc(c.name)}</a>`).join("")}</div>`
        : `<div class="row"><button class="btn wide" id="reveal">Tap for the punchline</button></div>`}
      </section>
      <section class="card"><p class="label">Today's ritual</p>
        <ul class="checklist">
          <li class="done"><span class="dot">✓</span><span class="t">Peek at the moon</span></li>
          <li class="${d.jokeRead ? "done" : ""}"><span class="dot">${d.jokeRead ? "✓" : ""}</span><span class="t">Read your joke</span></li>
          <li class="${puzzled ? "done" : ""}"><span class="dot">${puzzled ? "✓" : ""}</span><span class="t">Solve the picture puzzle</span></li>
          <li class="${d.visitor ? "done" : ""}"><span class="dot">${d.visitor ? "✓" : ""}</span><span class="t">See who drops by the café</span></li>
          <li class="${d.careDone ? "done" : ""}"><span class="dot">${d.careDone ? "✓" : ""}</span><span class="t">Send a care package</span></li>
        </ul>
        ${puzzled ? `<div class="row"><button class="btn wide ghost" id="go-cafe">Visit the café</button></div>` : `<div class="row"><button class="btn wide ghost" id="go-puz">Today's puzzle</button></div>`}
      </section>
      ${careHTML()}
      ${magnet() ? "" : magnetHTML()}`;
  }
  function wireToday(el) {
    const j = jokeOfDay();
    const r = $("#reveal", el);
    if (r) r.onclick = (e) => { day().jokeRead = true; save(); sound("tap"); sparkle(e.clientX, e.clientY, 8); addBeans(1, "joke read"); render(); };
    const s = $("#share", el); if (s) s.onclick = () => shareText(`${j.setup}\n${j.punch}\n\n☕🌙 Kimmie Jo's Coffee`);
    const mm = $("#mm-share", el); if (mm) mm.onclick = () => shareText(magnetReminder());
    const gp = $("#go-puz", el); if (gp) gp.onclick = () => setTab("puzzle");
    const gc = $("#go-cafe", el); if (gc) gc.onclick = () => setTab("cafe");
    const gm = $("#go-mug", el); if (gm) gm.onclick = () => { setTab("cafe"); scratchTicket(); };
    const ge = $("#go-evo", el); if (ge) ge.onclick = () => { setTab("cafe"); creatureSheet(readyToEvolve()[0]); };
    wireCare(el);
  }

  function cafeHTML() {
    const met = S.met, unmet = window.KJC_ARRIVALS.filter((id) => !met.includes(id));
    const shared = cupsShared();
    return `
      <h1 class="title">The Moonlit Café</h1>
      <p class="sub">${met.length} regular${met.length === 1 ? "" : "s"} · share a cup with each one today</p>
      <section class="card jar">
        <div>${ICON.bean}<span class="n">${S.beans}</span><span class="k">moonbeans</span></div>
        <div>${ICON.gem}<span class="n">${S.gems}</span><span class="k">gems</span></div>
        <div>${ICON.moonstone}<span class="n">${S.moonstones}</span><span class="k">moonstones</span></div>
      </section>
      ${mugCardHTML()}
      ${S.giftCups ? `<p class="small" style="text-align:center">🎁 ${S.giftCups} gift cup${S.giftCups === 1 ? "" : "s"} to give. Tap a regular who's already had today's cup.</p>` : ""}
      <div class="grid-regs">
        ${met.map((id) => { const c = C[form(id)], n = S.caff[id] || 0; return `<button class="reg ${canEvolve(id) ? "ready" : ""}" data-id="${id}">
          <img src="${c.img}" alt="${esc(c.name)}"><div class="nm">${esc(c.name)}</div>
          <div class="cups">${[0, 1, 2].map((i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div>
          <div class="sip">${canEvolve(id) ? "✨ ready to evolve" : shared[id] ? "had a cup today ✓" : "wants a cup ☕"}</div></button>`; }).join("")}
      </div>
      ${shelfHTML()}
      ${unmet.length ? `<h2>Still out there…</h2><div class="grid-regs">${unmet.map((id) => `<div class="reg unmet"><img src="${C[id].img}" alt="A silhouette of a regular you haven't met"><div class="nm">???</div></div>`).join("")}</div>
        <p class="small" style="text-align:center">Solve a daily puzzle to welcome the next visitor.</p>` : `<p class="small" style="text-align:center">Every regular has found the café. More are on their way in future updates.</p>`}
      <p class="small" style="text-align:center">Moonbeans pay for evolutions (${EVOLVE_COST} each) and evolved puzzle tiles (${TILE_COST} each). Gems decorate your mug. Moonstones: keep them safe for later.</p>`;
  }
  function wireCafe(el) { el.querySelectorAll(".reg[data-id]").forEach((b) => (b.onclick = () => creatureSheet(b.dataset.id))); wireMugs(el); setTimeout(introduce3b, 300); }

  // ---------- puzzle ----------
  let sel = -1;
  const shuffleNo = (n) => S.shuffles[`${today()}-${n}`] || 0;
  function puzzleState(n) {
    const k = shuffleNo(n), key = `${today()}-${n}-${k}`;
    if (!S.puz[key]) {
      const pz = P.makePuzzle(n, k ? `${today()}#${k}` : today());
      S.puz = Object.fromEntries(Object.entries(S.puz).filter(([x]) => x.startsWith(today()))); // keep only today's
      S.puz[key] = { sol: pz.sol, givens: pz.givens, cells: pz.givens.slice(), hints: [], solved: false };
      S.shuffles = Object.fromEntries(Object.entries(S.shuffles).filter(([x]) => x.startsWith(today())));
      save();
    }
    return S.puz[key];
  }
  function shufflePuzzle(n) { S.shuffles[`${today()}-${n}`] = shuffleNo(n) + 1; sel = -1; save(); render(); }
  const tileForm = (id) => (S.tileEvo[id] ? form(id) : id);
  function tileImg(v) { const id = window.KJC_TILES[v - 1]; return id ? `<img src="${C[tileForm(id)].img}" alt="${esc(C[tileForm(id)].name)}">` : ""; }
  const tileUpgrades = (n) => window.KJC_TILES.slice(0, n).filter((id) => S.evolved[id] && C[id].evolvesTo && !S.tileEvo[id]);
  function tilesCardHTML(n) {
    const ups = tileUpgrades(n);
    if (!ups.length) return "";
    return `<section class="card tiles"><p class="label">✨ Evolve your tiles</p>
      <p class="small">An evolved regular can join the puzzle in their new form, for ${TILE_COST} moonbeans each. You have ${S.beans}.</p>
      <div class="tile-ups">${ups.map((id) => `<button class="tile-up" data-up="${id}" aria-label="Evolve ${esc(C[id].name)}'s tile">
        <img src="${C[id].img}" alt=""><span class="arrow">→</span><img src="${C[form(id)].img}" alt="">
        <span class="nm">${esc(C[form(id)].name)}</span></button>`).join("")}</div></section>`;
  }
  function wireTiles(el) {
    el.querySelectorAll("[data-up]").forEach((b) => (b.onclick = (e) => {
      const id = b.dataset.up;
      if (S.beans < TILE_COST) { toast(`${TILE_COST - S.beans} more moonbeans to go`); return; }
      S.beans -= TILE_COST; S.tileEvo[id] = true; save();
      sound("chime"); sparkle(e.clientX, e.clientY, 14); toast(`${C[form(id)].name} joined the puzzle!`); render();
    }));
  }
  function renderPuzzle(el, banner = "") {
    const n = S.puzzleSize, ps = puzzleState(n), bad = P.conflicts(ps.cells, n), [br, bc] = P.BOX[n];
    const earned = day()[n === 4 ? "p4" : "p6"];
    el.innerHTML = banner + `
      <h1 class="title">Picture puzzle</h1>
      <p class="sub">Each creature appears once in every row, column and box.</p>
      <div class="seg"><button data-n="4" class="${n === 4 ? "on" : ""}">Quick 4×4</button><button data-n="6" class="${n === 6 ? "on" : ""}">Cozy 6×6</button></div>
      <div class="board" style="grid-template-columns:repeat(${n},1fr)">
        ${ps.cells.map((v, i) => {
          const r = Math.floor(i / n), c = i % n;
          const bt = r % br === 0 && r ? "border-top:3px solid #C3C9D6;" : "border-top:1px solid #C3C9D6;";
          const bl = c % bc === 0 && c ? "border-left:3px solid #C3C9D6;" : "border-left:1px solid #C3C9D6;";
          const cls = ["cell", ps.givens[i] ? "given" : "", i === sel ? "sel" : "", bad.has(i) && !ps.givens[i] ? "bad" : "", ps.hints.includes(i) ? "hint" : ""].join(" ");
          return `<button class="${cls}" data-i="${i}" style="${r ? bt : ""}${c ? bl : ""}" aria-label="Row ${r + 1}, column ${c + 1}">${v ? tileImg(v) : ""}</button>`;
        }).join("")}
      </div>
      ${ps.solved ? `<div class="card" style="text-align:center"><h3 style="font-family:'Kimmie Script',serif;font-weight:normal;font-size:38px;margin:0">Solved!</h3>
          <p>Lovely work. ${n === 4 ? "Try the cozy 6×6 too, or" : ""} check in on the café.</p>
          <div class="row"><button class="btn wide" id="to-cafe">Visit the café</button><button class="btn ghost wide" id="another">🔀 Play another, just for fun</button></div></div>`
        : `<div class="palette" style="grid-template-columns:repeat(${n + 1},minmax(0,1fr))">
          ${[...Array(n)].map((_, k) => `<button data-v="${k + 1}" aria-label="Place ${esc(C[tileForm(window.KJC_TILES[k])].name)}">${tileImg(k + 1)}</button>`).join("")}
          <button class="erase" data-v="0" aria-label="Erase">Erase</button></div>
        <div class="row"><button class="btn ghost" id="hint">✦ Hint</button><button class="btn ghost" id="restart">Start over</button><button class="btn ghost" id="shuffle">🔀 New puzzle</button></div>
        <p class="status">${sel < 0 ? "Tap an empty square, then a creature." : ""}${earned ? " Today's reward is already yours, so this one's just for fun." : ""}</p>`}
      ${tilesCardHTML(n)}`;
    wireTiles(el);
    el.querySelectorAll(".seg button").forEach((b) => (b.onclick = () => { S.puzzleSize = +b.dataset.n; sel = -1; save(); render(); }));
    if (ps.solved) { $("#to-cafe", el).onclick = () => setTab("cafe"); $("#another", el).onclick = () => shufflePuzzle(n); return; }
    el.querySelectorAll(".cell").forEach((b) => (b.onclick = () => { const i = +b.dataset.i; if (ps.givens[i]) return; sel = i; render(); }));
    el.querySelectorAll(".palette button").forEach((b) => (b.onclick = () => {
      if (sel < 0 || ps.givens[sel]) { toast("Tap an empty square first"); return; }
      ps.cells[sel] = +b.dataset.v; ps.hints = ps.hints.filter((h) => h !== sel); save(); sound("tap"); checkSolved(ps, n); render();
    }));
    $("#hint", el).onclick = () => {
      let i = sel >= 0 && !ps.givens[sel] && ps.cells[sel] !== ps.sol[sel] ? sel : ps.cells.findIndex((v, k) => v !== ps.sol[k]);
      if (i < 0) return;
      ps.cells[i] = ps.sol[i]; ps.hints.push(i); sel = -1; save(); sound("tap"); checkSolved(ps, n); render();
    };
    $("#restart", el).onclick = () => { ps.cells = ps.givens.slice(); ps.hints = []; sel = -1; save(); render(); };
    $("#shuffle", el).onclick = () => shufflePuzzle(n);
  }
  function checkSolved(ps, n) {
    if (!ps.cells.every((v, i) => v === ps.sol[i])) return;
    ps.solved = true; sel = -1;
    const d = day(); const k = n === 4 ? "p4" : "p6";
    if (!d[k]) { d[k] = true; d["hints" + n] = ps.hints.length; save(); sound("chime"); sparkle(innerWidth / 2, innerHeight / 2, 18); addBeans(n === 4 ? 3 : 5, "puzzle solved"); }
    save();
    setTimeout(visitorArrives, 900);
  }

  // ---------- settings ----------
  function settingsHTML() {
    const lim = S.contactLimit || 1;
    return `
      <h1 class="title">Settings</h1>
      <section class="card"><p class="label">How spicy should jokes be?</p>
        <div class="opt">${[[1, "Mild"], [2, "Cheeky"], [3, "Spicy"]].map(([v, l]) => `<button data-sp="${v}" class="${S.spice === v ? "on" : ""}">${l}</button>`).join("")}</div>
        <p class="small">Each level includes the ones before it.</p></section>
      <section class="card"><p class="label">Your people</p>
        <p class="small">For jokes, reminders and care packages.</p>
        <div id="contacts">${S.contacts.map((c, i) => `<div class="field"><input value="${esc(c.name)}" data-k="name" data-i="${i}" placeholder="Name"><input value="${esc(c.phone)}" data-k="phone" data-i="${i}" placeholder="Phone" inputmode="tel"><button class="btn ghost" data-del="${i}" aria-label="Remove">✕</button></div>`).join("")}</div>
        ${S.contacts.length < lim ? `<button class="btn ghost wide" id="add-c">+ Add someone</button>` : ""}
        <p class="small">${lim === 1 ? "One person for now." : `Up to ${lim}.`} Numbers stay on this phone.</p></section>
      <section class="card"><p class="label">Sounds</p>
        <div class="opt"><button data-snd="1" class="${S.sound ? "on" : ""}">On</button><button data-snd="0" class="${S.sound ? "" : "on"}">Off</button></div></section>
      <section class="card"><p class="label">Keep your café safe</p>
        <p class="small">Your café lives only on this phone. Save a backup code somewhere safe (like a note), so it can be restored if the app is ever removed.</p>
        <div class="row"><button class="btn ghost" id="backup">Copy backup code</button><button class="btn ghost" id="restore">Restore</button></div></section>
      <p class="small" style="text-align:center" id="made">Made with love by Gaius ☕🌙</p>`;
  }
  let madeTaps = 0, madeTimer;
  function wireSettings(el) {
    el.querySelectorAll("[data-sp]").forEach((b) => (b.onclick = () => { S.spice = +b.dataset.sp; save(); render(); }));
    el.querySelectorAll("[data-snd]").forEach((b) => (b.onclick = () => { S.sound = b.dataset.snd === "1"; save(); render(); }));
    el.querySelectorAll("#contacts input").forEach((inp) => (inp.onchange = () => { S.contacts[+inp.dataset.i][inp.dataset.k] = inp.value.trim(); save(); }));
    el.querySelectorAll("[data-del]").forEach((b) => (b.onclick = () => { S.contacts.splice(+b.dataset.del, 1); save(); render(); }));
    const add = $("#add-c", el); if (add) add.onclick = () => { if (S.contacts.length >= (S.contactLimit || 1)) return; S.contacts.push({ name: "", phone: "" }); save(); render(); };
    $("#made", el).onclick = () => { madeTaps++; clearTimeout(madeTimer); madeTimer = setTimeout(() => (madeTaps = 0), 1500); if (madeTaps >= 5) { madeTaps = 0; testPanel(); } };
    $("#backup", el).onclick = async () => {
      const code = btoa(unescape(encodeURIComponent(JSON.stringify(S))));
      try { await navigator.clipboard.writeText(code); toast("Backup code copied"); }
      catch (e) { openModal(`<h3>Backup code</h3><textarea readonly>${code}</textarea><div class="row"><button class="btn wide" id="ok">Done</button></div>`, (sh) => ($("#ok", sh).onclick = closeModal)); }
    };
    $("#restore", el).onclick = () => restoreModal();
  }
  // Paste a backup code (from Settings → "Copy backup code" on any phone) to load that café here.
  function restoreModal(forTesting) {
    openModal(`<h3>${forTesting ? "Load a café" : "Restore"}</h3>
      <p class="small">${forTesting ? "Paste the backup code Mom texted you. It replaces the café in this copy only." : "Paste a backup code. This replaces the café on this phone."}</p>
      <textarea id="code"></textarea><div class="row"><button class="btn" id="go">${forTesting ? "Load it" : "Restore"}</button><button class="btn ghost" id="no">Cancel</button></div>`, (sh) => {
      $("#no", sh).onclick = closeModal;
      $("#go", sh).onclick = () => {
        let raw;
        try { raw = JSON.parse(decodeURIComponent(escape(atob($("#code", sh).value.replace(/\s+/g, ""))))); }
        catch (e) { toast("That code didn't work. Was all of it pasted?"); return; }
        S = Object.assign(fresh(), raw); keepEvolvedTiles(raw);
        S.decor = Object.assign({ owned: [], using: null }, S.decor);
        S.test = { offset: 0, magnet: false }; save(); // a loaded café always starts on the real date
        const days = Object.keys(S.daily || {}).sort(), last = days.length ? longDate(keyToDate(days[days.length - 1])) : "never";
        openModal(`<h3>Café loaded</h3><p>${[[S.met.length, "regular"], [S.beans, "moonbean"], [S.gems, "gem"], [S.moonstones, "moonstone"]].map(([n, w]) => `${n} ${w}${n === 1 ? "" : "s"}`).join(" · ")}</p>
          <p class="small">Days played: ${days.length}. Last played: ${last}.</p>
          <div class="row"><button class="btn wide" id="ok">Have a look</button></div>`, (s2) => ($("#ok", s2).onclick = () => { closeModal(); setTab("today"); }));
      };
    });
  }

  // ---------- test panel (tap "Made with love by Gaius" five times) ----------
  function testPanel() {
    const lim = S.contactLimit || 1;
    openModal(`<h3>Test panel</h3>
      <p class="small">For Gaius. Today is ${longDate(now())}${S.test.offset ? ` (real date + ${S.test.offset})` : ""}.</p>
      <div class="row"><button class="btn" id="t-skip">Skip ahead a day</button><button class="btn ghost" id="t-real" ${S.test.offset ? "" : "disabled"}>Back to real today</button></div>
      <div class="row"><button class="btn ${S.test.magnet ? "gold" : "ghost"}" id="t-mag">${JUP} Recharge Day preview: ${S.test.magnet ? "On" : "Off"}</button></div>
      <div class="row"><button class="btn ghost" id="t-beans">+20 moonbeans</button></div>
      <p class="label" style="margin-top:16px">Mom's café</p>
      <p class="small">On her phone: Settings → Copy backup code, then text it to you. Load it here to try new things on her exact café.</p>
      <div class="row"><button class="btn ghost" id="t-load">📥 Load a café from a code</button></div>
      <p class="label" style="margin-top:16px">People allowed in Settings</p>
      <div class="opt">${[1, 2, 3, 4, 5].map((v) => `<button data-lim="${v}" class="${lim === v ? "on" : ""}">${v}</button>`).join("")}</div>
      <p class="label" style="margin-top:16px">Start over</p>
      <p class="small">Erases the café and goes back to the welcome tutorial. Keeps people, joke spice and sound.</p>
      <div class="row"><button class="btn ghost" id="t-reset">Reset café</button></div>
      <div class="row"><button class="btn wide" id="t-close">Done</button></div>`, (sh) => {
      $("#t-close", sh).onclick = closeModal;
      $("#t-skip", sh).onclick = () => { S.test.offset = (S.test.offset || 0) + 1; save(); closeModal(); dailyOpen(); toast(`Now it's ${longDate(now())}`); testPanel(); };
      $("#t-real", sh).onclick = () => { S.test.offset = 0; save(); closeModal(); testPanel(); };
      $("#t-mag", sh).onclick = () => { S.test.magnet = !S.test.magnet; save(); closeModal(); if (S.test.magnet) { delete day().shower; dailyOpen(); } testPanel(); };
      $("#t-beans", sh).onclick = () => { S.beans += 20; save(); toast("+20 moonbeans (test)"); };
      $("#t-load", sh).onclick = () => restoreModal(true);
      sh.querySelectorAll("[data-lim]").forEach((b) => (b.onclick = () => { S.contactLimit = +b.dataset.lim; save(); closeModal(); testPanel(); }));
      const reset = $("#t-reset", sh); let armed = false;
      reset.onclick = () => {
        if (!armed) { armed = true; reset.textContent = "Tap again to erase the café"; reset.classList.remove("ghost"); return; }
        const keep = { contacts: S.contacts, contactLimit: S.contactLimit, spice: S.spice, sound: S.sound };
        S = Object.assign(fresh(), keep); save(); closeModal(); setTab("today"); tutorial();
      };
    });
  }

  // ---------- start ----------
  (function stars() {
    const box = $("#stars");
    for (let i = 0; i < 40; i++) { const s = document.createElement("i"); s.style.left = Math.random() * 100 + "%"; s.style.top = Math.random() * 100 + "%"; s.style.animationDelay = Math.random() * 4 + "s"; box.appendChild(s); }
  })();
  setTab("today");
  if (!S.tutorialDone) tutorial(); else dailyOpen();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { dailyOpen(); render(); } });
  if ("serviceWorker" in navigator && !BETA) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
