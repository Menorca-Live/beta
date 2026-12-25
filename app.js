{
const $ = s => document.querySelector(s);
// Imágenes que fallan: <img data-quitar> se quita; <img data-quitar="padre"> quita también su contenedor (sin onerror en el HTML, por la CSP)
document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && i.hasAttribute('data-quitar')) (i.dataset.quitar === 'padre' ? i.parentNode : i).remove(); }, true);
const t = window.t, LANG = window.LANG;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Enlaces que vienen de fuera (bots, Instagram, OpenStreetMap, My Maps): solo http(s), nunca javascript: ni data:. Devuelve '' si no vale.
const web = u => /^https?:\/\/[^\s"'<>]+$/i.test(String(u || '').trim()) ? esc(String(u).trim()) : '';
const ZONAS = FICHA.subzonas, CAMS = FICHA.camaras, MIRA = FICHA.miradores, PLAYAS = FICHA.playas, AS = window.ASTRO;
const zonaDe = id => ZONAS.find(z => z.id === id) || (id ? { id, nombre: '', color: '#2f7dd1', centro: FICHA.centro, zoom: 12 } : undefined);   // 'interior' en las zonas sin subzonas
const S = { zona: null, modo: 'atardecer', dia: 0, wx: null, mar: null, windy: false, puntos: null };
const hm = d => d ? d.toLocaleTimeString(LANG, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: FICHA.tz }) : '–';

function toast(x, ms = 2600) { const el = $('#toast'); el.textContent = x; el.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => el.style.display = 'none', ms); }

/* ---------- viento: nombres y flecha (apunta hacia donde va el viento) ---------- */
const VIENTOS = FICHA.id === 'menorca' ? FICHA.vientos : FICHA.vientos.map(x => t(x));
const CARD = { es: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'], ca: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'], fr: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'], it: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'], en: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], de: ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'] }[LANG];
const sector = d => Math.round(((d % 360) + 360) % 360 / 45) % 8;
const flecha = (d, c = 'currentColor') => `<svg class="fl" viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${Math.round(d + 180)}deg)"><path d="M12 2l6 18-6-4.5L6 20z" fill="${c}"/></svg>`;
const viento = (d, v) => `${flecha(d)} ${VIENTOS[sector(d)]} (${CARD[sector(d)]})${v != null ? ' ' + Math.round(v) + ' km/h' : ''}`;

/* ---------- navegación ---------- */
function ir(v) {
  document.querySelectorAll('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + v));
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  if (v === 'mapa') setTimeout(() => map.invalidateSize(), 50);
  if (v === 'camaras') pintarCamaras(); else pararVideos($('#camGrid'));
  if (v === 'tiempo' && !S.windy) $('#windyOn').onclick = () => { S.windy = true; $('#windyOn').parentNode.remove(); $('#windy').hidden = false; const [la, lo] = FICHA.centro; $('#windy').src = `https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=mm&metricTemp=%C2%B0C&metricWind=km%2Fh&zoom=9&overlay=wind&product=ecmwf&level=surface&lat=${la}&lon=${lo}&detailLat=${la}&detailLon=${lo}&marker=true&lang=` + LANG; }
  if (v === 'tiempo') dibujar48();
  if (v === 'sol' && window.pintarNoche) pintarNoche();
  if (v === 'galeria' && window.pintarGaleria) pintarGaleria();
  if (v === 'planes' && window.pintarPlanes) pintarPlanes();
}
$('#nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) ir(b.dataset.v); });

/* ---------- vídeo en directo ---------- */
// hls.js (la librería para ver los directos) solo se descarga la primera vez que se abre una cámara
let hlsLib = null;
const cargarHls = () => hlsLib || (hlsLib = new Promise(ok => {
  const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.13/hls.min.js'; s.integrity = 'sha512-bqtMkEqGSOPPb8qbYSd9gHwR7C5mgmN+Z5Uaquvhana/U9H3zppGvlLV9HOdM7eYHF/GzzhS1lOGzCMhUvYcjQ=='; s.crossOrigin = 'anonymous'; s.referrerPolicy = 'no-referrer';
  s.onload = ok; s.onerror = () => { hlsLib = null; ok(); }; document.head.append(s);
}));
async function ponerHls(video, url, onFail) {
  video.muted = true; video.playsInline = true; video.autoplay = true; video.setAttribute('playsinline', '');
  if (!window.Hls && (window.MediaSource || window.ManagedMediaSource)) { await cargarHls(); if (!video.isConnected) return; }
  if (window.Hls && Hls.isSupported()) {
    const h = new Hls({ maxBufferLength: 8, liveSyncDurationCount: 2 });
    h.on(Hls.Events.ERROR, (e, d) => { if (d.fatal) { h.destroy(); video._hls = null; onFail && onFail(); } });
    h.loadSource(url); h.attachMedia(video); video._hls = h;
  } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = url; video.onerror = () => onFail && onFail();
  } else { onFail && onFail(); return; }
  video.play().catch(() => {});
}
function pararVideos(root) { if (!root) return; root.querySelectorAll('.cam').forEach(el => clearInterval(el._timer)); root.querySelectorAll('video').forEach(v => { v._hls && v._hls.destroy(); v._hls = null; v.removeAttribute('src'); v.load(); }); }

const ola = '<svg class="wave" viewBox="0 0 200 60" preserveAspectRatio="none"><path d="M0 30q25-14 50 0t50 0 50 0 50 0v30H0z" fill="#fff"/></svg>';
function tileCam(c) {
  return `<button class="cam" data-cam="${CAMS.indexOf(c)}" aria-label="${esc(c.nombre)}">${ola}<span class="live">${t('EN DIRECTO')}</span><span class="src">${c.fuente.startsWith('Avista') ? 'Avista' : 'Visiona'}</span><span class="lbl">${esc(c.nombre)}</span></button>`;
}
function hidratar(root) {
  const io = new IntersectionObserver(ents => ents.forEach(en => {
    const el = en.target, c = CAMS[el.dataset.cam];
    if (en.isIntersecting && !el._on) {
      el._on = true;
      if (c.img) { const im = new Image(); im.alt = ''; im.src = c.img + '?t=' + Date.now(); im.onerror = () => im.remove(); el.prepend(im); el._timer = setInterval(() => im.src = c.img + '?t=' + Date.now(), 60000); }
      else { const v = document.createElement('video'); el.prepend(v); ponerHls(v, c.hls, () => { v.remove(); el.querySelector('.live').textContent = t('TOCA PARA VER'); }); }
    } else if (!en.isIntersecting && el._on) {
      el._on = false; clearInterval(el._timer); pararVideos(el); el.querySelectorAll('img,video').forEach(x => x.remove());
    }
  }), { rootMargin: '80px' });
  root._io && root._io.disconnect(); root._io = io;
  root.querySelectorAll('.cam[data-cam]').forEach(el => io.observe(el));
}
document.addEventListener('click', e => { const b = e.target.closest('[data-cam]'); if (b) abrirCam(CAMS[b.dataset.cam]); });
function abrirCam(c) {
  $('#mTitle').textContent = c.nombre;
  const body = $('#mBody'); pararVideos(body);
  body.innerHTML = '<video controls></video>';
  ponerHls(body.querySelector('video'), c.hls, () => { body.innerHTML = c.img ? `<img src="${esc(c.img)}?t=${Date.now()}" alt="${esc(c.nombre)}">` : `<p style="color:#fff">${t('El directo no se puede cargar aquí.')}</p>`; });
  credito(`${t('Imagen')}: <a href="${web(c.web) || '#'}" target="_blank" rel="noopener">${esc(c.fuente)}</a>`);
  $('#modal').classList.add('on');
}
function credito(html) { let cr = $('#modal .credit'); if (!cr) { cr = document.createElement('div'); cr.className = 'credit'; $('#modal').append(cr); } cr.innerHTML = html; }
function abrirModal(titulo, html) { $('#mTitle').textContent = titulo; pararVideos($('#mBody')); $('#mBody').innerHTML = html; credito(''); $('#modal').classList.add('on'); }
$('#mClose').onclick = () => { pararVideos($('#mBody')); $('#mBody').innerHTML = ''; $('#modal').classList.remove('on'); };

/* ---------- mapa ---------- */
const map = L.map('map', { zoomControl: false, zoomSnap: .25 });
const verIsla = () => map.fitBounds(FICHA.vista, ENTORNO.margen ? ENTORNO.margen() : { paddingTopLeft: [4, 60], paddingBottomRight: [4, 130] });
verIsla();
const satelite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 18, className: 'sat', attribution: 'Imágenes © Esri' }).addTo(map);
const callejero = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>' });
// Fondo del mapa: se elige en el panel de Capas (capas.js)
const capasCtl = { fondo(sat) { if (sat) { map.removeLayer(callejero); satelite.addTo(map); } else { map.removeLayer(satelite); callejero.addTo(map); } }, sat: () => map.hasLayer(satelite) };
const icoCam = col => L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 30], html: `<div class="pin" style="background:${col}"><svg viewBox="0 0 24 24" fill="#fff"><path d="M4 7h11v10H4zM15 10l5-3v10l-5-3z"/></svg></div>` });
const icoSol = L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 30], html: '<div class="pin pinSol" style="background:#ff7a59"><svg viewBox="0 0 24 24" fill="#fff"><circle cx="12" cy="14" r="5"/><path d="M2 20h20v2H2z"/></svg></div>' });
const capaCams = L.layerGroup().addTo(map), capaSol = L.layerGroup().addTo(map), capaFotos = L.layerGroup().addTo(map);
CAMS.forEach(c => L.marker([c.lat, c.lon], { icon: icoCam(zonaDe(c.zona).color), title: c.nombre }).on('click', () => abrirCam(c)).addTo(capaCams));
MIRA.forEach(m => L.marker([m.lat, m.lon], { icon: icoSol, title: m.nombre }).on('click', () => window.planear && planear({ ...m, modo: alternarSol(m, m.mira === 'amanecer' ? 'amanecer' : 'atardecer') })).addTo(capaSol));

// Zonas: un solo botón («Toda la isla ▾») que abre la lista
$('#chips').innerHTML = `<button id="zonaBtn" aria-haspopup="true">${ICO('map-pin')}<span></span>${ICO('chevron-down', 'chev')}</button><div id="zonaMenu">`
  + `<button class="chip on" data-z="">${t(FICHA.textos.todo)}</button>` + ZONAS.map(z => `<button class="chip" data-z="${z.id}"><i style="background:${z.color}"></i>${t(z.nombre)}</button>`).join('') + '</div>';
function marcarZona(z) {
  document.querySelectorAll('#zonaMenu .chip').forEach(x => x.classList.toggle('on', (x.dataset.z || null) === (z || null)));
  const zz = z && zonaDe(z); $('#zonaBtn span').innerHTML = zz ? `<i style="background:${zz.color}"></i>${t(zz.nombre)}` : t(FICHA.textos.todo);
  $('#chips').classList.remove('abierto');
}
marcarZona(null);
if (!ZONAS.length) $('#chips').hidden = true;
$('#chips').addEventListener('click', e => {
  if (e.target.closest('#zonaBtn')) { $('#chips').classList.toggle('abierto'); return; }
  const b = e.target.closest('.chip'); if (!b) return;
  marcarZona(b.dataset.z); elegirZona(b.dataset.z || null);
});
map.on('click', () => $('#chips').classList.remove('abierto'));
// Panel de abajo: la pestaña dice "Ver más" / "Ocultar" y la flecha bota hasta que la persona lo abre una vez
const sheet = $('#sheet'), grab = $('#grab');
let visto = false; try { visto = !!localStorage.getItem('panel-visto'); } catch {}
if (visto) grab.classList.remove('nuevo');
function marcarGrab() {
  const min = sheet.classList.contains('min');
  grab.setAttribute('aria-expanded', String(!min));
  grab.querySelector('b').textContent = min ? t('Ver más: zonas, playas y planes') : t('Ocultar');
  if (!min && !visto) { visto = true; grab.classList.remove('nuevo'); try { localStorage.setItem('panel-visto', '1'); } catch {} }
}
new MutationObserver(marcarGrab).observe(sheet, { attributes: true, attributeFilter: ['class'] });
marcarGrab();
grab.onclick = () => sheet.classList.toggle('min');
// En el móvil también se abre deslizando hacia arriba desde la parte visible del panel
let y0 = null;
sheet.addEventListener('touchstart', e => { y0 = sheet.classList.contains('min') || sheet.scrollTop === 0 ? e.touches[0].clientY : null; }, { passive: true });
sheet.addEventListener('touchend', e => {
  if (y0 == null) return; const dy = e.changedTouches[0].clientY - y0; y0 = null;
  if (dy < -40) sheet.classList.remove('min'); else if (dy > 60 && sheet.scrollTop === 0) sheet.classList.add('min');
}, { passive: true });

function elegirZona(id) {
  S.zona = id;
  const z = zonaDe(id);
  if (z) map.flyTo(ENTORNO.centro ? ENTORNO.centro(map, z) : [z.centro[0] - .05, z.centro[1]], z.zoom - 1, { duration: .8 }); else verIsla();
  pintarZona();
  $('#sheet').classList.toggle('min', !id);
}
const nombreMira = m => m.mira === 'ambos' ? t('Los dos') : m.mira === 'amanecer' ? t('Amanecer') : t('Atardecer');
function pintarZona() {
  const box = $('#zonaInfo'); pararVideos(box);
  window.limpiarPlan && limpiarPlan();
  if (!S.zona && !ZONAS.length) {
    // Zona sin costa: en vez de elegir norte o sur, la lista de miradores
    box.innerHTML = `<div class="sec"><h3>${t('Para el sol')}</h3><small>${t('Toca para ver cuánto tardas')}</small></div><div class="list">${MIRA.map((m, i) => `<div class="row" data-plan="${i}" style="cursor:pointer"><span class="dot" style="background:#ff7a59"></span><div><b>${esc(m.nombre)}</b><span>${esc(t(m.nota))}${m.alt ? ` · ${m.alt} m` : ''}</span></div></div>`).join('')}</div>${invitaFotos()}`; return;
  }
  if (!S.zona) { box.innerHTML = `<p class="note">${t('Elige una zona arriba para ver sus cámaras en directo, sus playas y dónde ver el sol. Toca un mirador o cualquier punto del mapa para saber cuánto tardas.')}</p>${invitaFotos()}`; return; }
  const z = zonaDe(S.zona), cams = CAMS.filter(c => c.zona === S.zona), mir = MIRA.filter(m => m.zona === S.zona), pl = PLAYAS.filter(p => p.zona === S.zona);
  const fotos = todasFotos().filter(f => f.zona === S.zona);
  box.innerHTML = `
    ${cams.length || FICHA.camaras.length ? `<div class="sec"><h3>${t('Cámaras')} · ${t(z.nombre)}</h3><small>${cams.length} ${t('en directo')}</small></div>
    <div class="grid">${cams.map(tileCam).join('')}</div>` : ''}
    ${pl.length ? `<div class="sec"><h3>${t('Playas hoy')}</h3><small>${t('según el viento')}</small></div><div class="list">${pl.map(filaPlaya).join('')}</div>` : ''}
    ${mir.length ? `<div class="sec"><h3>${t('Para el sol')}</h3><small>${t('Toca para ver cuánto tardas')}</small></div><div class="list">${mir.map(m => `<div class="row" data-plan="${MIRA.indexOf(m)}" style="cursor:pointer"><span class="dot" style="background:#ff7a59"></span><div><b>${esc(m.nombre)}</b><span>${esc(t(m.nota))}</span></div><div class="r">${nombreMira(m)}</div></div>`).join('')}</div>` : ''}
    ${fotos.length ? `<div class="sec"><h3>${t('Fotos')}</h3><small>#${HASHTAG}</small></div><div class="grid">${fotos.map(f => `<button class="cam" data-foto="${esc(f.id)}"><img src="${esc(f.src)}" alt=""><span class="lbl">${esc(f.titulo)}${autorDe(f) ? `<br><small>${ICO('camera')} @${esc(autorDe(f))}</small>` : ''}</span></button>`).join('')}</div>` : ''}
    ${invitaFotos()}`;
  hidratar(box);
}

/* ---------- viento y playas ---------- */
const ABRE = { N: 0, E: 90, S: 180, W: 270 };
const dif = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
function estadoPlaya(p) {
  const w = vientoAhora(); if (!w) return ['–', ''];
  if (conOlas()) return [t('Con olas'), ''];
  if (w.v < 12) return [t('Calma'), 'ok'];
  const d = dif(w.d, FICHA.rumbo(p));
  return d <= 60 ? [t('Viento de cara'), 'bad'] : d >= 110 ? [t('Resguardada'), 'ok'] : [t('Viento lateral'), ''];
}
function filaPlaya(p) { const [x, k] = estadoPlaya(p); return `<div class="row"><span class="dot" style="background:${zonaDe(p.zona).color}"></span><div><b>${esc(p.nombre)}</b><span>${t('Abierta al')} ${CARD[sector(FICHA.rumbo(p))]}</span></div><div class="r ${k}">${x}</div></div>`; }
const clave = d => FICHA.local(d).slice(0, 13) + ':00';   // en la hora de la zona, como la previsión
function hAhora() { return S.wx ? S.wx.hourly.time.indexOf(clave(new Date())) : -1; }
function vientoAhora() { const i = hAhora(); if (i < 0) return null; const h = S.wx.hourly; return { v: h.wind_speed_10m[i], r: h.wind_gusts_10m[i], d: h.wind_direction_10m[i], t: h.temperature_2m[i] }; }
function marAhora() { if (!S.mar) return {}; const i = S.mar.hourly.time.indexOf(clave(new Date())); if (i < 0) return {}; return { ola: S.mar.hourly.wave_height[i], agua: S.mar.hourly.sea_surface_temperature[i] }; }
// En el Cantábrico, el Atlántico o Canarias puede haber mar de fondo sin viento: ahí no se dice «calma». En Menorca se mira solo el viento, como siempre
const conOlas = () => FICHA.id !== 'menorca' && (marAhora().ola ?? 0) >= 1;
function pintarConsejo() {
  const w = vientoAhora(); if (!w) return;
  const lados = ['S', 'E', 'N', 'W'].filter(k => FICHA.costaZona[k]); if (!lados.length) return consejoInterior(w);
  const mejor = lados.sort((a, b) => dif(w.d, ABRE[b]) - dif(w.d, ABRE[a]))[0];
  const zm = FICHA.costaZona[mejor];
  const m = marAhora(), calma = w.v < 12;
  $('#tip').innerHTML = `<div class="arrow">${flecha(w.d, '#fff')}</div>
    <div><h2>${conOlas() ? t('Mar con olas: cuidado al bañarte') : calma ? t(FICHA.textos.calma) : t('Hoy, mejor en el ' + zm)}</h2><p>${viento(w.d, w.v)}, ${t('rachas')} ${Math.round(w.r)}${m.ola != null ? ` · ${t('olas')} ${m.ola.toFixed(1)} m` : ''}${m.agua != null ? ` · ${t('agua')} ${Math.round(m.agua)}°` : ''}</p></div>`;
  $('#tip').onclick = () => { if (!calma) { marcarZona(zm); elegirZona(zm); } else $('#sheet').classList.toggle('min'); };
  $('#now').innerHTML = `<b>${Math.round(w.t)}°</b>${m.agua != null ? ` <span class="agua">${t('agua')} ${Math.round(m.agua)}°</span>` : ''}<br>${flecha(w.d)} ${CARD[sector(w.d)]} ${Math.round(w.v)} km/h`;
}

// Sin mar no hay costa resguardada: el consejo va de lluvia, viento en altura, calor y hielo
function consejoInterior(w) {
  const d = S.wx.daily, i = Math.max(0, hAhora()), h = S.wx.hourly, lluvia = Math.max(...h.precipitation_probability.slice(i, i + 6).map(x => x ?? 0));
  const [ico, txt] = lluvia >= 60 ? ['cloud-rain', 'Hoy, mejor bajo techo'] : w.r >= 55 || w.v >= 35 ? ['wind', 'Mucho viento: evita cumbres y crestas'] : d.temperature_2m_max[0] >= 34 ? ['sun', 'Mucho calor: sal temprano y busca sombra'] : w.t <= 1 ? ['triangle-alert', 'Puede haber hielo: cuidado en carreteras y sendas'] : ['footprints', 'Buen día para salir'];
  $('#tip').innerHTML = `<div class="arrow">${ICO(ico)}</div><div><h2>${t(txt)}</h2><p>${Math.round(w.t)}° · ${viento(w.d, w.v)}, ${t('rachas')} ${Math.round(w.r)} · ${t('lluvia')} ${lluvia}%</p></div>`;
  $('#tip').onclick = () => ir('planes');
  $('#now').innerHTML = `<b>${Math.round(w.t)}°</b><br>${flecha(w.d)} ${CARD[sector(w.d)]} ${Math.round(w.v)} km/h`;
}

/* ---------- fotos propias ---------- */
let modoFoto = false, posFoto = null;
function misFotos() { try { return JSON.parse(localStorage.getItem(FICHA.llave('mis-fotos')) || '[]'); } catch { return []; } }
function todasFotos() { return [...FICHA.fotos.map((f, i) => ({ ...f, id: 'd' + i, src: f.archivo })), ...misFotos()]; }
function zonaCercana(lat, lon) { return !ZONAS.length ? 'interior' : ZONAS.slice().sort((a, b) => (a.centro[0] - lat) ** 2 + (a.centro[1] - lon) ** 2 - ((b.centro[0] - lat) ** 2 + (b.centro[1] - lon) ** 2))[0].id; }
// Fotos de la comunidad (#menorcalive): siempre con el crédito del autor y enlace a su publicación
const HASHTAG = 'menorcalive', IG = 'https://www.instagram.com/';
const autorDe = f => (f.autor || '').replace(/^@/, '');
function verFoto(f) {
  const a = autorDe(f);
  abrirModal(f.titulo, `<img src="${esc(f.src)}" alt="${esc(f.titulo)}">${a ? `<p class="credito">${ICO('camera')} <a href="${IG}${encodeURIComponent(a)}/" target="_blank" rel="noopener">@${esc(a)}</a>${web(f.post) ? ` · <a href="${web(f.post)}" target="_blank" rel="noopener">${t('Ver en Instagram')} ↗</a>` : ''}</p>` : ''}${/^u/.test(f.id || '') ? `<button class="btn alt" data-quitar="${esc(f.id)}" style="max-width:420px">${ICO('trash-2')} ${t('Quitar del mapa')}</button><small class="credito">${t('Esta foto solo se ve en tu móvil.')}</small>` : ''}`);
  const q = document.querySelector('[data-quitar]'); if (q) q.onclick = () => quitarFoto(q.dataset.quitar);
}
const invitaFotos = () => FICHA.id !== 'menorca' ? '' : `<div class="invita"><b>${t('¿Tienes una foto bonita de Menorca?')}</b>
  <span>${t('Súbela a Instagram con #menorcalive. Las mejores salen en el mapa, con tu nombre.')}</span>
  <a class="btn" href="${IG}explore/tags/${HASHTAG}/" target="_blank" rel="noopener">${t('Ver')} #${HASHTAG}</a></div>`;
function pintarFotos() {
  capaFotos.clearLayers();
  todasFotos().forEach(f => L.marker([f.lat, f.lon], { icon: L.divIcon({ className: '', iconSize: [42, 42], html: `<div class="ph" style="background-image:url('${f.src.replace(/'/g, '%27')}')"></div>` }) })
    .on('click', () => verFoto(f)).addTo(capaFotos));
}
document.addEventListener('click', e => { const b = e.target.closest('[data-foto]'); if (b) { const f = todasFotos().find(x => x.id === b.dataset.foto); f && verFoto(f); } });
// Añadir fotos: se pueden elegir varias. Si la foto guarda dónde se hizo (GPS en los datos EXIF) y es de la zona,
// se coloca sola. Las que no lo traen se colocan tocando el mapa, una a una.
// Las fotos se quedan en este móvil (no se suben a ningún sitio).
function leerExif(buf) {
  const v = new DataView(buf); if (v.getUint16(0) !== 0xFFD8) return {};
  let o = 2;
  while (o + 4 < v.byteLength) {
    const m = v.getUint16(o), len = v.getUint16(o + 2);
    if (m === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) { // "Exif"
      const T = o + 10, le = v.getUint16(T) === 0x4949, u16 = p => v.getUint16(T + p, le), u32 = p => v.getUint32(T + p, le);
      const ifd = p => { const r = {}; if (T + p + 2 > v.byteLength) return r; const n = u16(p); for (let i = 0; i < n; i++) { const e = p + 2 + i * 12; if (T + e + 12 > v.byteLength) break; r[u16(e)] = { tipo: u16(e + 2), n: u32(e + 4), off: e + 8 }; } return r; };
      const valor = x => x.tipo === 2 || x.tipo === 1 ? u32(x.off) : x.tipo === 3 ? u16(x.off) : u32(x.off);
      const racs = x => { const p = u32(x.off), r = []; for (let i = 0; i < x.n; i++) r.push(u32(p + i * 8) / (u32(p + i * 8 + 4) || 1)); return r; };
      const texto = x => { const p = x.n > 4 ? u32(x.off) : x.off; let s = ''; for (let i = 0; i < x.n - 1; i++) s += String.fromCharCode(v.getUint8(T + p + i)); return s; };
      const r = {}, i0 = ifd(u32(4));
      try {
        if (i0[0x8769]) { const ex = ifd(valor(i0[0x8769])); if (ex[0x9003]) r.fecha = texto(ex[0x9003]); }
        if (i0[0x8825]) {
          const g = ifd(valor(i0[0x8825]));
          if (g[2] && g[4]) {
            const gr = a => a[0] + a[1] / 60 + a[2] / 3600, ref = x => x ? String.fromCharCode(v.getUint8(T + x.off)) : '';
            r.lat = gr(racs(g[2])) * (ref(g[1]) === 'S' ? -1 : 1); r.lon = gr(racs(g[4])) * (ref(g[3]) === 'W' ? -1 : 1);
          }
        }
      } catch {}
      return r;
    }
    if (m === 0xFFDA || (m & 0xFF00) !== 0xFF00) break;
    o += 2 + len;
  }
  return {};
}
const fechaExif = s => { const m = /^(\d{4}):(\d\d):(\d\d)/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString(LANG, { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
async function guardarFoto(file, lat, lon, titulo) {
  let img; try { img = await createImageBitmap(file); } catch { toast(t('Esta foto no se puede abrir'), 3000); return null; }
  const k = Math.min(1, 900 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
  cv.width = img.width * k; cv.height = img.height * k; cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  const f = { id: 'u' + Date.now() + Math.random().toString(36).slice(2, 6), titulo, src: cv.toDataURL('image/jpeg', .75), lat, lon, zona: zonaCercana(lat, lon) };
  try { localStorage.setItem(FICHA.llave('mis-fotos'), JSON.stringify([...misFotos(), f])); return true; }
  catch { toast(t('No queda espacio en este móvil para más fotos'), 3500); return false; }
}
let pendientes = [];
// Buscar un sitio por su nombre, aunque esté mal escrito: «favarich» encuentra Favàritx
const plegar = s => ' ' + (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[·'’´`.,()-]/g, ' ')
  .replace(/tx/g, 'ch').replace(/x/g, 'ch').replace(/v/g, 'b').replace(/ll/g, 'l').replace(/([^c])h/g, '$1').replace(/ny/g, 'n').replace(/\s+/g, ' ') + ' ';
const VACIAS = / (cala|cales|platja|platges|playa|playas|faro|far|cap|cabo|de|d|del|des|en|es|sa|ses|s|la|el|los|las|l|torre|mirador) /g;
const nucleo = s => plegar(s).replace(VACIAS, ' ').replace(VACIAS, ' ').trim();
function lev(a, b) {
  const d = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const q = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } }
  return d[b.length];
}
let SITIOS = null;
function sitios() {
  if (SITIOS) return SITIOS;
  const LG = FICHA.lugares || {}, todos = [
    ...MIRA.map(m => [m.nombre, m.lat, m.lon, t('Mirador')]), ...PLAYAS.map(p => [p.nombre, p.lat, p.lon, t('Playa')]),
    ...(LG.playas || []).map(p => [p.n, p.lat, p.lon, t('Playa')]), ...(LG.faros || []).map(p => [p.n, p.lat, p.lon, t('Faro')]),
    ...(LG.monumentos || []).map(p => [p.n, p.lat, p.lon, t('Monumento')]), ...FICHA.pueblos.map(p => [p.nombre, p.lat, p.lon, t('Pueblo')]),
  ], vistos = [];
  // El mismo sitio sale en varias listas (mirador y faro, playa del mapa y de data.js): se queda el primero
  return SITIOS = todos.filter(([n, lat, lon]) => { const k = nucleo(n); if (vistos.some(v => v.k === k && Math.abs(v.lat - lat) + Math.abs(v.lon - lon) < .02)) return false; vistos.push({ k, lat, lon }); return true; })
    .map(([n, lat, lon, tipo]) => ({ n, lat, lon, tipo, pl: plegar(n), nu: nucleo(n) }));
}
function buscarSitio(q) {
  const qp = plegar(q).trim(), qn = nucleo(q) || qp; if (qp.length < 2) return [];
  return sitios().map(s => {
    let p = 0;
    if (s.pl.includes(' ' + qp)) p = 3; else if (s.pl.includes(qp)) p = 2.5;
    else {
      const pal = s.nu.split(' ').concat(s.nu), qs = qn.split(' ');
      p = qs.reduce((a, w) => a + Math.max(...pal.map(x => Math.max(...[x, x.slice(0, Math.max(w.length, 3))].map(c => 1 - lev(w, c) / Math.max(w.length, c.length))))), 0) / qs.length;
      p = p >= .62 ? p * 2 : 0;
    }
    return { ...s, p };
  }).filter(s => s.p > 0).sort((a, b) => b.p - a.p || a.n.length - b.n.length).filter((s, i, r) => s.p >= r[0].p * .8).slice(0, 6);
}
let colocadas = [];
function siguientePendiente() {
  modoFoto = false;
  if (!pendientes.length) {
    if (colocadas.length) { map.fitBounds(L.latLngBounds(colocadas).pad(.3), { maxZoom: 14, paddingBottomRight: [0, 150] }); colocadas = []; }
    return;
  }
  const p = pendientes[0], url = URL.createObjectURL(p.file);
  abrirModal(t('¿Dónde hiciste esta foto?'), `<div class="dondeFoto">
    <img src="${url}" alt="">
    <p>${t('Esta foto no guarda la ubicación. Escribe el sitio y elige:')}</p>
    <input id="dfQ" type="search" autocomplete="off" placeholder="${t('Por ejemplo: Favàritx, Macarella, Ciutadella…')}">
    <div id="dfRes" class="list"></div>
    <button class="btn alt" id="dfMapa">${ICO('map-pin')} ${t('Prefiero tocar en el mapa')}</button>
    <button class="dfSalta" id="dfSalta">${t('Saltar esta foto')}${pendientes.length > 1 ? ` · ${t('quedan')} ${pendientes.length}` : ''}</button>
  </div>`);
  const q = $('#dfQ'), res = $('#dfRes');
  const pintar = () => {
    const r = buscarSitio(q.value);
    res.innerHTML = q.value.trim().length < 2 ? '' : r.length ? r.map((s, i) => `<button class="row" data-s="${i}"><span class="dot" style="background:${zonaDe(zonaCercana(s.lat, s.lon)).color}"></span><div><b>${esc(s.n)}</b><span>${esc(s.tipo)}</span></div></button>`).join('') : `<p class="note">${t('No lo encuentro. Prueba con otro nombre o toca en el mapa.')}</p>`;
    res.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => {
      const s = r[+b.dataset.s]; pendientes.shift(); URL.revokeObjectURL(url);
      const titulo = /^\d/.test(p.titulo) || /^(img|dsc|pxl|photo|foto)/i.test(p.titulo) ? s.n : p.titulo;
      if (await guardarFoto(p.file, s.lat, s.lon, titulo)) { colocadas.push([s.lat, s.lon]); toast(`${t('Foto puesta en')} ${s.n}`); pintarFotos(); if (S.zona) pintarZona(); }
      siguientePendiente();
    });
  };
  q.oninput = pintar; setTimeout(() => q.focus(), 100);
  $('#dfMapa').onclick = () => { $('#mClose').click(); modoFoto = true; toast(t('Toca en el mapa el sitio donde hiciste la foto'), 4000); };
  $('#dfSalta').onclick = () => { pendientes.shift(); URL.revokeObjectURL(url); if (pendientes.length) siguientePendiente(); else { $('#mClose').click(); siguientePendiente(); } };
}
document.addEventListener('click', e => { if (e.target.closest('#addFoto')) { $('#fileIn').click(); } });
map.on('click', async e => {
  if (!modoFoto) { if (window.lugarCerca && lugarCerca(e.latlng)) return; window.planear && planear({ nombre: t('Punto elegido'), lat: e.latlng.lat, lon: e.latlng.lng, mira: 'ambos', nota: 'Punto que has tocado en el mapa' }); return; }
  const p = pendientes.shift();
  modoFoto = false;
  if (p && await guardarFoto(p.file, e.latlng.lat, e.latlng.lng, p.titulo)) { toast(t('Foto añadida al mapa')); pintarFotos(); if (S.zona) pintarZona(); }
  if (pendientes.length) setTimeout(siguientePendiente, 1200);
});
$('#fileIn').onchange = () => { const files = [...$('#fileIn').files]; $('#fileIn').value = ''; ponerFotos(files); };
// Fotos compartidas desde la galería del móvil (Compartir → Menorca live): las deja sw.js en una caché
(async () => {
  const q = new URLSearchParams(location.search); if (!q.has('compartido')) return;
  history.replaceState(null, '', location.pathname);
  const files = [];
  try {
    const c = await caches.open((ENTORNO.beta ? 'beta-' : '') + 'menorca-compartidas');
    for (const k of await c.keys()) {
      const r = await c.match(k); if (!r) continue;
      const b = await r.blob(); files.push(new File([b], decodeURIComponent(r.headers.get('X-Nombre') || 'foto.jpg'), { type: b.type || 'image/jpeg' }));
      await c.delete(k);
    }
  } catch {}
  ir('mapa');
  if (files.length) setTimeout(() => ponerFotos(files), 600); else toast(t('No ha llegado ninguna foto. Prueba con el botón de la foto del mapa.'), 4000);
})();
async function ponerFotos(files) {
  files = files.filter(f => /^image\//.test(f.type || '') && f.size < 40e6).slice(0, 60);   // solo imágenes, de menos de 40 MB y como mucho 60 de golpe
  if (!files.length) return;
  const puestas = []; pendientes = []; colocadas = [];
  for (const file of files) {
    let g = {};
    try { g = leerExif(await file.slice(0, 256 * 1024).arrayBuffer()); } catch {}
    const titulo = fechaExif(g.fecha) || file.name.replace(/\.[^.]+$/, '');
    if (g.lat != null && FICHA.dentro(g)) { const ok = await guardarFoto(file, g.lat, g.lon, titulo); if (ok) puestas.push([g.lat, g.lon]); else if (ok === false) break; }
    else pendientes.push({ file, titulo });
  }
  pintarFotos(); if (S.zona) pintarZona();
  if (puestas.length) {
    map.fitBounds(L.latLngBounds(puestas).pad(.3), { maxZoom: 14, paddingBottomRight: [0, 150] });
    toast(puestas.length === 1 ? t('Foto colocada en el sitio donde la hiciste') : `${puestas.length} ${t('fotos colocadas en el sitio donde las hiciste')}`, 3000);
    if (pendientes.length) setTimeout(siguientePendiente, 3200);
  } else siguientePendiente();
};
// Quitar una foto tuya del mapa
function quitarFoto(id) {
  try { localStorage.setItem(FICHA.llave('mis-fotos'), JSON.stringify(misFotos().filter(f => f.id !== id))); } catch {}
  $('#mClose').click(); pintarFotos(); if (S.zona) pintarZona(); toast(t('Foto quitada del mapa'));
}

/* ---------- cámaras (pestaña) ---------- */
let camZona = 'todas';
$('#camSeg').innerHTML = [['todas', t('Todas')], ...ZONAS.map(z => [z.id, t(z.nombre)])].map(([id, n]) => `<button data-cz="${id}" class="${id === 'todas' ? 'on' : ''}">${n}</button>`).join('');
$('#camSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; camZona = b.dataset.cz; document.querySelectorAll('#camSeg button').forEach(x => x.classList.toggle('on', x === b)); pintarCamaras(); });
function pintarCamaras() { const g = $('#camGrid'); pararVideos(g); g.innerHTML = CAMS.filter(c => camZona === 'todas' || c.zona === camZona).map(tileCam).join(''); hidratar(g); }

/* ---------- sol ---------- */
// Nota del cielo (0-100): medias() y nota() están en tiempo.js, así el bot del widget (scripts/tiempo.mjs) usa el mismo cálculo
const { medias, nota } = window.TIEMPO;
const etiqueta = n => n >= 75 ? t('Espectacular') : n >= 55 ? t('Muy bonito') : n >= 35 ? t('Normalito') : t('Gris');
const colNota = n => n >= 75 ? '#ff5a3c' : n >= 55 ? '#ff9a3c' : n >= 35 ? '#e0b860' : '#8a9aa3';
function notaEn(h, fecha) { return h ? nota(h, h.time.indexOf(clave(new Date(fecha.getTime() + 30 * 60000)))) : null; }
function soles() {
  if (!S.wx) return [];
  const d = S.wx.daily, h = S.wx.hourly;
  return d.time.map((f, i) => {
    const iso = S.modo === 'atardecer' ? d.sunset[i] : d.sunrise[i];
    const hh = +iso.slice(11, 13), mm = +iso.slice(14, 16);
    const k = h.time.indexOf(`${f}T${String(Math.min(23, hh + (mm >= 30 ? 1 : 0))).padStart(2, '0')}:00`);
    const x = k < 0 ? null : medias(h, k);
    return { fecha: f, hora: iso.slice(11, 16), n: nota(h, k), k, low: x ? Math.round(x.low) : 0, alt: x ? Math.round(x.alto) : 0, vis: x && x.vis != null ? Math.round(x.vis / 1000) : null, hum: x && x.hum != null ? Math.round(x.hum) : null };
  });
}
const nomDia = (f, i) => i === 0 ? t('Hoy') : i === 1 ? t('Mañana') : new Date(f + 'T12:00').toLocaleDateString(LANG, { weekday: 'short', day: 'numeric' });
function cielo(n, w = 400, h = 250) {
  const top = n >= 55 ? '#3a2a6a' : '#2a4a6a', mid = colNota(n), sunY = h * .78;
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".75" stop-color="${mid}"/><stop offset="1" stop-color="#ffd27a"/></linearGradient><linearGradient id="se" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d4f6a"/><stop offset="1" stop-color="#0b2a3a"/></linearGradient></defs>
  <rect width="${w}" height="${h}" fill="url(#sk)"/><circle cx="${w * .7}" cy="${sunY}" r="${h * .13}" fill="#ffe3a0"/><rect y="${sunY}" width="${w}" height="${h - sunY}" fill="url(#se)"/>
  ${[0, 1, 2, 3].map(i => `<rect x="${w * .7 - 40 + i * 8}" y="${sunY + 6 + i * 9}" width="${80 - i * 16}" height="3" rx="1.5" fill="#ffe3a0" opacity="${.7 - i * .15}"/>`).join('')}
  <path d="M0 ${sunY}l40-10 30 6 40-16 30 10 20 10z" fill="#0b2a3a" opacity=".9"/></svg>`;
}
// Nota en cada mirador (nubes en su punto exacto) -> mejor sitio
function ranking(modo, diaIdx) {
  if (!S.puntos) return [];
  return MIRA.map((m, i) => ({ m, i })).filter(({ m }) => m.mira === modo || m.mira === 'ambos').map(({ m, i }) => {
    const f = new Date(); f.setDate(f.getDate() + diaIdx);
    const h = AS.horasSol(f, m.lat, m.lon), ev = modo === 'atardecer' ? h.atardecer : h.amanecer;
    return { m, ev, n: notaEn(S.puntos[i].hourly, ev) };
  }).filter(x => x.n != null).sort((a, b) => b.n - a.n);
}
function pintarSol() {
  const lista = soles(); if (!lista.length) return;
  const s = lista[S.dia], rk = ranking(S.modo, S.dia);
  $('#hero').innerHTML = cielo(s.n ?? 0) + `<div class="q">${S.modo === 'atardecer' ? t('Atardecer') : t('Amanecer')} · ${nomDia(s.fecha, S.dia)}</div><div class="t">${s.hora}</div><div class="q">${s.n == null ? t('Sin datos') : `${s.n}/100 · ${etiqueta(s.n)}`}</div><div style="font-size:14px;opacity:.9">${t('Nubes bajas')} ${s.low}% · ${t('nubes altas')} ${s.alt}%${s.vis != null ? ` · ${t('visibilidad')} ${s.vis} km` : ''}${s.hum != null ? ` · ${t('humedad')} ${s.hum}%` : ''}</div>`;
  $('#days').innerHTML = lista.map((d, i) => `<button class="day ${i === S.dia ? 'on' : ''}" data-d="${i}"><b>${nomDia(d.fecha, i)}</b><span class="sc" style="color:${colNota(d.n ?? 0)}">${d.n ?? '–'}</span><small>${d.hora}</small><div class="meter"><i style="width:${d.n ?? 0}%;background:${colNota(d.n ?? 0)}"></i></div></button>`).join('');
  $('#spotHint').textContent = rk.length ? t('Nota en cada sitio') : (S.modo === 'atardecer' ? t('Mirando al oeste') : t('Mirando al este'));
  const filas = rk.length ? rk : MIRA.filter(m => m.mira === S.modo || m.mira === 'ambos').map(m => ({ m, n: null }));
  $('#spots').innerHTML = filas.map((r, i) => `<div class="row ${i === 0 && r.n != null ? 'top' : ''}" data-plan="${MIRA.indexOf(r.m)}" style="cursor:pointer"><span class="dot" style="background:${zonaDe(r.m.zona).color}"></span><div><b>${esc(r.m.nombre)}${i === 0 && r.n != null ? ` · ${t('el mejor')}` : ''}</b><span>${esc(t(r.m.nota))}</span></div><div class="r">${r.n != null ? `<b style="color:${colNota(r.n)}">${r.n}</b><br>` : ''}<span style="color:var(--soft)">${t(zonaDe(r.m.zona).nombre)}</span></div></div>`).join('');
  $('#swx').src = `https://sunsetwx.com/${S.modo === 'atardecer' ? 'sunset/gfssunset' : 'sunrise/gfssunrise'}_eu_f2.png?t=${new Date().toDateString().replace(/ /g, '')}`;
  $('#swxLink').href = `https://sunsetwx.com/view/?id=${S.modo === 'atardecer' ? 6 : 5}`;
}
$('#days').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) { S.dia = +b.dataset.d; pintarSol(); } });
document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { S.modo = b.dataset.m; document.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === b)); pintarSol(); });

/* ---------- aviso de cielo espectacular ---------- */
function proximoEvento() {
  // El siguiente atardecer o amanecer que aún no ha pasado, con el mejor sitio
  const ahora = new Date(), opciones = [];
  for (const dia of [0, 1]) for (const modo of ['atardecer', 'amanecer']) {
    const r = ranking(modo, dia)[0]; if (r && r.ev > ahora) opciones.push({ ...r, modo, dia });
  }
  return opciones.sort((a, b) => a.ev - b.ev)[0];
}
function pintarAlerta() {
  const p = proximoEvento(), el = $('#alerta'); if (!p) return;
  const top = p.n >= 70;
  el.className = top ? 'on top' : 'on';
  // Pastilla pequeña: icono, hora y nota; el texto completo queda como ayuda
  const txt = `${p.modo === 'atardecer' ? t('Atardecer') : t('Amanecer')} ${p.dia ? t('mañana') : t('hoy')} ${hm(p.ev)} · ${p.n}/100 · ${t('Mejor desde')} ${p.m.nombre}`;
  el.innerHTML = `${ICO(p.modo === 'atardecer' ? 'sunset' : 'sunrise')}<b>${p.dia ? t('mañana') + ' ' : ''}${hm(p.ev)}</b><span class="nota">${p.n}</span>`;
  el.title = txt; el.setAttribute('aria-label', txt);
  el.onclick = () => planear(p.m);
  // Notificación (solo cuando se abre la app; sin servidor no hay avisos en segundo plano)
  const k = FICHA.llave('avisado-' + clave(p.ev));
  if (top && 'Notification' in window && Notification.permission === 'granted') {
    try { if (!localStorage.getItem(k)) { localStorage.setItem(k, '1'); navigator.serviceWorker?.ready.then(r => r.showNotification(`${p.modo === 'atardecer' ? t('Atardecer espectacular') : t('Amanecer espectacular')} ${hm(p.ev)}`, { body: `${p.n}/100 · ${t('Mejor desde')} ${p.m.nombre}`, icon: 'icon.svg' })); } } catch {}
  }
}
$('#avisame').onclick = async () => {
  if (!('Notification' in window)) return toast(t('Este móvil no permite notificaciones'));
  const r = await Notification.requestPermission();
  toast(r === 'granted' ? t('Te avisaré al abrir la app si viene un cielo espectacular') : t('Notificaciones desactivadas'), 3500);
};

/* ---------- tarjeta para Instagram (historia 1080×1920) ---------- */
$('#share').onclick = async () => {
  const s = soles()[S.dia]; if (!s) return toast(t('Aún cargando la previsión…'));
  await document.fonts.ready;
  const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const n = s.n ?? 0, sunY = 1240;
  let gr = g.createLinearGradient(0, 0, 0, sunY); gr.addColorStop(0, n >= 55 ? '#2b1f55' : '#23405e'); gr.addColorStop(.7, colNota(n)); gr.addColorStop(1, '#ffd27a'); g.fillStyle = gr; g.fillRect(0, 0, W, sunY);
  g.fillStyle = '#ffe3a0'; g.beginPath(); g.arc(W * .66, sunY, 150, Math.PI, 0); g.fill();
  gr = g.createLinearGradient(0, sunY, 0, H); gr.addColorStop(0, '#1d4f6a'); gr.addColorStop(1, '#081f2c'); g.fillStyle = gr; g.fillRect(0, sunY, W, H - sunY);
  for (let i = 0; i < 9; i++) { g.globalAlpha = .7 - i * .07; g.fillStyle = '#ffe3a0'; const w = 300 - i * 30; g.fillRect(W * .66 - w / 2, sunY + 20 + i * 34, w, 8); } g.globalAlpha = 1;
  g.fillStyle = '#0a2433'; g.beginPath(); g.moveTo(0, sunY); g.lineTo(0, sunY - 40); g.lineTo(140, sunY - 70); g.lineTo(220, sunY - 40); g.lineTo(330, sunY - 20); g.lineTo(380, sunY); g.fill();
  g.fillStyle = '#fff'; g.textBaseline = 'top';
  g.font = '800 64px Syne, sans-serif'; g.fillText(FICHA.nombre, 80, 140, 780);
  const wM = g.measureText(FICHA.nombre + ' ').width; g.fillStyle = '#3fd8cb'; g.fillText('live', 80 + wM, 140); g.fillStyle = '#fff';
  g.font = '500 48px Inter, sans-serif'; g.fillText(`${S.modo === 'atardecer' ? t('Atardecer') : t('Amanecer')} · ${nomDia(s.fecha, S.dia)}`, 80, 240);
  g.font = '800 260px Syne, sans-serif'; g.fillText(s.hora, 70, 320);
  g.font = '700 64px Inter, sans-serif'; g.fillText(`${n}/100 · ${etiqueta(n)}`, 80, 620);
  const mejor = (ranking(S.modo, S.dia)[0] || {}).m || MIRA.find(m => m.mira === S.modo) || MIRA[0];
  g.font = '500 46px Inter, sans-serif'; g.fillText(`${t('Mejor desde')} ${mejor.nombre}`, 80, 720);
  const w = vientoAhora(); if (w && S.dia === 0) g.fillText(`${VIENTOS[sector(w.d)]} ${Math.round(w.v)} km/h · ${Math.round(w.t)}°`, 80, 790);
  g.font = '700 48px Inter, sans-serif'; g.fillStyle = '#3fd8cb'; g.fillText('#menorcalive', 80, H - 240); g.fillStyle = '#fff';
  g.font = '500 40px Inter, sans-serif'; g.globalAlpha = .85; g.fillText(t('Previsión de nubes') + ': Open-Meteo', 80, H - 160); g.globalAlpha = 1;
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  const file = new File([blob], `menorca-${S.modo}-${s.fecha}.png`, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Menorca' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const url = URL.createObjectURL(blob);
  abrirModal(t('Tu historia'), `<img src="${url}" alt="" style="max-height:70vh"><a class="btn" href="${url}" download="${file.name}" style="max-width:420px">${t('Descargar imagen')}</a>`);
};

/* ---------- tiempo ---------- */
const WMO = c => t(c === 0 ? 'Despejado' : c <= 2 ? 'Poco nuboso' : c === 3 ? 'Nublado' : c <= 48 ? 'Niebla' : c <= 57 ? 'Llovizna' : c <= 67 ? 'Lluvia' : c <= 77 ? 'Nieve' : c <= 82 ? 'Chubascos' : 'Tormenta');
function dibujar48() {
  const s = $('#chart'); if (!S.wx || !s.clientWidth) return;
  const W = s.clientWidth, H = s.clientHeight, h = S.wx.hourly, i0 = Math.max(0, hAhora()), N = 48;
  const T = h.temperature_2m.slice(i0, i0 + N), V = h.wind_speed_10m.slice(i0, i0 + N), D = h.wind_direction_10m.slice(i0, i0 + N), tt = h.time.slice(i0, i0 + N);
  const L0 = 34, R = 14, top = 26, bot = 30, cw = W - L0 - R, th = (H - top - bot) * .55;
  const tmin = Math.floor(Math.min(...T)) - 1, tmax = Math.ceil(Math.max(...T)) + 1, vmax = Math.max(30, ...V);
  const x = i => L0 + cw * i / (N - 1), yT = v => top + th * (1 - (v - tmin) / (tmax - tmin)), yb = H - bot, vh = (H - top - bot) * .38;
  let o = `<text x="${L0}" y="14">${t('Temperatura')} (°C)</text><text x="${W - R}" y="${yb - vh - 6}" text-anchor="end">${t('Viento')} (km/h)</text>`;
  o += V.map((v, i) => `<rect x="${x(i) - cw / N / 2 + 1}" y="${yb - vh * v / vmax}" width="${Math.max(1, cw / N - 2)}" height="${vh * v / vmax}" rx="2" fill="#0e8a9a" opacity="${v > 30 ? 1 : .6}"/>`).join('');
  const paso = W < 520 ? 12 : 6;
  tt.forEach((x0, i) => { if (i % paso === 0) { o += `<text x="${x(i)}" y="${H - 10}" text-anchor="middle">${i === 0 ? t('Ahora') : x0.slice(11, 13) + 'h'}</text>`; if (i) o += `<path d="M${x(i)} ${yb - vh} l0 ${vh}" stroke="currentColor" opacity=".08"/>`; o += `<g transform="translate(${x(i)},${yb - vh * V[i] / vmax - 12}) rotate(${D[i] + 180})"><path d="M0 -6 4 5 0 2 -4 5z" fill="#0e5a6b"/></g>`; } });
  o += `<path d="${T.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + yT(v).toFixed(1)).join('')}" fill="none" stroke="#ff7a59" stroke-width="3" stroke-linejoin="round"/>`;
  [tmin + 1, tmax - 1].forEach(v => o += `<text x="${L0 - 6}" y="${yT(v) + 4}" text-anchor="end">${v}°</text>`);
  s.innerHTML = o;
}
const ro48 = new ResizeObserver(dibujar48); ro48.observe($('#fig48'));
function pintarSemana() {
  const d = S.wx.daily;
  $('#week').innerHTML = d.time.map((f, i) => `<div class="row"><div style="width:74px"><b>${nomDia(f, i)}</b><span>${WMO(d.weather_code[i])}</span></div><div><b>${Math.round(d.temperature_2m_max[i])}° / ${Math.round(d.temperature_2m_min[i])}°</b><span>${t('Lluvia')} ${d.precipitation_probability_max[i] ?? 0}%</span></div><div class="r"><b>${flecha(d.wind_direction_10m_dominant[i])} ${VIENTOS[sector(d.wind_direction_10m_dominant[i])]}</b><span>${CARD[sector(d.wind_direction_10m_dominant[i])]} ${Math.round(d.wind_speed_10m_max[i])} km/h</span></div></div>`).join('');
  const m = marAhora();
  $('#mar').innerHTML = `<div><span>${t('Agua')}</span><b>${m.agua != null ? Math.round(m.agua) + '°' : '–'}</b></div><div><span>${t('Olas')}</span><b>${m.ola != null ? m.ola.toFixed(1) + ' m' : '–'}</b></div>`;
}

/* ---------- avisos AEMET ---------- */
const NIVEL = { yellow: ['Aviso amarillo', '#f2c230'], orange: ['Aviso naranja', '#f08a24'], red: ['Aviso rojo', '#d63a2f'] };
const TIPO = { 'Wind': 'Viento', 'wind': 'Viento', 'coastalevent': 'Fenómenos costeros', 'Thunderstorm': 'Tormentas', 'Rain': 'Lluvia', 'rain': 'Lluvia', 'Fog': 'Niebla', 'high-temperature': 'Calor', 'low-temperature': 'Frío', 'snow-ice': 'Nieve', 'forest-fire': 'Incendios' };
async function cargarAvisos() {
  let a = []; const AV = FICHA.avisos;
  // Sin fuente para esta zona no se dice «sin avisos»: se manda a la web oficial
  if (!AV) { $('#avisosList').innerHTML = `<div class="row"><span class="dot" style="background:#f2c230"></span><div><b>${t('Mira los avisos en la web de AEMET')}</b><span>${t('Aquí todavía no leemos los avisos de esta zona. Que no salga ninguno no quiere decir que no los haya.')}</span></div></div>`; return; }
  try { const r = await fetch(ENTORNO.datos + AV.archivo, { cache: 'no-store' }), j = r.ok ? await r.json() : null; a = j && Array.isArray(j.avisos) ? j.avisos : []; } catch {}
  const f = d => new Date(d).toLocaleDateString(LANG, { weekday: 'short', day: 'numeric' }) + ' ' + hm(new Date(d));
  const fila = x => { const [n, c] = NIVEL[x.nivel] || ['', '#999'], tx = x.textos[LANG] || x.textos.es || Object.values(x.textos)[0] || {}; return `<div class="row aviso" style="border-left:6px solid ${c}"><div><b>${t(n)} · ${esc(t(TIPO[x.tipo] || x.tipo))}</b><span>${esc(f(x.inicio))} → ${esc(f(x.fin))}</span>${tx.texto ? `<span>${esc(tx.texto)}</span>` : ''}</div></div>`; };
  $('#avisosList').innerHTML = a.length ? a.map(fila).join('') : `<div class="row"><span class="dot" style="background:#2a9a5c"></span><div><b>${t('Sin avisos activos')}</b><span>${AV.fuente} · ${esc(FICHA.nombre)}</span></div></div>`;
  const el = $('#avisoMapa');
  if (a.length) { const x = a[0], [n, c] = NIVEL[x.nivel]; el.style.display = 'grid'; el.style.background = c; const txt = `${t(n)} · ${esc(t(TIPO[x.tipo] || x.tipo))}${a.length > 1 ? ` (+${a.length - 1})` : ''}`; el.innerHTML = ICO('triangle-alert') + (a.length > 1 ? `<small>${a.length}</small>` : ''); el.title = txt; el.setAttribute('aria-label', txt); el.onclick = () => { ir('tiempo'); setTimeout(() => $('#avisosSec').scrollIntoView({ behavior: 'smooth' }), 100); }; }
  else el.style.display = 'none';
}

/* ---------- carga de datos ---------- */
async function cargar() {
  const { DIR, pedir } = window.TIEMPO;
  try {
    const [wx, mar, pts] = await Promise.all([
      pedir('wx', DIR.wx),
      DIR.mar && pedir('mar', DIR.mar).catch(() => null),
      pedir('pts', DIR.pts(MIRA)).catch(() => null),
    ]);
    if (!wx || !wx.hourly || !wx.daily) throw new Error('sin datos');
    S.wx = wx; S.mar = mar && mar.hourly ? mar : null; S.puntos = Array.isArray(pts) ? pts : null;
    pintarConsejo(); pintarSol(); pintarSemana(); dibujar48(); pintarAlerta(); if (S.zona) pintarZona();
    if (window.pintarNoche && $('#v-sol').classList.contains('on')) pintarNoche();
    window.pintarViaje && pintarViaje();
    document.dispatchEvent(new Event('tiempo-listo'));
  } catch (e) { $('#now').textContent = t('Sin conexión'); $('#tip').innerHTML = `<div><h2>${t('Sin previsión')}</h2><p>${t('No se ha podido cargar el tiempo. Revisa la conexión.')}</p></div>`; }
}
// Lo que index.html deja a la ficha: enlaces de la zona (data-enlace), su nombre (data-zona) y su silueta
document.querySelectorAll('[data-enlace]').forEach(a => { const u = FICHA.enlaces[a.dataset.enlace]; if (u) a.href = typeof u === 'function' ? u(LANG) : u; });
if (FICHA.id !== 'menorca') { $('header h1').firstChild.textContent = FICHA.nombre + ' '; document.documentElement.classList.toggle('nombreLargo', FICHA.nombre.length > 8); document.title = FICHA.nombre + ' live'; }
document.querySelectorAll('[data-zona]').forEach(e => { e.textContent = FICHA.nombre; });
if (FICHA.silueta) document.querySelectorAll('.h-isla use').forEach(u => u.setAttribute('href', '#' + FICHA.silueta));
document.addEventListener('click', e => { const b = e.target.closest('[data-plan]'); if (b && window.planear) { if (!$('#v-mapa').classList.contains('on')) ir('mapa'); planear(MIRA[b.dataset.plan]); } });
window.APP = { web, map, capasCtl, verIsla, capaCams, capaSol, capaFotos, verFoto, todasFotos, autorDe, S, $, esc, t, hm, toast, zonaDe, abrirModal, pintarZona, pararVideos, soles, nota, notaEn, etiqueta, colNota, ir, flecha, viento, CARD, VIENTOS, sector, ranking, nomDia, WMO, elegirZona: z => { ir('mapa'); marcarZona(z); elegirZona(z); }, get wx() { return S.wx; }, get mar() { return S.mar; }, get listo() { return S.wx; } };
pintarZona(); pintarFotos(); cargar(); cargarAvisos();
// ?vista=sol (o cámaras, tiempo…) abre esa pestaña: lo usa el widget de Android
{ const v = new URLSearchParams(location.search).get('vista');
  if (['camaras', 'sol', 'tiempo', 'planes', 'galeria'].includes(v)) addEventListener('load', () => { ir(v); history.replaceState(null, '', location.pathname); }); }
setInterval(() => { cargar(); cargarAvisos(); }, 30 * 60 * 1000);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
