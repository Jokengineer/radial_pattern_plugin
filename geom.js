// ---- геометрия: каскад из центра, без DOM ----
const DEF = {
  D: 100, flange: 2, webC: 1.2, webR: 0.8, cellC: 2.6, cellR: 4.4,
  cShape: 'circle', cSize: 4, cSides: 6, cRot: 0, cHole: false, ring1: 6,
  thick: 1.6, minHole: 0.6, minEdge: 1.0, rowK: 0.866, line: 0.4,
  a1: 30, a2: 90, fBase: 0.1, m1: 1, m2: 2, m3: 5, ringRule: 'double', split: 1.6, phaseRule: 'half', twist: 0, filletMode: 'table', setback: 0.15, maxCorners: 6, straight: 165, maxGrow: 19, rowK2: 0.866, split2: 1.6, twist2: 0
};

function build(P) {
  const Rw = P.D / 2 - P.flange, Rl = Rw - P.webR;
  const core = coreShape(P);                       // null | [[x,y]...]
  const rc = core ? Math.max(...core.map(v => Math.hypot(v[0], v[1]))) : 0;
  const W = r => P.webC + (P.webR - P.webC) * clamp((r - rc) / (Rw - rc), 0, 1);
  const S = r => P.cellC + (P.cellR - P.cellC) * clamp(r / Rw, 0, 1);
  // зоны: параметр плавно меняется от значения у центра к значению у обода
  const Z = (a, b) => r => a + ((b ?? a) - a) * clamp(r / Rw, 0, 1);
  const rowK = Z(P.rowK, P.rowK2), split = Z(P.split, P.split2), twist = Z(P.twist, P.twist2);
  // 1. центры ячеек кольцами
  const seeds = []; const rings = []; const seedRing = [];
  let r = rc + S(rc) / 2 + (core ? W(rc) / 2 : 0), phase = 0, prev = 0, n0 = 0, lastStep = 0;
  while (r < Rl + S(Rl)) {
    let n;
    const stretched = prev && (2 * Math.PI * r / prev > S(r) * split(r));
    if (P.ringRule !== 'fill') {
      // ячейка держит число, пока не раздастся больше порога, потом кольцо растёт по правилу
      if (!prev) { n = P.ring1 > 0 ? P.ring1 : Math.max(3, Math.round(2 * Math.PI * r / S(r))); n0 = n; }
      else if (!stretched) n = prev;
      else n = P.ringRule === 'triple' ? prev * 3 : P.ringRule === 'add' ? prev + n0 : prev * 2;
    } else if (!prev && P.ring1 > 0) n = P.ring1;
    else { const k = P.ring1 > 0 ? P.ring1 : 6; n = Math.max(k, Math.round(2 * Math.PI * r / S(r) / k) * k); }
    if (prev) {                                // сдвиг кольца
      if (P.phaseRule === 'half') phase += Math.PI / n;
      else if (P.phaseRule === 'twist') phase += Math.PI / n + twist(r) * Math.PI / 180;
      // 'none' — без сдвига: ячейки встают столбиками по лучам
    }
    for (let i = 0; i < n; i++) { const t = phase + 2 * Math.PI * i / n; seeds.push([r * Math.cos(t), r * Math.sin(t)]); seedRing.push(rings.length); }
    rings.push([r, n]); prev = n;
    // предохранитель: кольцо не длиннее и не короче предыдущего больше чем на maxGrow %
    let step = S(r) * rowK(r);
    if (lastStep > 0 && P.maxGrow > 0) step = clamp(step, lastStep * (1 - P.maxGrow / 100), lastStep * (1 + P.maxGrow / 100));
    lastStep = step; r += step;
  }
  // сетка для поиска соседей
  const G = 6, grid = new Map(), key = (x, y) => Math.floor(x / G) + ',' + Math.floor(y / G);
  seeds.forEach((s, i) => { const k = key(s[0], s[1]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); });
  const circ = []; for (let i = 0; i < 720; i++) { const t = i * Math.PI / 360; circ.push([Rl * Math.cos(t), Rl * Math.sin(t)]); }
  let minW = 1e9, dropped = 0;
  function cellOf(i, wf) {                       // всё, что ближе к центру i, минус wf/2 с каждой стороны
    const s = seeds[i], rs = Math.hypot(s[0], s[1]), sz = S(rs) * 2;
    let poly = [[s[0] - sz, s[1] - sz], [s[0] + sz, s[1] - sz], [s[0] + sz, s[1] + sz], [s[0] - sz, s[1] + sz]];
    const gx = Math.floor(s[0] / G), gy = Math.floor(s[1] / G);
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) {
      const L = grid.get((gx + dx) + ',' + (gy + dy)); if (!L) continue;
      for (const j of L) {
        if (j === i) continue;
        const q = seeds[j], ux = q[0] - s[0], uy = q[1] - s[1], d = Math.hypot(ux, uy);
        if (d > sz * 1.6) continue;
        const nx = ux / d, ny = uy / d, mx = (s[0] + q[0]) / 2, my = (s[1] + q[1]) / 2;
        poly = clip(poly, nx, ny, nx * mx + ny * my - wf(Math.hypot(mx, my)) / 2);
        if (poly.length < 3) return poly;
      }
    }
    return poly;
  }
  // 2. ячейка = всё, что ближе к своему центру, минус половина дорожки с каждой стороны
  function buildHoles(chamfer) {
  const holes = []; minW = 1e9; dropped = 0;
  seeds.forEach((s, i) => {
    const rs = Math.hypot(s[0], s[1]);
    let poly = cellOf(i, W);
    if (poly.length < 3) return;
    for (const [ux, uy, c] of chamfer[i]) { poly = clip(poly, -ux, -uy, -c); if (poly.length < 3) return; }
    if (core) {                                   // держим дорожку до центральной фигуры
      const ux = s[0] / rs, uy = s[1] / rs, h = Math.max(...core.map(v => ux * v[0] + uy * v[1]));
      poly = clip(poly, -ux, -uy, -(h + W(rc)));
    } else if (rs > 1e-9) {                       // без центра: перемычка до начала координат
      poly = clip(poly, -s[0] / rs, -s[1] / rs, -W(0) / 2);
    }
    if (poly.length < 3) return;
    let edge = false;
    if (poly.some(v => Math.hypot(v[0], v[1]) > Rl)) {   // обод — последним правилом
      edge = true;
      const a0 = Math.atan2(s[1], s[0]);
      const rel = poly.map(v => wrap(Math.atan2(v[1], v[0]) - a0));
      const lo = Math.min(...rel) - 0.02, hi = Math.max(...rel) + 0.02;
      for (let k = 0; k < 720; k++) {
        const p1 = circ[k], p2 = circ[(k + 1) % 720];
        const am = wrap(Math.atan2(p1[1] + p2[1], p1[0] + p2[0]) - a0);
        if (am < lo || am > hi) continue;
        const ex = p2[0] - p1[0], ey = p2[1] - p1[1], el = Math.hypot(ex, ey), nx = ey / el, ny = -ex / el;
        poly = clip(poly, nx, ny, nx * p1[0] + ny * p1[1]);
        if (poly.length < 3) return;
      }
    }
    if (P.maxCorners > 0) poly = limitCorners(poly, P.maxCorners, P.straight);
    if (poly.length < 3) return;
    const A = area(poly), w = width(poly);
    if (w < P.minHole || (edge && A < P.minEdge)) { dropped++; return; }
    minW = Math.min(minW, w);
    holes.push(poly);
  });
  return holes;
  }
  const holes = buildHoles(seeds.map(() => []));
  if (core && P.cHole) holes.push(core.slice());
  return { holes, rings, seeds: seeds.length, minW, dropped, W, Rw, Rl, rc, core };
}

// не больше max углов: почти прямые углы выпрямляем, потом стягиваем самую короткую грань в её середину.
// Дырка при этом только уменьшается, дорожка только расширяется.
function cornerDeg(p, i) {
  const n = p.length, a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n];
  const ux = a[0] - b[0], uy = a[1] - b[1], vx = c[0] - b[0], vy = c[1] - b[1];
  const l = Math.hypot(ux, uy) * Math.hypot(vx, vy);
  return l < 1e-12 ? 180 : Math.acos(clamp((ux * vx + uy * vy) / l, -1, 1)) * 180 / Math.PI;
}
function limitCorners(poly, max, straight) {
  let p = poly.slice();
  let changed = true;
  while (changed && p.length > 3) {
    changed = false;
    for (let i = 0; i < p.length; i++) if (cornerDeg(p, i) > straight) { p.splice(i, 1); changed = true; break; }
  }
  while (p.length > max) {
    let k = 0, best = 1e9;
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < best) { best = d; k = i; } }
    const a = p[k], b = p[(k + 1) % p.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (k === p.length - 1) { p.splice(k, 1); p[0] = m; } else p.splice(k, 2, m);
  }
  return p;
}
function segDist(p, a, b) {
  const ex = b[0] - a[0], ey = b[1] - a[1], L = ex * ex + ey * ey;
  const t = L ? clamp(((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / L, 0, 1) : 0;
  return Math.hypot(p[0] - a[0] - ex * t, p[1] - a[1] - ey * t);
}
function inside(p, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
function polyDist(A, B) {
  if (A.some(p => inside(p, B)) || B.some(p => inside(p, A))) return 0;
  let m = 1e9;
  for (const [P1, P2] of [[A, B], [B, A]]) for (const p of P1) for (let i = 0; i < P2.length; i++) m = Math.min(m, segDist(p, P2[i], P2[(i + 1) % P2.length]));
  return m;
}
function coreShape(P) {
  if (P.cShape === 'point' || P.cSize <= 0) return null;
  const R = P.cSize / 2, n = P.cShape === 'circle' ? 96 : P.cSides, r0 = P.cRot * Math.PI / 180, out = [];
  for (let i = 0; i < n; i++) { const t = r0 + 2 * Math.PI * i / n; out.push([R * Math.cos(t), R * Math.sin(t)]); }
  return out;
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a <= -Math.PI) a += 2 * Math.PI; return a; };
// оставить часть многоугольника, где nx*x+ny*y <= c
function clip(poly, nx, ny, c) {
  const out = [], n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n];
    const fa = nx * a[0] + ny * a[1] - c, fb = nx * b[0] + ny * b[1] - c;
    if (fa <= 0) out.push(a);
    if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
function area(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }
function width(p) {           // ширина выпуклого многоугольника: самая узкая «щель»
  let w = 1e9; const n = p.length;
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], L = Math.hypot(ex, ey);
    if (L < 1e-6) continue;
    let m = 0; for (const v of p) m = Math.max(m, Math.abs((v[0] - a[0]) * ey - (v[1] - a[1]) * ex) / L);
    w = Math.min(w, m);
  }
  return w;
}
// скругления по правилу угла; seg — точек на дугу
function rounded(p, P, seg) {
  const n = p.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n];
    const ux = p0[0] - p1[0], uy = p0[1] - p1[1], vx = p2[0] - p1[0], vy = p2[1] - p1[1];
    const l1 = Math.hypot(ux, uy), l2 = Math.hypot(vx, vy);
    if (l1 < 1e-6 || l2 < 1e-6) continue;
    const ang = Math.acos(clamp((ux * vx + uy * vy) / (l1 * l2), -1, 1)), deg = ang * 180 / Math.PI;
    if (deg > 179 || deg < 0.5) { out.push(p1); continue; }
    const tn = Math.tan(ang / 2);
    // 'setback': угол срезается на одно и то же расстояние от вершины, радиус выходит из угла сам
    // 'table': номинал × множитель по группе угла: ≤a1 | (a1; a2] | >a2
    let rr = P.filletMode === 'setback' ? P.setback * tn
      : P.fBase * (deg <= P.a1 ? P.m1 : deg <= P.a2 ? P.m2 : P.m3);
    rr = Math.min(rr, Math.min(l1, l2) / 2 * tn);
    const t = rr / tn, a1 = [p1[0] + ux / l1 * t, p1[1] + uy / l1 * t], a2 = [p1[0] + vx / l2 * t, p1[1] + vy / l2 * t];
    const bx = ux / l1 + vx / l2, by = uy / l1 + vy / l2, bl = Math.hypot(bx, by), dd = rr / Math.sin(ang / 2);
    const c = [p1[0] + bx / bl * dd, p1[1] + by / bl * dd];
    const s0 = Math.atan2(a1[1] - c[1], a1[0] - c[0]), e0 = Math.atan2(a2[1] - c[1], a2[0] - c[0]), de = wrap(e0 - s0);
    for (let k = 0; k <= seg; k++) { const th = s0 + de * k / seg; out.push([c[0] + rr * Math.cos(th), c[1] + rr * Math.sin(th)]); }
  }
  return out;
}
