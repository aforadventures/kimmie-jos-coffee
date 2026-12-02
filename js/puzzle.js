// Picture puzzle (sudoku with creatures). Every daily puzzle has exactly one solution.
(function () {
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function shuffle(arr, rng) {
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr;
  }
  const BOX = { 4: [2, 2], 6: [2, 3] }; // [box rows, box cols]

  function canPlace(g, n, idx, v) {
    const [br, bc] = BOX[n], r = Math.floor(idx / n), c = idx % n;
    for (let i = 0; i < n; i++) {
      if (g[r * n + i] === v || g[i * n + c] === v) return false;
    }
    const r0 = r - (r % br), c0 = c - (c % bc);
    for (let i = 0; i < br; i++) for (let j = 0; j < bc; j++) if (g[(r0 + i) * n + c0 + j] === v) return false;
    return true;
  }

  function fill(g, n, rng) {
    const idx = g.indexOf(0);
    if (idx < 0) return true;
    for (const v of shuffle([...Array(n)].map((_, i) => i + 1), rng)) {
      if (canPlace(g, n, idx, v)) { g[idx] = v; if (fill(g, n, rng)) return true; g[idx] = 0; }
    }
    return false;
  }

  function countSolutions(g, n, limit = 2) {
    const idx = g.indexOf(0);
    if (idx < 0) return 1;
    let count = 0;
    for (let v = 1; v <= n; v++) {
      if (canPlace(g, n, idx, v)) {
        g[idx] = v; count += countSolutions(g, n, limit); g[idx] = 0;
        if (count >= limit) return count;
      }
    }
    return count;
  }

  // Gentle difficulty: plenty of starting tiles.
  const GIVENS = { 4: 7, 6: 16 };

  function makePuzzle(n, seedText) {
    const rng = mulberry32(hashStr(seedText + "|" + n));
    const sol = new Array(n * n).fill(0);
    fill(sol, n, rng);
    const grid = sol.slice();
    let givens = n * n;
    for (const idx of shuffle([...Array(n * n).keys()], rng)) {
      if (givens <= GIVENS[n]) break;
      const keep = grid[idx]; grid[idx] = 0;
      if (countSolutions(grid.slice(), n) !== 1) grid[idx] = keep; else givens--;
    }
    return { n, box: BOX[n], sol, givens: grid };
  }

  function conflicts(cells, n) {
    const bad = new Set(), [br, bc] = BOX[n];
    const groups = [];
    for (let r = 0; r < n; r++) groups.push([...Array(n)].map((_, c) => r * n + c));
    for (let c = 0; c < n; c++) groups.push([...Array(n)].map((_, r) => r * n + c));
    for (let r0 = 0; r0 < n; r0 += br) for (let c0 = 0; c0 < n; c0 += bc) {
      const g = []; for (let i = 0; i < br; i++) for (let j = 0; j < bc; j++) g.push((r0 + i) * n + c0 + j); groups.push(g);
    }
    for (const g of groups) {
      const seen = {};
      for (const i of g) { const v = cells[i]; if (!v) continue; (seen[v] = seen[v] || []).push(i); }
      for (const k in seen) if (seen[k].length > 1) seen[k].forEach((i) => bad.add(i));
    }
    return bad;
  }

  window.KJCPuzzle = { makePuzzle, conflicts, countSolutions, BOX, mulberry32, hashStr, shuffle };
})();
