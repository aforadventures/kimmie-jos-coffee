// Moon phases and Money Magnet days, computed on the phone (no internet needed).
// New moons use Meeus, Astronomical Algorithms ch. 49 (accurate to a few minutes).
(function () {
  const RAD = Math.PI / 180;
  const sin = (d) => Math.sin(d * RAD);

  function newMoonMs(k) {
    const T = k / 1236.85, T2 = T * T, T3 = T2 * T, T4 = T3 * T;
    let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T2 - 0.00000015 * T3 + 0.00000000073 * T4;
    const E = 1 - 0.002516 * T - 0.0000074 * T2;
    const M = 2.5534 + 29.1053567 * k - 0.0000014 * T2 - 0.00000011 * T3;
    const Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4;
    const F = 160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4;
    const Om = 124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3;
    jde += -0.4072 * sin(Mp) + 0.17241 * E * sin(M) + 0.01608 * sin(2 * Mp) + 0.01039 * sin(2 * F)
      + 0.00739 * E * sin(Mp - M) - 0.00514 * E * sin(Mp + M) + 0.00208 * E * E * sin(2 * M)
      - 0.00111 * sin(Mp - 2 * F) - 0.00057 * sin(Mp + 2 * F) + 0.00056 * E * sin(2 * Mp + M)
      - 0.00042 * sin(3 * Mp) + 0.00042 * E * sin(M + 2 * F) + 0.00038 * E * sin(M - 2 * F)
      - 0.00024 * E * sin(2 * Mp - M) - 0.00017 * sin(Om) - 0.00007 * sin(Mp + 2 * M)
      + 0.00004 * sin(2 * Mp - 2 * F) + 0.00004 * sin(3 * M) + 0.00003 * sin(Mp + M - 2 * F)
      + 0.00003 * sin(2 * Mp + 2 * F) - 0.00003 * sin(Mp + M + 2 * F) + 0.00003 * sin(Mp - M + 2 * F)
      - 0.00002 * sin(Mp - M - 2 * F) - 0.00002 * sin(3 * Mp + M) + 0.00002 * sin(4 * Mp);
    return (jde - 2440587.5) * 86400000 - 69000; // TT -> UT (approx. ΔT)
  }

  function kNear(date) {
    const y = date.getUTCFullYear() + (date - Date.UTC(date.getUTCFullYear(), 0, 1)) / (365.25 * 86400000);
    return Math.floor((y - 2000) * 12.3685);
  }

  function newMoonsAround(date, before = 2, after = 3) {
    const k0 = kNear(date), out = [];
    for (let k = k0 - before; k <= k0 + after; k++) out.push(newMoonMs(k));
    return out;
  }

  function moonInfo(now = new Date()) {
    const t = now.getTime();
    const moons = newMoonsAround(now);
    let prev = moons[0], next = moons[moons.length - 1];
    for (let i = 0; i < moons.length - 1; i++) {
      if (moons[i] <= t && t < moons[i + 1]) { prev = moons[i]; next = moons[i + 1]; }
    }
    const frac = (t - prev) / (next - prev);
    const age = (t - prev) / 86400000;
    const span = (next - prev) / 86400000;
    const illum = (1 - Math.cos(2 * Math.PI * frac)) / 2;
    const q = span / 4;
    let name;
    if (age < 1 || age > span - 1) name = "New Moon";
    else if (age < q - 1) name = "Waxing Crescent";
    else if (age < q + 1) name = "First Quarter";
    else if (age < 2 * q - 1) name = "Waxing Gibbous";
    else if (age < 2 * q + 1) name = "Full Moon";
    else if (age < 3 * q - 1) name = "Waning Gibbous";
    else if (age < 3 * q + 1) name = "Last Quarter";
    else name = "Waning Crescent";
    const daysToFull = ((2 * q - age) + span) % span;
    const daysToNew = (next - t) / 86400000;
    return { frac, illum, name, age, daysToFull, daysToNew };
  }

  function dayKey(d) {
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), dd = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${dd}`;
  }

  // "First Thursday after the New Moon": the Thursday after the new moon's local date.
  function moneyMagnetDays(from = new Date(), count = 3) {
    const out = [];
    const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    for (const ms of newMoonsAround(from, 2, count + 2)) {
      const nm = new Date(ms);
      const d = new Date(nm.getFullYear(), nm.getMonth(), nm.getDate());
      let add = (4 - d.getDay() + 7) % 7; if (add === 0) add = 7;
      d.setDate(d.getDate() + add);
      if (d >= start) out.push(d);
    }
    return out.slice(0, count);
  }

  function isMoneyMagnetDay(now = new Date()) {
    const key = dayKey(now);
    return moneyMagnetDays(new Date(now.getTime() - 40 * 86400000), 4).some((d) => dayKey(d) === key);
  }

  // SVG of the moon as it looks tonight (northern hemisphere view).
  function moonSVG(frac, size = 120) {
    const r = size / 2 - 4, c = size / 2, top = c - r, bot = c + r;
    const rx = Math.abs(Math.cos(2 * Math.PI * frac)) * r;
    let lit = "";
    if (frac > 0.015 && frac < 0.985) {
      const waxing = frac < 0.5;
      const crescent = frac < 0.25 || frac > 0.75;
      const outer = waxing ? 1 : 0;
      const inner = waxing ? (crescent ? 0 : 1) : (crescent ? 1 : 0);
      lit = `<path d="M${c} ${top} A${r} ${r} 0 0 ${outer} ${c} ${bot} A${rx.toFixed(2)} ${r} 0 0 ${inner} ${c} ${top} Z" fill="url(#moonlit)"/>`;
    }
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
      <defs><radialGradient id="moonlit" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#FFF8E7"/><stop offset="1" stop-color="#E9DFC4"/></radialGradient></defs>
      <circle cx="${c}" cy="${c}" r="${r + 3}" fill="#F6E7B8" opacity="${(0.08 + 0.25 * Math.sin(Math.PI * frac)).toFixed(2)}"/>
      <circle cx="${c}" cy="${c}" r="${r}" fill="#26355C"/>
      ${lit}
      <circle cx="${c - r * 0.3}" cy="${c - r * 0.15}" r="${r * 0.12}" fill="#000" opacity="0.06"/>
      <circle cx="${c + r * 0.25}" cy="${c + r * 0.3}" r="${r * 0.16}" fill="#000" opacity="0.05"/>
    </svg>`;
  }

  window.KJCAstro = { moonInfo, moneyMagnetDays, isMoneyMagnetDay, moonSVG, dayKey, newMoonMs };
})();
