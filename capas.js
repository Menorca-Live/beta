// Capas del mapa con un panel propio para encender y apagar cada una:
// webcams, miradores, playas, monumentos, talayots, faros, Camí de Cavalls (datos en lugares.js) y las que añadan otros módulos.
{
const A = window.APP, map = A.map, esc = A.esc, t = A.t, $ = A.$, LG = FICHA.lugares;
const punto = (col, r) => ({ className: 'pt', radius: r, color: '#fff', weight: 2, fillColor: col, fillOpacity: 1, ...ENTORNO.punto });
const icoFaro = L.divIcon({ className: '', iconSize: [26, 26], iconAnchor: [13, 13], html: '<div class="faro"><svg viewBox="0 0 24 24" fill="#fff"><path d="M10 3h4l1 4h-6zM9 8h6l1.5 13h-9z"/></svg></div>' });
const TALAYOT = /talai|naveta|necr[oó]p|hipog|taula|megal|sepulcr|poblad|santuari|asentamiento|hip[oó]stila|castell[àa]s|comerma|calescoves|treb[aà]l[uú]ger/i;

// Ficha de un punto con la brújula del sol. "modo" es el momento que se ve en el mapa (atardecer o amanecer).
function ficha(p, tipo, modo) {
  const d = document.createElement('div'); d.className = 'ficha';
  d.innerHTML = `${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-quitar>` : ''}
    <small>${esc(t(tipo))}${p.alt ? ` · ${p.alt} m` : ''}</small><b>${esc(p.n)}</b>
    ${p.park ? `<span>${ICO('circle-parking')} ${t('Aparcamiento cerca')}</span>` : ''}
    ${window.solDesde ? solDesde({ lat: p.lat, lon: p.lon }, modo) : ''}
    <span class="otraVez">${modo === 'atardecer' ? t('Vuelve a tocar el punto para ver el amanecer') : t('Vuelve a tocar el punto para ver el atardecer')}</span>
    <button class="btn" data-ir>${t('Cómo llegar y ver el sol')}</button>
    ${A.web(p.web) ? `<a href="${A.web(p.web)}" target="_blank" rel="noopener">${t('Más información')} ↗</a>` : ''}`;
  d.querySelector('[data-ir]').onclick = () => { map.closePopup(); window.planear && planear({ nombre: p.n, lat: p.lat, lon: p.lon, mira: 'ambos', park: p.park, modo }); };
  // Los botones de amanecer/atardecer de la ficha cambian lo que se ve sin cerrarla
  d.querySelectorAll('[data-pm]').forEach(b => b.onclick = e => { L.DomEvent.stop(e); verFicha(p, tipo, b.dataset.pm); });
  return d;
}
let pop = null;
function verFicha(p, tipo, modo) {
  window.fijarSol && fijarSol(p, modo);
  if (pop && pop.isOpen() && pop._fichaDe === p) pop.setContent(ficha(p, tipo, modo));
  else { pop = L.popup({ maxWidth: 280, minWidth: 262, autoPanPaddingBottomRight: [20, 170], ...ENTORNO.popup }).setLatLng([p.lat, p.lon]).setContent(ficha(p, tipo, modo)); pop._fichaDe = p; pop.openOn(map); }
  window.solEnMapa && solEnMapa(p, modo);
}
map.on('popupclose', e => { if (e.popup === pop && window.quitarSolMapa) quitarSolMapa(); });
// Un toque: atardecer. Otro toque en el mismo punto: amanecer.
const capa = (lista, tipo, mk) => { const g = L.layerGroup(); lista.forEach(p => mk(p).on('click', e => { L.DomEvent.stop(e); verFicha(p, tipo, window.alternarSol ? alternarSol(p) : 'atardecer'); }).addTo(g)); return g; };

// Tocar cerca de un punto (a menos de un dedo) también abre su ficha con la foto. Lo usa el toque en el mapa de app.js.
window.lugarCerca = ll => {
  const q = map.latLngToContainerPoint(ll); let mejor = null, dm = 26;
  REG.filter(c => c.on && c.lugares).forEach(c => c.lugares.forEach(p => {
    const d = q.distanceTo(map.latLngToContainerPoint([p.lat, p.lon])); if (d < dm) { dm = d; mejor = [p, c]; }
  }));
  if (!mejor) return false;
  verFicha(mejor[0], mejor[1].tipo, window.alternarSol ? alternarSol(mejor[0]) : 'atardecer'); return true;
};

/* ---------- registro de capas y panel ---------- */
const REG = [], GRUPOS = [];   // un grupo es una fila que se despliega con sus propias capas (p. ej. Servicios)
let guard = {};
try { guard = JSON.parse(localStorage.getItem(FICHA.llave('capas')) || '{}'); } catch {}
const btn = document.createElement('button'); btn.dataset.f = 'capas'; btn.className = 'capasBtn';
btn.innerHTML = ICO('layers'); btn.title = t('Capas'); btn.setAttribute('aria-label', t('Capas'));
const panel = document.createElement('div'); panel.id = 'panelCapas';
function pintarPanel() {
  const sat = A.capasCtl.sat();
  panel.innerHTML = `<b>${t('Qué ver en el mapa')}</b><button class="pcTodo" data-todo>${ICO('power')} ${REG.some(c => c.on) ? t('Apagar todo') : t('Encender todo')}</button><div class="seg pcFondo"><button data-fondo="1" class="${sat ? 'on' : ''}">${t('Satélite')}</button><button data-fondo="0" class="${sat ? '' : 'on'}">${t('Mapa')}</button></div>` + GRUPOS.map(filaGrupo).join('') + REG.map((c, i) => c.grupo ? '' : fila(c, i)).join('');
}
function fila(c, i) {
  return `<label class="pc${c.on ? ' on' : ''}"><input type="checkbox" data-c="${i}" ${c.on ? 'checked' : ''}><span class="pcIco" style="background:${c.col}">${ICO(c.ico)}</span><span class="pcTxt">${c.nombre}${c.nota ? `<small>${c.nota}</small>` : ''}</span>${c.lista ? `<button class="pcLista" data-l="${i}" title="${t('Ver lista')}" aria-label="${t('Ver lista')}: ${c.nombre}">${ICO('list')}</button>` : ''}<i class="sw"></i></label>`;
}
function filaGrupo(g, j) {
  const suyas = REG.map((c, i) => [c, i]).filter(([c]) => c.grupo === g.id), on = suyas.filter(([c]) => c.on).map(([c]) => c.nombre).join(', ');
  return `<button class="pc pcGrupo${on ? ' on' : ''}${g.abierto ? ' abierto' : ''}" data-g="${j}" aria-expanded="${!!g.abierto}"><span class="pcIco" style="background:${g.col}">${ICO(g.ico)}</span><span class="pcTxt">${g.nombre}<small>${on || g.nota}</small></span>${ICO('chevron-down')}</button>${g.abierto ? `<div class="pcHijas"><button class="pcTodo" data-todo="${g.id}">${ICO('power')} ${on ? t('Apagar todos') : t('Encender todos')}</button>${suyas.map(([c, i]) => fila(c, i)).join('')}</div>` : ''}`;
}
// Con algún servicio encendido, el resto de capas se ve muy flojo (cristal.css)
const atenuar = () => $('#v-mapa').classList.toggle('conSuave', REG.some(c => c.grupo && c.on));
// «Apagar todo» lo apaga todo, también los grupos. «Encender todo» enciende las capas del mapa; los grupos tienen su propio botón.
function ponerTodo(g) {
  const l = g ? REG.filter(c => c.grupo === g) : REG, hay = l.some(c => c.on);
  l.forEach(c => { if (hay ? c.on : g || !c.grupo) poner(c, !hay); }); pintarPanel();
}
function poner(c, on) {
  c.on = on; if (on) c.capa.addTo(map); else map.removeLayer(c.capa);
  atenuar(); guard[c.id] = on; try { localStorage.setItem(FICHA.llave('capas'), JSON.stringify(guard)); } catch {}
}
panel.addEventListener('click', e => {
  const todo = e.target.closest('[data-todo]'); if (todo) return ponerTodo(todo.dataset.todo);
  const g = e.target.closest('[data-g]'), l = e.target.closest('[data-l]');
  if (g) { const G = GRUPOS[+g.dataset.g]; G.abierto = !G.abierto; pintarPanel(); }
  if (l) { e.preventDefault(); abrir(false); REG[+l.dataset.l].lista(); }
});
panel.addEventListener('click', e => { const f = e.target.closest('[data-fondo]'); if (f) { A.capasCtl.fondo(f.dataset.fondo === '1'); try { localStorage.setItem('fondo', f.dataset.fondo); } catch {} pintarPanel(); } });
if (localStorage.getItem('fondo') === '0') A.capasCtl.fondo(false);
panel.addEventListener('change', e => { const i = e.target.dataset.c; if (i != null) { poner(REG[i], e.target.checked); pintarPanel(); } });
L.DomEvent.disableClickPropagation(panel); L.DomEvent.disableScrollPropagation(panel);
const abrir = v => { panel.classList.toggle('on', v); btn.classList.toggle('on', v); try { localStorage.setItem('capas-panel', v ? '1' : '0'); } catch {} };
btn.onclick = e => { e.stopPropagation(); abrir(!panel.classList.contains('on')); };
map.on('click', () => abrir(false));

// API para que otros módulos añadan sus capas: CAPAS.add({ id, nombre, ico, col, capa, on, nota, arriba })
window.CAPAS = {
  add(c) {
    c.on = guard[c.id] ?? (c.on !== false && !(ENTORNO.capasOff || []).includes(c.id));
    if (c.on) c.capa.addTo(map); else map.removeLayer(c.capa);
    c.arriba ? REG.unshift(c) : REG.push(c); atenuar(); pintarPanel(); return c;
  },
  grupo(g) { GRUPOS.push(g); pintarPanel(); },
  abrir(id) { GRUPOS.forEach(g => { if (g.id === id) g.abierto = true; }); pintarPanel(); abrir(true); },
  nota(id, txt) { const c = REG.find(x => x.id === id); if (c) { c.nota = txt; pintarPanel(); } },
};

const montar = () => {
  const col = document.getElementById('capas'); if (!col) return setTimeout(montar, 100);
  col.append(btn); $('#v-mapa').append(panel);
};
setTimeout(montar, 0);

if (FICHA.camaras.length) CAPAS.add({ id: 'cams', nombre: t('Webcams'), ico: 'video', col: '#2f7dd1', capa: A.capaCams });
CAPAS.add({ id: 'sol', nombre: t('Miradores del sol'), ico: 'sunset', col: '#ff7a59', capa: A.capaSol });

/* ---------- previsión: nota del próximo amanecer y atardecer en cada mirador ---------- */
const capaPrev = L.layerGroup();
function proximo(m, modo) {
  const ahora = new Date();
  for (const dia of [0, 1, 2]) {
    const f = new Date(); f.setDate(f.getDate() + dia);
    const h = window.ASTRO.horasSol(f, m.lat, m.lon), ev = modo === 'atardecer' ? h.atardecer : h.amanecer;
    if (ev > ahora) return { ev, dia };
  }
  return null;
}
function pintarPrev() {
  capaPrev.clearLayers(); const pts = A.S.puntos; if (!pts) return;
  FICHA.miradores.forEach((m, i) => {
    const modos = m.mira === 'ambos' ? ['amanecer', 'atardecer'] : [m.mira];
    const datos = modos.map(modo => { const p = proximo(m, modo), n = p && pts[i] ? A.notaEn(pts[i].hourly, p.ev) : null; return n == null ? null : { modo, n, ...p }; }).filter(Boolean);
    if (!datos.length) return;
    const dia = d => d.dia === 0 ? t('hoy') : d.dia === 1 ? t('mañana') : d.ev.toLocaleDateString(document.documentElement.lang || 'es', { weekday: 'long' });
    const txt = m.nombre + ' · ' + datos.map(d => `${d.modo === 'atardecer' ? t('Atardecer') : t('Amanecer')} ${dia(d)} ${A.hm(d.ev)}: ${d.n}/100 (${A.etiqueta(d.n)})`).join(' · ');
    const html = `<div class="prevSol" data-i="${i}">${datos.map(d => `<span class="${d.modo}" style="background:${A.colNota(d.n)}">${ICO(d.modo === 'atardecer' ? 'sunset' : 'sunrise')}${d.n}</span>`).join('')}</div>`;
    L.marker([m.lat, m.lon], { icon: L.divIcon({ className: '', iconSize: [0, 0], iconAnchor: [0, 0], html }), title: txt, alt: txt })
      .on('click', e => { L.DomEvent.stop(e); if (window.CRISTAL) return CRISTAL.elegir(i, datos.map(d => d.modo)); window.planear && planear({ ...m, modo: alternarSol(m, datos[0].modo) }); }).addTo(capaPrev);
  });
}
CAPAS.add({ id: 'prev', nombre: t('Previsión del sol'), ico: 'sun', col: '#ff9a3c', capa: capaPrev, nota: t('Nota del próximo amanecer y atardecer en cada mirador') });
document.addEventListener('tiempo-listo', pintarPrev); pintarPrev();
if (LG) {
  const esTal = m => FICHA.id === 'menorca' && TALAYOT.test(m.n), talay = LG.monumentos.filter(esTal), monus = LG.monumentos.filter(m => !esTal(m));
  if (LG.playas.length) CAPAS.add({ id: 'playas', lugares: LG.playas, tipo: 'Playa', nombre: t('Calas y playas'), ico: 'tree-palm', col: '#3fd8cb', capa: capa(LG.playas, 'Playa', p => L.circleMarker([p.lat, p.lon], punto('#3fd8cb', 6))) });
  if (monus.length) CAPAS.add({ id: 'monus', lugares: monus, tipo: 'Monumento', nombre: t('Monumentos'), ico: 'castle', col: '#b8875a', capa: capa(monus, 'Monumento', p => L.circleMarker([p.lat, p.lon], punto('#b8875a', 5))) });
  if (talay.length) CAPAS.add({ id: 'talay', lugares: talay, tipo: 'Talayot', nombre: t('Talayots'), ico: 'stone', col: '#8d6e63', capa: capa(talay, 'Talayot', p => L.circleMarker([p.lat, p.lon], punto('#7a5a48', 5))) });
  if (LG.cumbres && LG.cumbres.length) CAPAS.add({ id: 'cumbres', lugares: LG.cumbres, tipo: 'Cumbre', nombre: t('Cumbres'), ico: 'mountain', col: '#5b7f8c', capa: capa(LG.cumbres, 'Cumbre', p => L.circleMarker([p.lat, p.lon], punto('#5b7f8c', 5))) });
  if (LG.faros.length) CAPAS.add({ id: 'faros', lugares: LG.faros, tipo: 'Faro', nombre: t('Faros'), ico: 'lighthouse', col: '#ff7a59', capa: capa(LG.faros, 'Faro', p => L.marker([p.lat, p.lon], { icon: icoFaro, title: p.n })) });
  const cami = L.layerGroup();
  LG.cami.forEach((e, i) => {
    const l = L.polyline(e.l, { className: 'pt', color: i % 2 ? '#ffd166' : '#ff9f43', weight: 4, opacity: .9 })
      .bindPopup(`<div class="ficha"><small>Camí de Cavalls</small><b>${esc(e.n)}</b><span>${ICO('footprints')} ${e.km} km · ~${Math.round(e.km / 4 * 2) / 2} h ${t('andando')}</span></div>`, { maxWidth: 240 });
    l.on('mouseover', () => l.setStyle({ weight: 7 })).on('mouseout', () => l.setStyle({ weight: 4 }));
    l.addTo(cami);
  });
  if (LG.cami.length) CAPAS.add({ id: 'cami', nombre: 'Camí de Cavalls', ico: 'footprints', col: '#ff9f43', capa: cami });
}
CAPAS.add({ id: 'fotos', nombre: t('Fotos'), ico: 'image', col: '#8134af', capa: A.capaFotos });
}
