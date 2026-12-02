// Kimmie Jo's Coffee — main app. Everything is saved on this phone only.
(function () {
  const A = window.KJCAstro, P = window.KJCPuzzle;
  const C = window.KJC_CREATURES, JOKES = window.KJC_JOKES, NOTES = window.KJC_NOTES || {};
  const KEY = "kjc-v1";
  const $ = (sel, el = document) => el.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

  // ---------- state ----------
  const fresh = () => ({
    v: 1, tutorialDone: false, met: [], evolved: {}, caff: {}, cups: {}, beans: 0, gems: 0, moonstones: 0,
    daily: {}, puz: {}, spice: 2, contacts: [], sound: true, puzzleSize: 4
  });
  let S;
  try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { S = fresh(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } };

  const now = () => new Date();
  const today = () => A.dayKey(now());
  const day = () => (S.daily[today()] = S.daily[today()] || {});
  const magnet = () => A.isMoneyMagnetDay(now());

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

  // ---------- creatures ----------
  const form = (id) => (S.evolved[id] && C[id].evolvesTo ? C[id].evolvesTo : id);
  const cupsShared = () => (S.cups[today()] = S.cups[today()] || {});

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

  function creatureSheet(baseId) {
    const id = form(baseId), c = C[id], shared = !!cupsShared()[baseId], n = S.caff[baseId] || 0;
    const from = c.evolvedFrom ? `<p class="small">Evolved from ${esc(C[c.evolvedFrom].name)}</p>` : "";
    openModal(`
      <img class="creature-big" id="cimg" src="${c.img}" alt="${esc(c.name)}">
      <h3>${esc(c.name)}</h3>${from}
      <p>${esc(c.blurb)}</p>
      <p class="facts"><b>Likes:</b> ${esc(c.likes)}<br><b>Dislikes:</b> ${esc(c.dislikes)}</p>
      <p class="label" style="margin-top:14px">Caffeination</p>
      <div class="meter">${[0, 1, 2].map((i) => `<i class="${i < n ? "on" : ""}">☕</i>`).join("")}</div>
      <div id="poop"></div>
      <div class="row">
        <button class="btn wide" id="cup" ${shared ? "disabled" : ""}>${shared ? "Had a cup today. See you tomorrow!" : "Share a cup ☕"}</button>
        <button class="btn ghost" id="stk">Send sticker</button>
        <button class="btn ghost" id="cls">Close</button>
      </div>`, (sh) => {
      $("#cls", sh).onclick = closeModal;
      $("#stk", sh).onclick = () => shareSticker(id);
      $("#cup", sh).onclick = (ev) => {
        if (cupsShared()[baseId]) return;
        cupsShared()[baseId] = true; S.caff[baseId] = (S.caff[baseId] || 0) + 1; save();
        sound("tap"); sparkle(ev.clientX, ev.clientY, 6);
        const k = S.caff[baseId];
        $(".meter", sh).innerHTML = [0, 1, 2].map((i) => `<i class="${i < k ? "on" : ""}">☕</i>`).join("");
        const btn = $("#cup", sh); btn.disabled = true; btn.textContent = "Had a cup today. See you tomorrow!";
        if (k >= 3) poopSequence(sh, baseId, false);
      };
    });
  }

  function poopSequence(sh, baseId, first, after) {
    const img = $("#cimg", sh);
    img.classList.remove("wiggle"); void img.offsetWidth; img.classList.add("wiggle");
    setTimeout(() => {
      sound("plop");
      const kind = rollTreasure(first);
      S.caff[baseId] = 0; save();
      $("#poop", sh).innerHTML = `<div class="plop">plop!</div><div class="treasure">${ICON[kind]}</div>
        <p>${esc(C[form(baseId)].name)} was fully caffeinated and pooped out ${treasureName[kind]}!</p>
        <button class="btn gold" id="collect">Collect it</button>`;
      $(".meter", sh).innerHTML = [0, 1, 2].map(() => `<i>☕</i>`).join("");
      $("#collect", sh).onclick = (e) => { sparkle(e.clientX, e.clientY, 12); grantTreasure(kind); $("#poop", sh).innerHTML = ""; if (after) after(); };
    }, 950);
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
        <div class="meter">${[0, 1, 2].map(() => `<i>☕</i>`).join("")}</div><div id="poop"></div>
        <div class="row"><button class="btn wide" id="pour">Pour a cup ☕</button></div>`, (sh) => {
        let k = 0;
        $("#pour", sh).onclick = (e) => {
          k++; sound("tap"); sparkle(e.clientX, e.clientY, 5);
          $(".meter", sh).innerHTML = [0, 1, 2].map((i) => `<i class="${i < k ? "on" : ""}">☕</i>`).join("");
          if (k >= 3) {
            $("#pour", sh).remove();
            poopSequence(sh, "owlmericano", true, () => setTimeout(next, 500));
          }
        };
      }),
      () => openModal(`<p class="label">Wait… something's happening!</p>
        <img class="creature-big glow" id="evo" src="${C.owlmericano.img}" alt="">
        <div id="after"></div>`, (sh) => {
        setTimeout(() => {
          sound("chime");
          const img = $("#evo", sh); img.src = C.owlstellation.img; img.alt = "Owlstellation"; img.classList.remove("glow"); img.classList.add("reveal");
          const r = img.getBoundingClientRect(); sparkle(r.left + r.width / 2, r.top + r.height / 2, 18);
          $("#after", sh).innerHTML = `<h3>Owlstellation!</h3><p>Owlmericano evolved into an owl made of night sky.</p>
            <div class="row"><button class="btn wide gold" id="nx">Wonderful</button></div>`;
          $("#nx", sh).onclick = next;
        }, 1800);
      }),
      () => openModal(`<h3>How the café works</h3>
        <p>☕ Share one cup with each regular every day. A fully caffeinated regular poops a treasure.</p>
        <p>🧩 Solve the daily picture puzzle and a new visitor drops by.</p>
        <p>${JUP} On Money Magnet Days, every moonbean counts ×7.</p>
        <div class="row"><button class="btn wide" id="nx">Let's go!</button></div>`, (sh) => ($("#nx", sh).onclick = next))
    ];
    let i = 0;
    function next() {
      i++;
      if (i === 1) { if (!S.met.includes("owlmericano")) S.met.push("owlmericano"); save(); }
      if (i === 3) { S.evolved.owlmericano = true; save(); }
      if (i >= steps.length) { S.tutorialDone = true; save(); closeModal(); dailyOpen(); return; }
      steps[i]();
    }
    steps[0]();
  }

  // ---------- daily ritual ----------
  function dailyOpen() {
    if (!S.tutorialDone) return;
    const d = day();
    if (!d.opened) { d.opened = true; save(); setTimeout(() => addBeans(1, "good morning"), 600); }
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

  // ---------- screens ----------
  let tab = "today";
  function setTab(t) { tab = t; document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("on", b.dataset.tab === t)); render(); window.scrollTo(0, 0); }
  document.querySelectorAll(".tab").forEach((b) => (b.onclick = () => setTab(b.dataset.tab)));

  function render() {
    const el = $("#screen");
    if (tab === "today") el.innerHTML = todayHTML(), wireToday(el);
    else if (tab === "cafe") el.innerHTML = cafeHTML(), wireCafe(el);
    else if (tab === "puzzle") renderPuzzle(el);
    else el.innerHTML = settingsHTML(), wireSettings(el);
  }

  function greeting() { const h = now().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; }

  function todayHTML() {
    const m = A.moonInfo(now()), d = day(), j = jokeOfDay(), note = NOTES[today()];
    const dateStr = now().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
    const nextMag = A.moneyMagnetDays(now(), 2).find((x) => A.dayKey(x) !== today());
    const moonDetail = m.name === "Full Moon" ? "Bright and full tonight." : m.name === "New Moon" ? "A dark, fresh-start sky." :
      m.daysToFull < 14 ? `${Math.round(m.illum * 100)}% lit · full moon in ${Math.round(m.daysToFull)} day${Math.round(m.daysToFull) === 1 ? "" : "s"}` :
      `${Math.round(m.illum * 100)}% lit · new moon in ${Math.round(m.daysToNew)} day${Math.round(m.daysToNew) === 1 ? "" : "s"}`;
    const puzzled = d.p4 || d.p6;
    return `
      <h1 class="title">${greeting()}, Kimmie Jo</h1>
      <p class="sub">${dateStr}</p>
      ${magnet() ? `<section class="card magnet"><div class="jup">${JUP}</div><div class="big">Money Magnet Multiplier Recharge Day</div>
        <div class="seven">7</div><p class="small" style="color:#fff">Every moonbean counts ×7 today.</p></section>` : ""}
      <section class="card moon"><div>${A.moonSVG(m.frac, 104)}</div>
        <div><p class="label">Tonight's moon</p><div class="name">${m.name}</div><div class="detail">${moonDetail}</div></div></section>
      ${note ? `<section class="card note"><p class="label">A note for you</p><div class="setup" style="font-size:23px">${esc(note.text)}</div><div class="from">— ${esc(note.from)}</div></section>` : ""}
      <section class="card joke"><p class="label">Joke of the day</p>
        <div class="setup">${esc(j.setup)}</div>
        ${d.jokeRead ? `<div class="punch">${esc(j.punch)}</div>
          <div class="row"><button class="btn" id="share">Share it</button>
          ${S.contacts.map((c, i) => `<a class="btn ghost" href="${smsLink(c.phone, j.setup + "\n" + j.punch + "\n☕🌙")}" data-i="${i}">To ${esc(c.name)}</a>`).join("")}</div>`
        : `<div class="row"><button class="btn wide" id="reveal">Tap for the punchline</button></div>`}
      </section>
      <section class="card"><p class="label">Today's ritual</p>
        <ul class="checklist">
          <li class="done"><span class="dot">✓</span><span class="t">Peek at the moon</span></li>
          <li class="${d.jokeRead ? "done" : ""}"><span class="dot">${d.jokeRead ? "✓" : ""}</span><span class="t">Read your joke</span></li>
          <li class="${puzzled ? "done" : ""}"><span class="dot">${puzzled ? "✓" : ""}</span><span class="t">Solve the picture puzzle</span></li>
          <li class="${d.visitor ? "done" : ""}"><span class="dot">${d.visitor ? "✓" : ""}</span><span class="t">See who drops by the café</span></li>
        </ul>
        ${puzzled ? `<div class="row"><button class="btn wide ghost" id="go-cafe">Visit the café</button></div>` : `<div class="row"><button class="btn wide ghost" id="go-puz">Today's puzzle</button></div>`}
      </section>
      ${nextMag ? `<p class="small" style="text-align:center">${JUP} Next Money Magnet Day: ${nextMag.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>` : ""}`;
  }
  function wireToday(el) {
    const j = jokeOfDay();
    const r = $("#reveal", el);
    if (r) r.onclick = (e) => { day().jokeRead = true; save(); sound("tap"); sparkle(e.clientX, e.clientY, 8); addBeans(1, "joke read"); render(); };
    const s = $("#share", el); if (s) s.onclick = () => shareText(`${j.setup}\n${j.punch}\n\n☕🌙 Kimmie Jo's Coffee`);
    const gp = $("#go-puz", el); if (gp) gp.onclick = () => setTab("puzzle");
    const gc = $("#go-cafe", el); if (gc) gc.onclick = () => setTab("cafe");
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
      <div class="grid-regs">
        ${met.map((id) => { const c = C[form(id)], n = S.caff[id] || 0; return `<button class="reg" data-id="${id}">
          <img src="${c.img}" alt="${esc(c.name)}"><div class="nm">${esc(c.name)}</div>
          <div class="cups">${[0, 1, 2].map((i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div>
          <div class="sip">${shared[id] ? "had a cup today ✓" : "wants a cup ☕"}</div></button>`; }).join("")}
      </div>
      ${unmet.length ? `<h2>Still out there…</h2><div class="grid-regs">${unmet.map((id) => `<div class="reg unmet"><img src="${C[id].img}" alt="A silhouette of a regular you haven't met"><div class="nm">???</div></div>`).join("")}</div>
        <p class="small" style="text-align:center">Solve a daily puzzle to welcome the next visitor.</p>` : `<p class="small" style="text-align:center">Every regular has found the café. More are on their way in future updates.</p>`}
      <p class="small" style="text-align:center">Moonbeans are saving up for something special.</p>`;
  }
  function wireCafe(el) { el.querySelectorAll(".reg[data-id]").forEach((b) => (b.onclick = () => creatureSheet(b.dataset.id))); }

  // ---------- puzzle ----------
  let sel = -1;
  function puzzleState(n) {
    const key = `${today()}-${n}`;
    if (!S.puz[key]) {
      const pz = P.makePuzzle(n, today());
      S.puz = Object.fromEntries(Object.entries(S.puz).filter(([k]) => k.startsWith(today()))); // keep only today's
      S.puz[key] = { sol: pz.sol, givens: pz.givens, cells: pz.givens.slice(), hints: [], solved: false };
      save();
    }
    return S.puz[key];
  }
  function tileImg(v) { const id = window.KJC_TILES[v - 1]; return id ? `<img src="${C[form(id)].img}" alt="${esc(C[form(id)].name)}">` : ""; }
  function renderPuzzle(el) {
    const n = S.puzzleSize, ps = puzzleState(n), bad = P.conflicts(ps.cells, n), [br, bc] = P.BOX[n];
    el.innerHTML = `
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
          <div class="row"><button class="btn wide" id="to-cafe">Visit the café</button></div></div>`
        : `<div class="palette" style="grid-template-columns:repeat(${n + 1},minmax(0,1fr))">
          ${[...Array(n)].map((_, k) => `<button data-v="${k + 1}" aria-label="Place ${esc(C[form(window.KJC_TILES[k])].name)}">${tileImg(k + 1)}</button>`).join("")}
          <button class="erase" data-v="0" aria-label="Erase">Erase</button></div>
        <div class="row"><button class="btn ghost" id="hint">✦ Hint</button><button class="btn ghost" id="restart">Start over</button></div>
        <p class="status">${sel < 0 ? "Tap an empty square, then a creature." : ""}</p>`}`;
    el.querySelectorAll(".seg button").forEach((b) => (b.onclick = () => { S.puzzleSize = +b.dataset.n; sel = -1; save(); render(); }));
    if (ps.solved) { $("#to-cafe", el).onclick = () => setTab("cafe"); return; }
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
  }
  function checkSolved(ps, n) {
    if (!ps.cells.every((v, i) => v === ps.sol[i])) return;
    ps.solved = true; sel = -1;
    const d = day(); const k = n === 4 ? "p4" : "p6";
    if (!d[k]) { d[k] = true; save(); sound("chime"); sparkle(innerWidth / 2, innerHeight / 2, 18); addBeans(n === 4 ? 3 : 5, "puzzle solved"); }
    save();
    setTimeout(visitorArrives, 900);
  }

  // ---------- settings ----------
  function settingsHTML() {
    const base = location.href.replace(/[#?].*$/, "").replace(/index\.html$/, "");
    const cal = base.replace(/^https?:/, "webcal:") + "money-magnet.ics";
    return `
      <h1 class="title">Settings</h1>
      <section class="card"><p class="label">How spicy should jokes be?</p>
        <div class="opt">${[[1, "Mild"], [2, "Cheeky"], [3, "Spicy"]].map(([v, l]) => `<button data-sp="${v}" class="${S.spice === v ? "on" : ""}">${l}</button>`).join("")}</div>
        <p class="small">Each level includes the ones before it.</p></section>
      <section class="card"><p class="label">Text a joke to…</p>
        <div id="contacts">${S.contacts.map((c, i) => `<div class="field"><input value="${esc(c.name)}" data-k="name" data-i="${i}" placeholder="Name"><input value="${esc(c.phone)}" data-k="phone" data-i="${i}" placeholder="Phone" inputmode="tel"><button class="btn ghost" data-del="${i}" aria-label="Remove">✕</button></div>`).join("")}</div>
        ${S.contacts.length < 5 ? `<button class="btn ghost wide" id="add-c">+ Add someone</button>` : ""}
        <p class="small">Up to five. Numbers stay on this phone.</p></section>
      <section class="card"><p class="label">Money Magnet reminders</p>
        <p>Add every Money Magnet Day to your iPhone calendar, with a morning alert.</p>
        <a class="btn wide" href="${cal}">${JUP} Add to Calendar</a></section>
      <section class="card"><p class="label">Sounds</p>
        <div class="opt"><button data-snd="1" class="${S.sound ? "on" : ""}">On</button><button data-snd="0" class="${S.sound ? "" : "on"}">Off</button></div></section>
      <section class="card"><p class="label">Keep your café safe</p>
        <p class="small">Your café lives only on this phone. Save a backup code somewhere safe (like a note), so it can be restored if the app is ever removed.</p>
        <div class="row"><button class="btn ghost" id="backup">Copy backup code</button><button class="btn ghost" id="restore">Restore</button></div></section>
      <p class="small" style="text-align:center">Made with love by Gaius ☕🌙</p>`;
  }
  function wireSettings(el) {
    el.querySelectorAll("[data-sp]").forEach((b) => (b.onclick = () => { S.spice = +b.dataset.sp; save(); render(); }));
    el.querySelectorAll("[data-snd]").forEach((b) => (b.onclick = () => { S.sound = b.dataset.snd === "1"; save(); render(); }));
    el.querySelectorAll("#contacts input").forEach((inp) => (inp.onchange = () => { S.contacts[+inp.dataset.i][inp.dataset.k] = inp.value.trim(); save(); }));
    el.querySelectorAll("[data-del]").forEach((b) => (b.onclick = () => { S.contacts.splice(+b.dataset.del, 1); save(); render(); }));
    const add = $("#add-c", el); if (add) add.onclick = () => { S.contacts.push({ name: "", phone: "" }); save(); render(); };
    $("#backup", el).onclick = async () => {
      const code = btoa(unescape(encodeURIComponent(JSON.stringify(S))));
      try { await navigator.clipboard.writeText(code); toast("Backup code copied"); }
      catch (e) { openModal(`<h3>Backup code</h3><textarea readonly>${code}</textarea><div class="row"><button class="btn wide" id="ok">Done</button></div>`, (sh) => ($("#ok", sh).onclick = closeModal)); }
    };
    $("#restore", el).onclick = () => openModal(`<h3>Restore</h3><p class="small">Paste a backup code. This replaces the café on this phone.</p>
      <textarea id="code"></textarea><div class="row"><button class="btn" id="go">Restore</button><button class="btn ghost" id="no">Cancel</button></div>`, (sh) => {
      $("#no", sh).onclick = closeModal;
      $("#go", sh).onclick = () => {
        try { S = Object.assign(fresh(), JSON.parse(decodeURIComponent(escape(atob($("#code", sh).value.trim()))))); save(); toast("Café restored"); closeModal(); }
        catch (e) { toast("That code didn't work"); }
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
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
