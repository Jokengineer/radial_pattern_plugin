{
const SPEC = [
  ['D', 'Диаметр заготовки, мм', 40, 200, 1, 'm'],
  ['flange', 'Отбортовка на радиус, мм', 0, 8, 0.1, 'm'],
  ['webC', 'Дорожка у центра, мм', 0.4, 3, 0.05, 'm'],
  ['webR', 'Дорожка у обода (номинал), мм', 0.4, 3, 0.05, 'm'],
  ['cellC', 'Ячейка у центра, мм', 1.2, 10, 0.1, 'm'],
  ['cellR', 'Ячейка у обода, мм', 1.5, 16, 0.1, 'm'],
  ['cShape', 'Центральная фигура', ['circle:круг', 'polygon:многоугольник', 'point:нет (точка)'], 0, 0, 'm'],
  ['cSize', 'Размер центра, мм', 0, 20, 0.5, 'm'],
  ['rowK', 'Вытянутость вдоль луча у центра (шаг колец / размер ячейки)', 0.3, 4, 0.05, 'm'],
  ['rowK2', 'Вытянутость вдоль луча у обода', 0.3, 4, 0.05, 'm'],
  ['ringRule', 'Как растёт число ячеек', ['double:удвоение', 'triple:утроение', 'add:плюс первое кольцо', 'fill:сколько влезет (кратно первому кольцу или 6)'], 0, 0, 'm'],
  ['split', 'Порог деления у центра: во сколько раз ячейка раздаётся', 1.1, 4, 0.05, 'm'],
  ['split2', 'Порог деления у обода', 1.1, 4, 0.05, 'm'],
  ['phaseRule', 'Сдвиг следующего кольца', ['half:на полшага (шахматка)', 'none:без сдвига (столбики)', 'twist:полшага + закрутка'], 0, 0, 'm'],
  ['twist', 'Закрутка на кольцо у центра, °', -30, 30, 0.5, 'm'],
  ['twist2', 'Закрутка на кольцо у обода, °', -30, 30, 0.5, 'm'],
  ['ring1', 'Ячеек в первом кольце (0 — авто)', 0, 24, 1, 'm'],
  ['cHole', 'Центр — отверстие, а не сплошной', 'chk', 0, 0, 'm'],
  ['maxCorners', 'Не больше углов у ячейки (0 — без ограничения)', 0, 12, 1, 'm'],
  ['filletMode', 'Скругление углов', ['table:по группам углов: номинал ×1 / ×2 / ×5', 'setback:одинаковый срез угла'], 0, 0, 'm'],
  ['fBase', 'Номинал радиуса скругления, мм', 0, 1, 0.01, 'm'],
  ['thick', 'Толщина пластины для STL, мм', 0.4, 6, 0.1, 'm'],
  ['cSides', 'Граней у многоугольника', 3, 12, 1, 'p'],
  ['cRot', 'Поворот центральной фигуры, °', 0, 180, 1, 'p'],
  ['minHole', 'Мин. ширина отверстия, мм', 0.2, 3, 0.05, 'p'],
  ['minEdge', 'Мин. обрезок у обода, мм²', 0, 10, 0.1, 'p'],
  ['line', 'Ширина линии принтера, мм', 0.2, 1, 0.01, 'p'],
  ['a1', 'Граница острых углов (включительно), °', 5, 90, 1, 'p'],
  ['a2', 'Граница средних углов (включительно), °', 30, 175, 1, 'p'],
  ['m1', 'Множитель для острых углов', 0, 10, 0.5, 'p'],
  ['m2', 'Множитель для средних углов', 0, 10, 0.5, 'p'],
  ['m3', 'Множитель для тупых углов', 0, 10, 0.5, 'p'],
  ['maxGrow', 'Предохранитель: длина кольца меняется не больше чем на, % (0 — выкл.)', 0, 100, 1, 'p'],
  ['straight', 'Угол тупее этого — уже не угол, а грань, °', 140, 179, 1, 'p'],
  ['setback', 'Срез угла от вершины (режим «одинаковый срез»), мм', 0, 2, 0.05, 'p'],
];
const KEY = 'radial-pattern-v1';
let P = Object.assign({}, DEF);
try {
  const sv = JSON.parse(localStorage.getItem(KEY) || '{}');
  for (const [a, b] of [['rowK', 'rowK2'], ['split', 'split2'], ['twist', 'twist2']]) if (a in sv && !(b in sv)) sv[b] = sv[a];
  Object.assign(P, sv);
} catch (e) {}
let view = 'all', res = null;

function controls() {
  const g = { m: document.getElementById('gMain'), p: document.getElementById('gPro') };
  g.m.innerHTML = ''; g.p.innerHTML = '';
  for (const [k, lab, a, b, st, grp] of SPEC) {
    const row = document.createElement('div'); row.className = 'row';
    if (a === 'chk') {
      row.className = 'chk';
      row.innerHTML = `<input type="checkbox" id="i_${k}"><label for="i_${k}">${lab}</label>`;
      const c = row.querySelector('input'); c.checked = !!P[k]; c.onchange = () => set(k, c.checked);
    } else if (Array.isArray(a)) {
      row.innerHTML = `<label for="i_${k}">${lab}</label><select id="i_${k}">${a.map(o => { const [v, t] = o.split(':'); return `<option value="${v}">${t}</option>`; }).join('')}</select>`;
      const s = row.querySelector('select'); s.value = P[k]; s.onchange = () => set(k, s.value);
    } else {
      row.innerHTML = `<label for="n_${k}">${lab}</label><input type="number" id="n_${k}" min="${a}" max="${b}" step="${st}"><input type="range" id="i_${k}" min="${a}" max="${b}" step="${st}" aria-label="${lab}">`;
      const n = row.querySelector('[type=number]'), r = row.querySelector('[type=range]');
      n.value = r.value = P[k];
      r.oninput = () => { n.value = r.value; set(k, +r.value); };
      n.onchange = () => { const v = clamp(+n.value || 0, a, b); n.value = r.value = v; set(k, v); };
    }
    g[grp].appendChild(row);
  }
}
let pending = false;
function set(k, v) {
  P[k] = v;
  try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {}
  if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; run(); }); }
}

function run() {
  res = build(P);
  res.r4 = res.holes.map(h => rounded(h, P, 4));
  draw(); stats(); profile();
}

const cv = document.getElementById('cv');
function draw() {
  const box = document.getElementById('fig'), dpr = window.devicePixelRatio || 1;
  const w = box.clientWidth, h = box.clientHeight;
  cv.width = w * dpr; cv.height = h * dpr;
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
  const R = P.D / 2, span = view === 'all' ? R * 1.04 : Math.max(8, R / 3);
  const k = Math.min(w, h) / 2 / span;
  x.translate(w / 2, h / 2); x.scale(k, -k);
  x.fillStyle = getComputedStyle(document.getElementById('probe')).color;
  x.beginPath(); x.arc(0, 0, R, 0, Math.PI * 2);
  for (const p of res.r4) { x.moveTo(p[0][0], p[0][1]); for (const v of p) x.lineTo(v[0], v[1]); x.closePath(); }
  x.fill('evenodd');
}
window.addEventListener('resize', () => res && draw());
const ro = new ResizeObserver(() => res && draw()); ro.observe(document.getElementById('fig'));

function stats() {
  const t = v => (+v).toFixed(2).replace(/\.?0+$/, '');
  const st = [
    [res.holes.length, 'отверстий'],
    [t(res.minW) + ' мм', 'самое узкое отверстие'],
    [t(P.webC) + ' → ' + t(P.webR) + ' мм', 'дорожка центр → обод'],
    [res.rings.length, 'колец'],
  ];
  document.getElementById('stats').innerHTML = st.map(s => `<div><b>${s[0]}</b><span>${s[1]}</span></div>`).join('');
  const w = [];
  for (const [n, v] of [['у центра', P.webC], ['у обода', P.webR]]) {
    const q = v / P.line;
    if (Math.abs(q - Math.round(q)) > 0.05) w.push(`Дорожка ${n} ${t(v)} мм не кратна линии ${t(P.line)} мм: слайсер добьёт щель заполнением, печать будет менее ровной.`);
  }
  if (P.webC < 2 * P.line || P.webR < 2 * P.line) w.push('Дорожка уже двух линий принтера — может печататься слабо.');
  if (P.cellR < P.cellC) w.push('Ячейка у обода меньше, чем у центра: каскад будет сужаться наружу.');
  if (res.dropped) w.push(`${res.dropped} отверстий не вырезано: уже ${t(P.minHole)} мм или обрезок у обода меньше ${t(P.minEdge)} мм².`);
  document.getElementById('warn').innerHTML = w.map(s => `<li>${s}</li>`).join('');
}

function profile() {          // считаем материал по пикселям: кольца по 4 мм
  const N = 600, R = P.D / 2, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), k = N / 2 / R;
  x.fillStyle = '#000'; x.fillRect(0, 0, N, N);
  x.translate(N / 2, N / 2); x.scale(k, -k);
  x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, R, 0, Math.PI * 2);
  for (const p of res.r4) { x.moveTo(p[0][0], p[0][1]); for (const v of p) x.lineTo(v[0], v[1]); x.closePath(); }
  x.fill('evenodd');
  const d = x.getImageData(0, 0, N, N).data, step = 4, nb = Math.ceil(R / step), tot = new Array(nb).fill(0), mat = new Array(nb).fill(0);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const rx = (i + 0.5 - N / 2) / k, ry = (j + 0.5 - N / 2) / k, r = Math.hypot(rx, ry);
    if (r >= R) continue;
    const b = Math.min(nb - 1, Math.floor(r / step)); tot[b]++; if (d[(j * N + i) * 4] > 127) mat[b]++;
  }
  document.getElementById('bars').innerHTML = tot.map((t, i) => {
    const v = t ? Math.round(mat[i] / t * 100) : 0;
    return `<div style="height:${v}%" title="r ${i * step}–${(i + 1) * step} мм: ${v}%"></div>`;
  }).join('');
  document.getElementById('axR').textContent = `обод, r ${Math.round(R)} мм · столбик = кольцо ${step} мм`;
}

document.getElementById('vAll').onclick = () => setView('all');
document.getElementById('vCen').onclick = () => setView('cen');
function setView(v) { view = v; document.getElementById('vAll').setAttribute('aria-pressed', v === 'all'); document.getElementById('vCen').setAttribute('aria-pressed', v === 'cen'); draw(); }
document.getElementById('bDef').onclick = () => { P = Object.assign({}, DEF); try { localStorage.removeItem(KEY); } catch (e) {} controls(); run(); };

// ---- экспорт ----
let dl = null;
if (window.claude && window.claude.use) window.claude.use('downloads').then(d => { dl = d; }).catch(() => {});
const note = s => { document.getElementById('expNote').textContent = s; };
const fname = ext => `radial_D${P.D}_${P.cellC}-${P.cellR}_w${P.webC}-${P.webR}.${ext}`;
async function save(name, data, mime) {
  if (dl) {
    try { await dl.save({ filename: name, data }); note(`Сохранено: ${name}`); }
    catch (e) { note(e && e.code === 'declined' ? 'Сохранение отменено.' : `Не получилось сохранить (${e && e.code || 'ошибка'}).`); }
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: mime })); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); note(`Сохранено: ${name}`);
}
function loops() {               // обод против часовой, отверстия по часовой
  const R = P.D / 2, outer = [];
  for (let i = 0; i < 256; i++) { const t = 2 * Math.PI * i / 256; outer.push([R * Math.cos(t), R * Math.sin(t)]); }
  const holes = res.holes.map(h => { const p = rounded(h, P, 3); return signed(p) > 0 ? p.reverse() : p; });
  return { outer, holes };
}
const signed = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };

document.getElementById('bStl').onclick = () => {
  if (!window.earcut) { note('Библиотека для STL ещё не загрузилась (нужен интернет). Попробуй через пару секунд.'); return; }
  note('Считаю STL…');
  setTimeout(() => {
    const { outer, holes } = loops(), flat = [], hi = [], pts = [];
    for (const v of outer) { flat.push(v[0], v[1]); pts.push(v); }
    for (const h of holes) { hi.push(pts.length); for (const v of h) { flat.push(v[0], v[1]); pts.push(v); } }
    const tri = earcut(flat, hi), T = P.thick, out = [];
    for (let i = 0; i < tri.length; i += 3) {
      let a = pts[tri[i]], b = pts[tri[i + 1]], c = pts[tri[i + 2]];
      if (signed([a, b, c]) < 0) [b, c] = [c, b];
      out.push([[a[0], a[1], T], [b[0], b[1], T], [c[0], c[1], T]], [[a[0], a[1], 0], [c[0], c[1], 0], [b[0], b[1], 0]]);
    }
    for (const L of [outer, ...holes]) for (let i = 0; i < L.length; i++) {
      const a = L[i], b = L[(i + 1) % L.length];
      out.push([[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], T]], [[a[0], a[1], 0], [b[0], b[1], T], [a[0], a[1], T]]);
    }
    const buf = new ArrayBuffer(84 + out.length * 50), dv = new DataView(buf);
    dv.setUint32(80, out.length, true);
    let o = 84;
    for (const t of out) {
      const u = sub(t[1], t[0]), v = sub(t[2], t[0]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
      for (const q of [n.map(z => z / l), ...t]) for (const z of q) { dv.setFloat32(o, z, true); o += 4; }
      o += 2;
    }
    save(fname('stl'), buf, 'model/stl');
  }, 30);
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

document.getElementById('bSvg').onclick = () => {
  const R = P.D / 2, f = v => v.toFixed(4);
  let d = `M${f(R)} 0A${f(R)} ${f(R)} 0 1 0 ${f(-R)} 0A${f(R)} ${f(R)} 0 1 0 ${f(R)} 0Z`;
  for (const h of res.holes) { const p = rounded(h, P, 6); d += 'M' + p.map(v => f(v[0]) + ' ' + f(-v[1])).join('L') + 'Z'; }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${P.D}mm" height="${P.D}mm" viewBox="${-R} ${-R} ${P.D} ${P.D}"><path fill="#333" fill-rule="evenodd" d="${d}"/></svg>`;
  save(fname('svg'), svg, 'image/svg+xml');
};

document.getElementById('bDxf').onclick = async () => {
  let s = '0\nSECTION\n2\nENTITIES\n0\nCIRCLE\n8\nOUTER\n10\n0\n20\n0\n40\n' + P.D / 2 + '\n';
  for (const h of res.holes) {
    s += '0\nPOLYLINE\n8\nHOLES\n66\n1\n70\n1\n';
    for (const v of rounded(h, P, 6)) s += `0\nVERTEX\n8\nHOLES\n10\n${v[0].toFixed(4)}\n20\n${v[1].toFixed(4)}\n`;
    s += '0\nSEQEND\n';
  }
  s += '0\nENDSEC\n0\nEOF\n';
  if (dl) {          // внутри Claude файл .dxf сохранить нельзя — кладём текст в буфер
    try { await navigator.clipboard.writeText(s); note('DXF скопирован в буфер: вставь в пустой текстовый файл и сохрани как .dxf. Или бери SVG.'); }
    catch (e) { note('Буфер обмена недоступен. Для CAD бери SVG.'); }
    return;
  }
  save(fname('dxf'), s, 'application/dxf');
};

controls(); run();
}
