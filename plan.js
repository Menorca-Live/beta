// Planificador: ¿llego al amanecer / atardecer / golden hour? Dirección del sol y alternativas
{
const A = window.APP, $ = A.$, esc = A.esc, t = A.t, hm = A.hm, map = A.map, AS = window.ASTRO, MIRA = FICHA.miradores, PUEBLOS = FICHA.pueblos;
const MARGEN = 10; // minutos para aparcar y colocarse
const RAPIDOS = FICHA.rapidos;

function evento(p, modo) {
  const ahora = new Date();
  let h = AS.horasSol(ahora, p.lat, p.lon), dia = 0;
  if ((modo === 'atardecer' ? h.atardecer : h.amanecer) < ahora) { const m = new Date(); m.setDate(m.getDate() + 1); h = AS.horasSol(m, p.lat, p.lon); dia = 1; }
  return modo === 'atardecer'
    ? { dia, sol: h.atardecer, objetivo: h.goldenPm, gIni: h.goldenPm, gFin: h.atardecer, extra: [t('Hora azul hasta'), h.anochecer], rumbo: h.rumboPone }
    : { dia, sol: h.amanecer, objetivo: h.amanecer, gIni: h.amanecer, gFin: h.goldenAmFin, extra: [t('Primera luz (alba)'), h.alba], rumbo: h.rumboSale };
}
const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)} h ${Math.round(m % 60)} min` : `${Math.round(m)} min`;
const distKm = (a, b) => { const x = (b.lon - a.lon) * Math.cos((a.lat + b.lat) / 2 * Math.PI / 180), y = b.lat - a.lat; return Math.sqrt(x * x + y * y) * 111.2; };
const andar = m => m < 40 ? 0 : Math.max(1, Math.round(m * 1.3 / 75));
const puntoCard = r => A.CARD[Math.round(r / 45) % 8];

/* --- brújula del sol: por dónde sale y por dónde se pone desde un punto --- */
const COL = { amanecer: '#f5b81f', atardecer: '#ff6f4a' };
const ICOM = m => m === 'amanecer' ? 'sunrise' : 'sunset';
function brujula(p, activo) {
  const am = evento(p, 'amanecer'), at = evento(p, 'atardecer');
  const pt = (g, r) => [(60 + r * Math.sin(g * Math.PI / 180)).toFixed(1), (60 - r * Math.cos(g * Math.PI / 180)).toFixed(1)];
  const [x1, y1] = pt(am.rumbo, 28), [x2, y2] = pt(at.rumbo, 28), largo = (at.rumbo - am.rumbo + 360) % 360 > 180 ? 1 : 0;
  // Arco punteado: el camino del sol durante el día, del amanecer al atardecer pasando por el sur
  const arco = `<path d="M${x1} ${y1}A28 28 0 ${largo} 1 ${x2} ${y2}" fill="none" stroke="${COL.amanecer}" stroke-width="2" stroke-dasharray="1 4" stroke-linecap="round"/>`;
  const marcas = Array.from({ length: 8 }, (_, i) => { const [a, b] = pt(i * 45, 46), [c, d] = pt(i * 45, i % 2 ? 42 : 40); return `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" class="bM"/>`; }).join('');
  const letras = [0, 90, 180, 270].map((g, i) => { const [x, y] = pt(g, 54); return `<text x="${x}" y="${y}" dy=".36em"${i ? '' : ' class="bN"'}>${A.CARD[i * 2]}</text>`; }).join('');
  const rayo = (ev, m) => { const [x, y] = pt(ev.rumbo, 40); return `<g opacity="${!activo || activo === m ? 1 : .5}"><line x1="60" y1="60" x2="${x}" y2="${y}" stroke="${COL[m]}" stroke-width="3.5" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="9" fill="${COL[m]}" stroke="#fff" stroke-width="2.5"/></g>`; };
  return `<svg class="brujula" viewBox="0 0 120 120" role="img" aria-label="${t('Dónde sale y se pone el sol')}"><circle cx="60" cy="60" r="46" class="bF"/>${marcas}${letras}${arco}${rayo(am, 'amanecer')}${rayo(at, 'atardecer')}<circle cx="60" cy="60" r="4.5" class="bC"/></svg>`;
}
const opSol = (p, m, on) => {
  const ev = evento(p, m);
  return `<button class="solOp ${m}${on ? ' on' : ''}" data-pm="${m}" style="--c:${COL[m]}"><i>${ICO(ICOM(m))}</i><span>${m === 'amanecer' ? t('Amanecer') : t('Atardecer')} ${ev.dia ? t('mañana') : t('hoy')}<b>${hm(ev.sol)}</b></span><em>${puntoCard(ev.rumbo)}<small>${Math.round(ev.rumbo)}°</small></em></button>`;
};
// Tarjeta con la brújula y los dos botones (amanecer / atardecer). La usan el planificador y las fichas del mapa.
window.solDesde = (p, modo) => `<div class="solCard"><div class="solCab">${t('Dónde sale y se pone el sol')}</div><div class="solCuerpo">${brujula(p, modo)}<div class="solOps">${opSol(p, 'amanecer', modo === 'amanecer')}${opSol(p, 'atardecer', modo === 'atardecer')}</div></div></div>`;

/* --- desde dónde salgo --- */
let origen = null;
try { origen = JSON.parse(localStorage.getItem(FICHA.llave('origen')) || 'null'); } catch {}
if (!origen) origen = { ...PUEBLOS[0] };
window.ORIGEN = { get: () => origen, set: o => { origen = o; guardarOrigen(); }, gps: () => usarGPS() };   // lo usa servicios.js
const guardarOrigen = () => { try { localStorage.setItem(FICHA.llave('origen'), JSON.stringify(origen)); } catch {} };
function usarGPS() {
  return new Promise(ok => {
    if (!navigator.geolocation) { A.toast(t('Este móvil no da la ubicación')); return ok(false); }
    navigator.geolocation.getCurrentPosition(pos => {
      const p = { nombre: t('Mi ubicación'), lat: pos.coords.latitude, lon: pos.coords.longitude, gps: true };
      if (distKm(p, { lat: FICHA.centro[0], lon: FICHA.centro[1] }) > FICHA.radio) { A.toast(t(FICHA.textos.fuera), 3500); return ok(false); }
      origen = p; guardarOrigen(); ok(true);
    }, () => { A.toast(t('No se ha podido usar la ubicación; elige un pueblo'), 3500); ok(false); }, { enableHighAccuracy: true, timeout: 9000, maximumAge: 120000 });
  });
}

/* --- rutas (OSRM con datos de OpenStreetMap) --- */
const OSRM = 'https://router.project-osrm.org', cache = new Map();
async function ruta(o, d) {
  const k = `${o.lat.toFixed(4)},${o.lon.toFixed(4)}>${d.lat.toFixed(4)},${d.lon.toFixed(4)}`;
  if (cache.has(k)) return cache.get(k);
  let r;
  try {
    const j = await fetch(`${OSRM}/route/v1/driving/${o.lon},${o.lat};${d.lon},${d.lat}?overview=simplified&geometries=geojson`).then(x => x.ok ? x.json() : null);
    if (!j || j.code !== 'Ok' || !j.routes || !j.routes[0]) throw new Error('osrm');
    const rt = j.routes[0];
    r = { coche: rt.duration / 60, km: rt.distance / 1000, pie: andar(j.waypoints[1].distance), pieM: j.waypoints[1].distance, linea: rt.geometry.coordinates.map(([x, y]) => [y, x]) };
  } catch { const km = distKm(o, d) * 1.4; r = { coche: km / 50 * 60, km, pie: 0, pieM: 0, linea: null, aprox: true }; }
  cache.set(k, r); return r;
}
// Si el sitio tiene aparcamiento conocido, el coche va al parking y el resto es a pie
async function rutaA(o, p) {
  if (!p.park) return ruta(o, p);
  const pk = { lat: p.park[0], lon: p.park[1] }, r = await ruta(o, pk), m = distKm(pk, p) * 1000;
  return { ...r, pie: Math.max(r.pie, andar(m)), pieM: Math.max(r.pieM, m), park: pk };
}
async function tabla(o, destinos) {
  if (!destinos.length) return [];
  try {
    const q = [o, ...destinos].map(p => `${p.lon},${p.lat}`).join(';');
    const j = await fetch(`${OSRM}/table/v1/driving/${q}?sources=0&annotations=duration,distance`).then(x => x.ok ? x.json() : null);
    if (!j || j.code !== 'Ok' || !j.durations) throw new Error('osrm');
    return destinos.map((d, i) => ({ coche: j.durations[0][i + 1] / 60, km: j.distances[0][i + 1] / 1000, pie: andar(j.destinations[i + 1].distance) }));
  } catch { return destinos.map(d => { const km = distKm(o, d) * 1.4; return { coche: km / 50 * 60, km, pie: 0, aprox: true }; }); }
}

/* --- capa del mapa: origen, destino, ruta y dirección del sol --- */
const capa = L.layerGroup().addTo(map);
const icoO = L.divIcon({ className: '', iconSize: [18, 18], html: '<div style="width:18px;height:18px;border-radius:50%;background:#2f7dd1;border:3px solid #fff;box-shadow:0 0 0 6px #2f7dd155"></div>' });
const icoD = L.divIcon({ className: '', iconSize: [22, 22], html: '<div style="width:22px;height:22px;border-radius:50%;background:#ff7a59;border:4px solid #fff;box-shadow:0 2px 8px #0006"></div>' });
const icoSol = (txt, m, flojo) => L.divIcon({ className: '', iconSize: [0, 0], html: `<div class="solTag ${m}${flojo ? ' flojo' : ''}">${ICO(ICOM(m))}${txt}</div>` });
function dibujarSol(p, ev, modo, dest = capa) {
  // Línea desde el punto hacia donde sale/se pone el sol, y abanico de la golden hour
  const fin = AS.destino(p.lat, p.lon, ev.rumbo, 9), col = COL[modo];
  const rG = AS.solPos(modo === 'atardecer' ? ev.gIni : ev.gFin, p.lat, p.lon).rumbo;
  L.polygon([[p.lat, p.lon], AS.destino(p.lat, p.lon, Math.min(ev.rumbo, rG), 9), AS.destino(p.lat, p.lon, (ev.rumbo + rG) / 2, 9.4), AS.destino(p.lat, p.lon, Math.max(ev.rumbo, rG), 9)], { color: col, weight: 0, fillOpacity: .22, interactive: false }).addTo(dest);
  L.polyline([[p.lat, p.lon], fin], { color: col, weight: 3, dashArray: '8 7', interactive: false }).addTo(dest);
  L.marker(fin, { icon: icoSol(`${hm(ev.sol)} · ${puntoCard(ev.rumbo)}`, modo), interactive: false }).addTo(dest);
  // La otra dirección (amanecer si miras el atardecer y al revés), más discreta
  const otro = modo === 'atardecer' ? 'amanecer' : 'atardecer', e2 = evento(p, otro), fin2 = AS.destino(p.lat, p.lon, e2.rumbo, 6);
  L.polyline([[p.lat, p.lon], fin2], { color: COL[otro], weight: 2, opacity: .75, dashArray: '3 7', interactive: false }).addTo(dest);
  L.marker(fin2, { icon: icoSol(`${hm(e2.sol)} · ${puntoCard(e2.rumbo)}`, otro, true), interactive: false }).addTo(dest);
  return e2;
}
window.limpiarPlan = () => capa.clearLayers();
// Fichas del mapa: al tocar un punto se dibuja por dónde va el sol, sin tocar la ruta del planificador
const capaFicha = L.layerGroup().addTo(map);
window.solEnMapa = (p, modo) => { capaFicha.clearLayers(); dibujarSol(p, evento(p, modo), modo, capaFicha); };
window.quitarSolMapa = () => capaFicha.clearLayers();
// Un toque en un punto: atardecer. Otro toque en el mismo punto: amanecer. Y así alternando.
const claveP = p => `${(+p.lat).toFixed(5)},${(+p.lon).toFixed(5)}`;
let ultimo = null, modoUlt = null;
window.alternarSol = (p, primero = 'atardecer') => {
  modoUlt = claveP(p) === ultimo ? (modoUlt === 'atardecer' ? 'amanecer' : 'atardecer') : primero;
  ultimo = claveP(p); return modoUlt;
};
window.fijarSol = (p, modo) => { ultimo = claveP(p); modoUlt = modo; };

/* --- aviso en el calendario: un evento que empieza a la hora de salir ---
   El evento empieza a la hora de salir, así el aviso normal del calendario ya llega a tiempo.
   Dos formas: Google Calendar (va bien en Android) y archivo .ics (iPhone, Samsung, Outlook…), que además lleva dos avisos propios. */
const fICS = d => new Date(Math.floor(d / 60000) * 60000).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');   // al minuto
const escICS = s => String(s).replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
function datosAviso(p, modo, ruta) {
  const ev = evento(p, modo);
  const ini = ruta && !ruta.tarde ? ruta.salida : new Date(ev.objetivo - 60 * 60000);   // sin ruta: 1 h antes
  const fin = modo === 'atardecer' ? ev.extra[1] : ev.gFin;
  const n = window.notaPrevista ? notaPrevista(p, ev.sol, modo) : null;
  const titulo = `${modo === 'atardecer' ? t('Atardecer') : t('Amanecer')}: ${p.nombre} · ${hm(ev.sol)}`;
  const desc = [
    ruta && !ruta.tarde ? `${t('Sal antes de las')} ${hm(ruta.salida)} (${t('desde')} ${ruta.desde}).` : '',
    `${modo === 'atardecer' ? t('El sol se pone a las') : t('El sol sale a las')} ${hm(ev.sol)} · Golden hour ${hm(ev.gIni)}–${hm(ev.gFin)}.`,
    n != null ? `${t('Previsión del cielo')}: ${n}/100 (${t('puede cambiar: míralo antes de salir')}).` : '',
    `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}`,
    location.origin + location.pathname,
  ].filter(Boolean).join('\n');
  return { ini, fin, titulo, desc, lugar: `${p.nombre}, ${FICHA.nombre}` };
}
function archivoICS(d) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Menorca live//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${fICS(d.ini)}-${Math.random().toString(36).slice(2)}@menorca-live.github.io`, `DTSTAMP:${fICS(new Date())}`,
    `DTSTART:${fICS(d.ini)}`, `DTEND:${fICS(d.fin)}`, `SUMMARY:${escICS(d.titulo)}`, `LOCATION:${escICS(d.lugar)}`, `DESCRIPTION:${escICS(d.desc)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escICS(d.titulo)}`, 'TRIGGER:-PT15M', 'END:VALARM',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escICS(d.titulo)}`, 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'];
  // Líneas largas partidas como pide el formato (continuación con un espacio delante)
  const doblar = l => l.length <= 60 ? l : l.match(/.{1,60}/gu).join('\r\n ');
  return L.map(doblar).join('\r\n') + '\r\n';
}
function verAviso(p, modo, ruta) {
  const d = datosAviso(p, modo, ruta);
  const g = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: d.titulo, dates: `${fICS(d.ini)}/${fICS(d.fin)}`, details: d.desc, location: d.lugar }).toString().replace('%2F', '/');
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const bG = `<a class="btn${ios ? ' alt' : ''}" id="avG" style="color:#fff;text-decoration:none" target="_blank" rel="noopener" href="${esc(g)}">${ICO('calendar')} Google Calendar</a>`;
  const bI = `<button class="btn${ios ? '' : ' alt'}" id="avI">${ICO('calendar-days')} ${t('Calendario del móvil (.ics)')}</button>`;
  A.abrirModal(t('Avisarme para salir'), `<div class="about">
    <p><b>${esc(d.titulo)}</b><br>${t('El aviso salta a las')} <b>${hm(d.ini)}</b>${ruta && !ruta.tarde ? ` (${t('hora de salir')}, ${t('desde')} ${esc(ruta.desde)})` : ` (${t('1 h antes')})`}.</p>
    <div style="display:grid;gap:10px;margin:14px 0">${ios ? bI + bG : bG + bI}</div>
    <p class="note">${t('Se guarda en tu calendario, no en Menorca live: puedes cambiarlo o borrarlo allí. La nota del cielo puede cambiar; mírala antes de salir.')}</p>
  </div>`);
  $('#avI').onclick = () => {
    const nombre = `menorca-live-${modo}.ics`, blob = new Blob([archivoICS(d)], { type: 'text/calendar' });
    // En iPhone, abrir el archivo directamente saca «Añadir al calendario»; en el resto se descarga
    if (ios) { location.href = URL.createObjectURL(blob); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    A.toast(t('Abre el archivo descargado para añadirlo al calendario'), 3500);
  };
}

// Para la ficha de mirador (cristal.js): hora del sol y aviso con la ruta ya calculada
window.eventoSol = evento;
window.avisarSalida = async (p, modo) => {
  const ev = evento(p, modo), r = await rutaA(origen, p), salida = new Date(ev.objetivo - (r.coche + r.pie + MARGEN) * 60000);
  // Si ya no da tiempo a la golden hour, un aviso no sirve: se enseña el plan con las alternativas
  if (salida < new Date()) { A.toast(t('Para la golden hour ya no llegas'), 3500); return planear({ ...p, modo }); }
  verAviso(p, modo, { salida, desde: origen.nombre });
};

/* --- el panel --- */
let modoPlan = null, token = 0, rutaAviso = null;
const slug = s => s.toLowerCase().normalize('NFD').replace(/^(playa|platja|faro|far) de /, '').replace(/[^a-z]/g, '');
const tagsDe = p => p.tags || [...new Set([slug(p.nombre), slug(PUEBLOS.slice().sort((a, b) => distKm(p, a) - distKm(p, b))[0].nombre), FICHA.etiqueta])];

window.planear = async function (p) {
  modoPlan = p.modo || (p.mira === 'ambos' ? (modoPlan || A.S.modo) : p.mira);
  const yo = ++token, box = $('#zonaInfo');
  A.pararVideos(box);
  $('#sheet').classList.remove('min');
  fijarSol(p, modoPlan); capaFicha.clearLayers();
  const ev = evento(p, modoPlan), dia = ev.dia ? t('mañana') : t('hoy'), n = window.notaPrevista ? notaPrevista(p, ev.sol, modoPlan) : A.wx ? A.notaEn(A.wx.hourly, ev.sol) : null;
  const rapidos = RAPIDOS.map(nm => PUEBLOS.find(x => x.nombre === nm));
  box.innerHTML = `<div class="plan">
    <button class="back" id="pBack">← ${t('Volver')}</button>
    <h2>${esc(p.nombre)}</h2><p class="note" style="margin:4px 0 0">${esc(t(p.nota || ''))}</p>
    ${solDesde(p, modoPlan)}
    <div class="when">
      <div><span>${modoPlan === 'atardecer' ? t('Puesta de sol') : t('Salida del sol')} ${dia}</span><b>${hm(ev.sol)}</b></div>
      <div><span>Golden hour</span><b>${hm(ev.gIni)}–${hm(ev.gFin)}</b></div>
      <div><span>${t('Dirección del sol')}</span><b>${Math.round(ev.rumbo)}° ${puntoCard(ev.rumbo)}</b></div>
      <div><span>${t('Previsión del cielo')}</span><b style="color:${n == null ? 'inherit' : A.colNota(n)}">${n == null ? '–' : n + '/100'}</b></div>
    </div>
    <button class="btn" id="pFoto">${ICO('camera')} ${t('Comparte tu foto con la previsión')}</button>
    <button class="btn alt" id="pAviso">${ICO('bell')} ${t('Avisarme para salir')}</button>
    <p class="note">${ev.extra[0]}: ${hm(ev.extra[1])}. ${t('En el mapa, la línea amarilla marca por dónde sale el sol y la naranja por dónde se pone.')}</p>
    <div class="sec"><h3>${t('Salgo desde')}</h3></div>
    <div class="desde">${rapidos.map(x => `<button data-o="${PUEBLOS.indexOf(x)}" class="${!origen.gps && origen.nombre === x.nombre ? 'on' : ''}">${esc(x.nombre)}</button>`).join('')}<button data-o="gps" class="${origen.gps ? 'on' : ''}">${ICO('navigation')} ${t('Aquí')}</button>
      <select id="pFrom" aria-label="${t('Otro pueblo')}"><option value="">${t('Otro pueblo')}…</option>${PUEBLOS.map((x, i) => RAPIDOS.includes(x.nombre) ? '' : `<option value="${i}" ${!origen.gps && origen.nombre === x.nombre ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></div>
    <div id="pRuta"><p class="note">${t('Calculando la ruta…')}</p></div>
    <div class="sec"><h3>${t('Últimas fotos en Instagram')}</h3></div>
    <div class="igs">${tagsDe(p).map(x => `<a href="https://www.instagram.com/explore/tags/${encodeURIComponent(x)}/" target="_blank" rel="noopener">#${esc(x)}</a>`).join('')}</div>
    <p class="note">${t('Se abre Instagram con las publicaciones más recientes de ese hashtag.')}</p>
    <div class="sec"><h3>${t('Otras opciones')}</h3><small id="pAltHint"></small></div>
    <div class="list" id="pAlt"><p class="note">${t('Buscando alternativas…')}</p></div>
  </div>`;
  $('#pFoto').onclick = () => window.compartirFoto && compartirFoto(p, modoPlan);
  rutaAviso = null;
  $('#pAviso').onclick = () => verAviso(p, modoPlan, rutaAviso);
  $('#pBack').onclick = () => { capa.clearLayers(); A.pintarZona(); };
  box.querySelectorAll('[data-pm]').forEach(b => b.onclick = () => { modoPlan = b.dataset.pm; planear({ ...p, modo: b.dataset.pm }); });
  box.querySelectorAll('[data-o]').forEach(b => b.onclick = async () => {
    if (b.dataset.o === 'gps') { if (!(await usarGPS())) return; } else { origen = { ...PUEBLOS[+b.dataset.o] }; guardarOrigen(); }
    planear(p);
  });
  $('#pFrom').onchange = e => { if (e.target.value === '') return; origen = { ...PUEBLOS[+e.target.value] }; guardarOrigen(); planear(p); };

  capa.clearLayers();
  const ev2 = dibujarSol(p, ev, modoPlan);
  L.marker([p.lat, p.lon], { icon: icoD }).addTo(capa);

  const r = await rutaA(origen, p); if (yo !== token) return;
  const dest = r.park || p;
  const salida = new Date(ev.objetivo - (r.coche + r.pie + MARGEN) * 60000), llegada = new Date(Date.now() + (r.coche + r.pie) * 60000);
  const tarde = salida < new Date(), llegaSol = llegada < ev.sol;
  rutaAviso = { salida, tarde, desde: origen.nombre };
  L.marker([origen.lat, origen.lon], { icon: icoO }).addTo(capa);
  if (r.linea) L.polyline(r.linea, { color: '#2f9bd1', weight: 5, opacity: .9 }).addTo(capa);
  if (r.park) L.polyline([[r.park.lat, r.park.lon], [p.lat, p.lon]], { color: '#fff', weight: 3, dashArray: '2 7', interactive: false }).addTo(capa);
  map.fitBounds(L.latLngBounds([[origen.lat, origen.lon], [p.lat, p.lon], AS.destino(p.lat, p.lon, ev.rumbo, 4), AS.destino(p.lat, p.lon, ev2.rumbo, 3)]), { paddingTopLeft: [30, 70], paddingBottomRight: [30, Math.round(innerHeight * .55)], maxZoom: 14 });
  $('#pRuta').innerHTML = `
    <div class="big ${tarde ? 'late' : ''}">${tarde
      ? (llegaSol ? `<span>${t('Para la golden hour ya no llegas')}</span><b>${t('Si sales ya, llegas a las')} ${hm(llegada)}</b><span>${modoPlan === 'atardecer' ? t('El sol se pone a las') : t('El sol sale a las')} ${hm(ev.sol)}: ${t('lo verás por los pelos.')}</span>`
                  : `<span>${t('No llegas a tiempo')}</span><b>${t('Llegarías a las')} ${hm(llegada)}</b><span>${t('Mira abajo las opciones más cercanas.')}</span>`)
      : `<span>${t('Para llegar a la golden hour')} ${dia}</span><b>${t('Sal antes de las')} ${hm(salida)}</b><span>${t('Llegas a las')} ${hm(new Date(ev.objetivo - MARGEN * 60000))}, ${MARGEN} min ${t('de margen')}.</span>`}</div>
    <div class="trip"><span>${ICO('car')} ${fmtMin(r.coche)} · ${r.km.toFixed(1)} km</span>${r.pie ? `<span>${ICO('person-standing')} ${fmtMin(r.pie)} ${t('andando')} (~${Math.round(r.pieM * 1.3)} m)</span>` : `<span>${ICO('person-standing')} ${t('Se llega casi en coche')}</span>`}<span>${t('Desde')} ${esc(origen.nombre)}</span></div>
    <p class="note">${r.aprox ? t('Sin conexión con el servicio de rutas: tiempo estimado en línea recta.') : r.park ? t('Tiempo en coche sin tráfico hasta el aparcamiento, y desde allí a pie.') : t('Tiempo en coche sin tráfico (OpenStreetMap). El tramo a pie va desde la carretera más cercana.')}</p>
    <a class="btn alt" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&origin=${origen.lat},${origen.lon}&destination=${dest.lat},${dest.lon}&travelmode=driving">${t('Cómo llegar (Google Maps)')}</a>`;

  const cands = MIRA.filter(m => m !== p && (m.mira === modoPlan || m.mira === 'ambos'));
  const tb = await tabla(origen, cands); if (yo !== token) return;
  const alts = cands.map((m, i) => { const e = evento(m, modoPlan), mins = tb[i].coche + tb[i].pie; return { m, e, mins, sal: new Date(e.objetivo - (mins + MARGEN) * 60000), lleg: new Date(Date.now() + mins * 60000), ...tb[i] }; })
    .map(a => ({ ...a, golden: a.sal >= new Date(), sol: a.lleg < a.e.sol }))
    .sort((a, b) => (b.golden - a.golden) || (b.sol - a.sol) || (a.mins - b.mins)).slice(0, 5);
  $('#pAltHint').textContent = `${t('desde')} ${origen.nombre}`;
  $('#pAlt').innerHTML = alts.map(a => `<div class="row" data-plan="${MIRA.indexOf(a.m)}" style="cursor:pointer"><span class="dot" style="background:${a.golden ? '#2a9a5c' : a.sol ? '#e8a33b' : '#d0533f'}"></span><div><b>${esc(a.m.nombre)}</b><span>${ICO('car')} ${fmtMin(a.coche)}${a.pie ? ` + ${ICO('person-standing')} ${fmtMin(a.pie)}` : ''}</span></div><div class="r">${a.golden ? `<span class="ok">${t('Sal a las')} ${hm(a.sal)}</span>` : a.sol ? `<span>${t('Llegas')} ${hm(a.lleg)}</span>` : `<span class="bad">${t('No llegas')}</span>`}<br><span style="color:var(--soft)">${t('Sol')} ${hm(a.e.sol)}</span></div></div>`).join('');
};
}
