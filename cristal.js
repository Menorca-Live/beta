// Diseño «cristal» (vidrio de día): ficha de mirador flotante sobre el mapa y recolocación de los controles.
// Solo se carga donde lo pide el HTML: hoy, en la beta (lo añade scripts/publicar-beta.mjs). Los estilos están en cristal.css.
{
const A = window.APP, { $, t, esc, hm, map, S } = A, MIRA = FICHA.miradores, raiz = document.documentElement;
const vista = $('#v-mapa'), hoja = $('#sheet');

/* ---------- luz de día en el satélite ---------- */
// Sube los tonos oscuros, sobre todo el azul: el mar deja de ser negro y la isla no se quema
document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="luzDeDia" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="gamma" exponent=".82" amplitude="1.12"/><feFuncG type="gamma" exponent=".68" amplitude="1.14"/><feFuncB type="gamma" exponent=".62" amplitude="1.18"/></feComponentTransfer></filter></svg>');

/* ---------- controles ---------- */
// La zona va en la barra de arriba y el consejo del viento, suelto sobre el mar
$('header h1').after($('#chips'));
vista.prepend($('#tip'));
$('#map').addEventListener('pointerdown', () => $('#chips').classList.remove('abierto'));
const marcarVista = () => { raiz.dataset.vista = (document.querySelector('.view.on') || vista).id.slice(2); $('#chips').classList.remove('abierto'); };
new MutationObserver(marcarVista).observe($('#nav'), { subtree: true, attributes: true, attributeFilter: ['class'] });
marcarVista();
// Viento, olas, lluvia y añadir foto, juntos en una sola cápsula (capas.js y flujo.js añaden sus botones un poco después)
setTimeout(() => {
  const col = $('#capas'), g = document.createElement('div'); g.className = 'grupo';
  col.querySelectorAll('button:not(.capasBtn)').forEach(b => g.append(b)); col.append(g);
}, 150);

/* ---------- ficha del mirador ---------- */
const ficha = document.createElement('section'); ficha.id = 'ficha'; vista.append(ficha);
let sel = null, modo = null, plegada = innerHeight < 700 && innerWidth < 900;   // sel: posición en MIRADORES. En pantallas bajas empieza recogida
const vale = (m, md) => m.mira === md || m.mira === 'ambos';
const notaDe = (i, md) => { const p = S.puntos && S.puntos[i]; return p ? A.notaEn(p.hourly, eventoSol(MIRA[i], md).sol) : null; };
// Miradores de ese momento del día, del mejor al peor
const orden = md => MIRA.map((m, i) => i).filter(i => vale(MIRA[i], md)).sort((a, b) => (notaDe(b, md) ?? -1) - (notaDe(a, md) ?? -1));
// Foto del sitio: la del punto de My Maps que está en el mismo lugar (a menos de 250 m).
// Las de mymaps.usercontent.google.com no valen: Google no deja incrustarlas en otras webs.
const LG = FICHA.lugares, CON_FOTO = LG ? [...LG.faros, ...LG.monumentos, ...LG.playas].filter(p => p.img && !p.img.includes('//mymaps.')) : [];
const fotoDe = m => { const d = p => map.distance([p.lat, p.lon], [m.lat, m.lon]); const p = CON_FOTO.slice().sort((a, b) => d(a) - d(b))[0]; return p && d(p) < 250 ? p.img : ''; };
const dia = ev => ev.dia ? t('mañana') : t('hoy');

function pintar() {
  const m = MIRA[sel], ev = eventoSol(m, modo), n = notaDe(sel, modo), tarde = modo === 'atardecer';
  const foto = fotoDe(m), otroDia = md => dia(eventoSol(m, md));
  const datos = tarde
    ? [['Golden hour', ev.gIni], [t('Se pone'), ev.sol], [ev.extra[0], ev.extra[1]]]
    : [[t('Primera luz'), ev.extra[1]], [t('Sale'), ev.sol], [t('Golden hour hasta'), ev.gFin]];
  ficha.classList.toggle('plegada', plegada);
  ficha.innerHTML = `<button class="fAsa" aria-label="${t('Mostrar u ocultar la ficha')}" aria-expanded="${!plegada}"><i></i></button>
    <div class="fModos">${['atardecer', 'amanecer'].map(md => `<button data-md="${md}" aria-pressed="${md === modo}">${md === 'atardecer' ? t('Atardecer') : t('Amanecer')} ${otroDia(md)}</button>`).join('')}</div>
    <div class="fCab"><div><h2>${esc(m.nombre)}</h2><p>${esc(t(m.nota))}${m.alt ? ` · ${m.alt} m` : ''}</p></div>
      <button class="fRed" id="fSig" aria-label="${t('Siguiente mirador')}">${ICO('chevron-right')}</button></div>
    <div class="fFila"><p class="fNota"><b>${n ?? '–'}</b><span>${n == null ? t('Sin datos') : `${t('de 100')}, ${A.etiqueta(n).toLowerCase()}`}</span></p>${foto ? `<button class="fFoto" id="fFoto" aria-label="${t('Ver la foto')}"><img src="${esc(foto)}" alt="" referrerpolicy="no-referrer" data-quitar="padre"></button>` : ''}</div>
    <div class="fEsc" aria-hidden="true">${n == null ? '' : `<i style="left:${n}%"></i>`}</div>
    <dl>${datos.map(([a, b]) => `<div><dt>${a}</dt><dd>${hm(b)}</dd></div>`).join('')}</dl>
    <div class="fBot"><button class="btn" id="fLlego">${t('¿Llego a tiempo?')}</button><button class="fRed" id="fAviso" aria-label="${t('Avisarme para salir')}" title="${t('Avisarme para salir')}">${ICO('bell')}</button></div>`;
  ficha.querySelectorAll('[data-md]').forEach(b => b.onclick = () => { if (b.dataset.md !== modo) poner(vale(m, b.dataset.md) ? sel : orden(b.dataset.md)[0], b.dataset.md); });
  $('#fSig').onclick = () => { const l = orden(modo); poner(l[(l.indexOf(sel) + 1) % l.length], modo); };
  if (foto) $('#fFoto').onclick = () => A.abrirModal(m.nombre, `<img src="${esc(foto)}" alt="${esc(m.nombre)}" referrerpolicy="no-referrer">`);
  $('#fLlego').onclick = () => planear({ ...m, modo });
  $('#fAviso').onclick = async e => { const b = e.currentTarget; b.disabled = true; try { await avisarSalida(m, modo); } finally { b.disabled = false; } };
  ficha.querySelector('.fAsa').onclick = () => plegar(!plegada);
  marcar(); medir();
}
// Recogida, el mapa aprovecha el hueco; al abrirla no se aleja (en pantallas bajas la isla quedaría diminuta)
function plegar(v) { plegada = v; pintar(); if (!S.zona && (v || innerHeight >= 700)) A.verIsla(); }
const medir = () => raiz.style.setProperty('--ficha', ficha.offsetHeight + 'px');
function marcar() {
  $('#map').dataset.modo = modo || '';
  document.querySelectorAll('.prevSol').forEach(x => x.classList.toggle('sel', +x.dataset.i === sel));
}
function poner(i, md) {
  sel = i; modo = md; pintar();
  const m = MIRA[i];
  if (!S.zona && map.getZoom() < 11) return A.verIsla();
  map.panInside([m.lat, m.lon], { paddingTopLeft: [40, 150], paddingBottomRight: [130, innerWidth >= 900 ? 110 : 110 + ficha.offsetHeight] });
}
// Deslizar la ficha hacia abajo la recoge y hacia arriba la abre
let y0 = null;
ficha.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
ficha.addEventListener('touchend', e => { if (y0 == null) return; const d = e.changedTouches[0].clientY - y0; y0 = null; if (Math.abs(d) > 40 && plegada !== d > 0) plegar(d > 0); }, { passive: true });

// capas.js llama aquí al tocar una nota del mapa
window.CRISTAL = { elegir(i, modos) { hoja.classList.add('min'); window.limpiarPlan && limpiarPlan(); poner(i, modos.includes(modo) ? modo : modos[0]); } };

// Empieza por el próximo atardecer o amanecer, en el mirador con mejor nota
function empezar() {
  if (sel == null) {
    const sol = md => eventoSol(MIRA[orden(md)[0]], md).sol;
    modo = sol('atardecer') < sol('amanecer') ? 'atardecer' : 'amanecer'; sel = orden(modo)[0];
  }
  pintar();
}
empezar();
document.addEventListener('tiempo-listo', () => { if (!tocado) sel = null; empezar(); });
let tocado = false; ficha.addEventListener('click', () => { tocado = true; }); $('#map').addEventListener('click', () => { tocado = true; }, true);
A.verIsla();
// Si cambia el tamaño de la ficha o de la pantalla, se vuelve a medir. Con una zona o un plan abiertos no se mueve el mapa.
new ResizeObserver(medir).observe(ficha);
// Al volver a la app más tarde, las horas pueden ser ya de mañana
document.addEventListener('visibilitychange', () => { if (!document.hidden) pintar(); });

/* ---------- qué se ve: ficha, hoja o ventana de un punto ---------- */
let abierta = false;
const ver = () => {
  const a = !hoja.classList.contains('min'); if (a === abierta) return;
  abierta = a; vista.classList.toggle('conHoja', a);
  // Al cerrar un plan sin zona elegida se vuelve a la isla entera, con la ficha
  if (!a && !S.zona) { window.limpiarPlan && limpiarPlan(); A.verIsla(); }
};
hoja.addEventListener('click', e => { if (e.target.closest('#pBack') && !S.zona) hoja.classList.add('min'); });
new MutationObserver(ver).observe(hoja, { attributes: true, attributeFilter: ['class'] }); ver();
map.on('popupopen', () => vista.classList.add('conPunto')).on('popupclose', () => {
  vista.classList.remove('conPunto');
  // Al cerrar la ventana de un punto, la isla vuelve a su sitio (si no se ha abierto otra cosa)
  setTimeout(() => { if (!vista.classList.contains('conPunto') && !abierta && !S.zona && map.getZoom() < 11) A.verIsla(); }, 60);
});
}
