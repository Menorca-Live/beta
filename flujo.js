// Capas animadas del mapa: viento y olas (partículas suaves) y radar de lluvia (RainViewer)
{
const A = window.APP, map = A.map, $ = A.$, t = A.t;
// Rejilla de 5 × 6 = 30 puntos (antes 99): basta para el dibujo y la petición es tres veces más pequeña
const DLAT = 0.2, DLON = 0.26, LATS = [], LONS = [];
for (let la = 39.55; la <= 40.351; la += DLAT) LATS.push(+la.toFixed(2));
for (let lo = 3.45; lo <= 4.751; lo += DLON) LONS.push(+lo.toFixed(2));
const PUNTOS = LATS.flatMap(la => LONS.map(lo => [la, lo]));

const datos = { viento: null, olas: null };
let modo = matchMedia('(prefers-reduced-motion: reduce)').matches ? null : 'viento', lluvia = false;

const capas = document.createElement('div'); capas.id = 'capas';
// Columna de botones redondos con icono (el nombre sale como ayuda y para lectores de pantalla)
const boton = (f, ico, nombre, id = '') => `<button data-f="${f}"${id ? ` id="${id}"` : ''} title="${nombre}" aria-label="${nombre}">${ICO(ico)}</button>`;
capas.innerHTML = boton('viento', 'wind', t('Viento')) + boton('olas', 'waves', t('Olas')) + boton('lluvia', 'cloud-rain', t('Lluvia'));
$('#v-mapa').append(capas);
// «+ Foto» va al final de la columna, después de Capas
setTimeout(() => capas.insertAdjacentHTML('beforeend', boton('foto', 'image-plus', t('Añadir foto'), 'addFoto')), 50);
const ley = document.createElement('div'); ley.id = 'leyenda'; $('#v-mapa').append(ley);
capas.onclick = e => {
  const b = e.target.closest('button'); if (!b || b.id === 'addFoto' || b.dataset.f === 'capas') return;
  if (b.dataset.f === 'lluvia') { lluvia = !lluvia; radar(); return; }
  modo = modo === b.dataset.f ? null : b.dataset.f; arrancar();
};
const marcar = () => capas.querySelectorAll('button[data-f="viento"],button[data-f="olas"],button[data-f="lluvia"]').forEach(b => b.classList.toggle('on', b.dataset.f === 'lluvia' ? lluvia : b.dataset.f === modo));

/* ---------- partículas ---------- */
const pane = map.createPane('flujo'); pane.style.zIndex = 450; pane.style.pointerEvents = 'none';
const cv = document.createElement('canvas'); pane.append(cv);
const g = cv.getContext('2d');
let parts = [], raf = 0, W = 0, H = 0;

async function cargar(tipo) {
  if (datos[tipo]) return datos[tipo];
  const j = await window.TIEMPO.pedir(tipo + PUNTOS.length, window.TIEMPO.DIR[tipo](PUNTOS));
  const arr = Array.isArray(j) ? j : [j], p2 = x => String(x).padStart(2, '0'), d = new Date();
  const ahora = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:00`;
  const h = (arr.find(o => o?.hourly) || {}).hourly?.time.indexOf(ahora) ?? -1;
  if (h < 0) throw new Error('sin datos');
  const [kv, kd] = tipo === 'viento' ? ['wind_speed_10m', 'wind_direction_10m'] : ['wave_height', 'wave_direction'];
  const val = [];
  const grid = LATS.map((_, i) => LONS.map((_, k) => {
    const o = arr[i * LONS.length + k], s = o?.hourly?.[kv]?.[h], d = o?.hourly?.[kd]?.[h];
    if (s == null || d == null) return null;
    val.push(s); const r = d * Math.PI / 180; return { u: -s * Math.sin(r), v: -s * Math.cos(r), s, d };
  }));
  datos[tipo] = { grid, min: Math.min(...val), max: Math.max(...val) };
  return datos[tipo];
}
function muestra(f, lat, lon) {
  const y = (lat - LATS[0]) / DLAT, x = (lon - LONS[0]) / DLON, i = Math.floor(y), k = Math.floor(x);
  if (i < 0 || k < 0 || i >= LATS.length - 1 || k >= LONS.length - 1) return null;
  const a = f.grid[i][k], b = f.grid[i][k + 1], c = f.grid[i + 1][k], d = f.grid[i + 1][k + 1];
  if (!a || !b || !c || !d) return null;
  const fy = y - i, fx = x - k, mix = (p, q, s) => p + (q - p) * s;
  return { u: mix(mix(a.u, b.u, fx), mix(c.u, d.u, fx), fy), v: mix(mix(a.v, b.v, fx), mix(c.v, d.v, fx), fy) };
}
function colocar() {
  const s = map.getSize(), dpr = Math.min(2, devicePixelRatio || 1);
  W = s.x; H = s.y; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  L.DomUtil.setPosition(cv, map.containerPointToLayerPoint([0, 0]));
  parts = Array.from({ length: Math.round(W * H / (modo === 'olas' ? 2200 : 3200)) }, () => nueva({}));
}
function nueva(p) { p.x = Math.random() * W; p.y = Math.random() * H; p.edad = Math.random() * 60 | 0; return p; }
// Olas: crestas (rayas perpendiculares a la marcha) que avanzan hacia la costa y se apagan al llegar a tierra
function pasoOlas(f) {
  g.clearRect(0, 0, W, H);
  g.lineCap = 'round'; g.strokeStyle = '#dff8ff';
  for (const p of parts) {
    const ll = map.containerPointToLatLng([p.x, p.y]), m = muestra(f, ll.lat, ll.lng);
    if (!p.vida) p.vida = 90 + Math.random() * 90;
    if (!m || ++p.edad > p.vida) { nueva(p); p.edad = 0; p.vida = 0; continue; }
    const alto = Math.hypot(m.u, m.v); if (alto < .02) continue;
    const dx = m.u / alto, dy = -m.v / alto, vel = .45 + Math.min(alto, 3) * .6;
    p.x += dx * vel; p.y += dy * vel;
    const largo = 7 + Math.min(alto, 3) * 9, px = -dy * largo / 2, py = dx * largo / 2, curva = 2 + alto * 2;
    g.globalAlpha = Math.sin(Math.PI * p.edad / p.vida) * (.45 + Math.min(alto, 2) * .2);
    g.lineWidth = 1.3 + Math.min(alto, 2) * .6;
    g.beginPath(); g.moveTo(p.x - px, p.y - py); g.quadraticCurveTo(p.x + dx * curva, p.y + dy * curva, p.x + px, p.y + py); g.stroke();
    if (p.x < -20 || p.y < -20 || p.x > W + 20 || p.y > H + 20) { nueva(p); p.edad = 0; }
  }
  g.globalAlpha = 1;
}
function paso() {
  const f = datos[modo]; if (!f) return;
  if (modo === 'olas') return pasoOlas(f);
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = 'rgba(0,0,0,.86)'; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  g.lineWidth = 1; g.lineCap = 'round';
  g.strokeStyle = modo === 'olas' ? 'rgba(190,240,255,.38)' : 'rgba(255,255,255,.32)';
  const k = modo === 'olas' ? 1.1 : 0.11;
  g.beginPath();
  for (const p of parts) {
    const ll = map.containerPointToLatLng([p.x, p.y]), m = muestra(f, ll.lat, ll.lng);
    if (!m || ++p.edad > 70) { nueva(p); p.edad = 0; continue; }
    const nx = p.x + m.u * k, ny = p.y - m.v * k;
    g.moveTo(p.x, p.y); g.lineTo(nx, ny); p.x = nx; p.y = ny;
    if (nx < 0 || ny < 0 || nx > W || ny > H) nueva(p);
  }
  g.stroke();
}
// A 30 imágenes por segundo en vez de 60: se ve igual de suave y gasta la mitad de batería
let impar = false;
function bucle() { impar = !impar; if (impar && !document.hidden && $('#v-mapa').classList.contains('on')) paso(); raf = requestAnimationFrame(bucle); }
function pintarLeyenda() {
  const txt = [];
  const f = modo && datos[modo], c = f && (f.grid[Math.floor(LATS.length / 2)]?.[Math.floor(LONS.length / 2)] || f.grid.flat().find(Boolean));
  if (c) {
    txt.push(modo === 'viento'
      ? `${A.flecha(c.d)} ${A.VIENTOS[A.sector(c.d)]} ${Math.round(f.min)}–${Math.round(f.max)} km/h`
      : `${A.flecha(c.d)} ${t('Olas')} ${f.min.toFixed(1)}–${f.max.toFixed(1)} m`);
  }
  if (lluvia && frames.length) txt.push(`${t('Lluvia')} · ${A.hm(new Date(frames[fi].time * 1000))}`);
  ley.innerHTML = txt.join('<br>'); ley.style.display = txt.length ? 'block' : 'none';
}
async function arrancar() {
  cancelAnimationFrame(raf); g.clearRect(0, 0, W, H); marcar();
  if (!modo) { pintarLeyenda(); return; }
  try { await cargar(modo); } catch { modo = null; marcar(); A.toast(t('Sin datos ahora')); pintarLeyenda(); return; }
  pintarLeyenda(); colocar(); bucle();
}
map.on('movestart zoomstart', () => { cancelAnimationFrame(raf); g.clearRect(0, 0, W, H); });
map.on('moveend zoomend resize', () => { if (modo && datos[modo]) { colocar(); cancelAnimationFrame(raf); bucle(); } });

/* ---------- radar de lluvia (últimas 2 horas, animado) ---------- */
let frames = [], capasR = [], fi = 0, timer = 0;
async function radar() {
  marcar(); clearInterval(timer); capasR.forEach(l => map.removeLayer(l)); capasR = [];
  if (!lluvia) { pintarLeyenda(); return; }
  try {
    const r = await fetch('https://api.rainviewer.com/public/weather-maps.json'), j = r.ok ? await r.json() : null;
    if (!j || !j.radar || !Array.isArray(j.radar.past) || !j.host) throw new Error('radar');
    frames = [...j.radar.past, ...(j.radar.nowcast || [])].slice(-10);
    capasR = frames.map(f => L.tileLayer(`${j.host}${f.path}/256/{z}/{x}/{y}/4/1_1.png`, { opacity: 0, zIndex: 300, maxNativeZoom: 7, maxZoom: 18, attribution: 'RainViewer' }).addTo(map));
    fi = frames.length - 1; capasR[fi].setOpacity(.6); pintarLeyenda();
    timer = setInterval(() => { capasR[fi].setOpacity(0); fi = (fi + 1) % frames.length; capasR[fi].setOpacity(.6); pintarLeyenda(); }, 700);
  } catch { A.toast(t('No se ha podido cargar el radar')); lluvia = false; marcar(); }
}
setTimeout(arrancar, 600);
}
