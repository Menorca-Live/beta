// Galería
//   Seleccionadas:   fotos puestas a mano en data.js (id 'd…') + las publicaciones de @menorca.live (instagram.json → propias)
//   De la comunidad: fotos en las que han etiquetado a @menorca.live y se ha aceptado la etiqueta (instagram.json → etiquetadas)
//   Recomendadas:    cuentas locales de Instagram (lista CUENTAS, más abajo)
// instagram.json lo genera cada hora la acción "Instagram" (scripts/instagram.mjs); las fotos están copiadas en ig/.
{
const A = window.APP, $ = A.$, esc = A.esc, t = A.t, LANG = window.LANG;
const PERFIL = 'https://www.instagram.com/menorca.live/';
let modo = 'sel', datos;

// Recomendadas: cuentas locales de Instagram que elige el dueño (no se añaden sin su visto bueno).
//   u:    nombre de usuario, sin @
//   tipo: 'Fotografía', 'Naturaleza', 'Gastronomía', 'Cultura y tradición' o 'Deporte y aventura' (tienen traducción en i18n.js)
const CUENTAS = [
  { u: 'victordevalles' },
  { u: 'ruben_diaz_m' },
  { u: 'menorca.natura' },
];
const pintarCuentas = () => CUENTAS.length
  ? `<p class="note" style="margin-bottom:10px">${t('Cuentas de Menorca que merece la pena seguir.')}</p><div class="recLista">${CUENTAS.map(c => `<a class="recCta" href="https://www.instagram.com/${encodeURIComponent(c.u)}/" target="_blank" rel="noopener"><span class="recIni">${esc(c.u[0].toUpperCase())}</span><div><b>@${esc(c.u)}</b>${c.tipo ? `<small>${esc(t(c.tipo))}</small>` : ''}</div><span class="seguir">${t('Seguir')} ↗</span></a>`).join('')}</div>`
  : vacio(t('Cuentas recomendadas'), t('Muy pronto, una selección de cuentas de Menorca que merece la pena seguir.'));

const vacio = (titulo, texto) => `<div class="galVacio"><b>${titulo}</b>${texto}<br><br><a class="btn igBtn" style="display:inline-flex" href="${PERFIL}" target="_blank" rel="noopener">${t('Ver')} @menorca.live ↗</a></div>`;

async function cargar() {
  if (datos !== undefined) return datos;
  try { datos = await fetch(ENTORNO.datos + 'instagram.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null);
    // En la beta, las fotos y vídeos (ig/…) están en la web final
    if (datos && ENTORNO.datos) for (const p of [...(datos.propias || []), ...(datos.etiquetadas || [])]) for (const k of ['img', 'mp4']) if (p[k] && !/^https?:|^\//.test(p[k])) p[k] = ENTORNO.datos + p[k]; } catch { datos = null; }
  return datos;
}
const fecha = f => f ? new Date(f).toLocaleDateString(LANG, { day: 'numeric', month: 'short' }) : '';
// Los vídeos se reproducen solos, sin sonido, mientras se ven en pantalla
// (no si el móvil pide ahorrar datos o reducir el movimiento: entonces sale la portada con ▶)
const autoVideo = !matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData;
const vid = (p, extra = '') => `<video src="${esc(p.mp4)}" poster="${esc(p.img)}" muted loop playsinline preload="none" ${extra}></video>`;
const celda = (p, i, lista) => `<button data-ig="${lista}:${i}">${p.mp4 && autoVideo ? vid(p) : `<img src="${esc(p.img)}" alt="${esc(p.texto || '')}" loading="lazy" data-quitar="padre">${p.video ? '<span class="vid">▶</span>' : ''}`}${p.autor ? `<small>@${esc(p.autor)}</small>` : ''}</button>`;
const visto = 'IntersectionObserver' in window && new IntersectionObserver(es => es.forEach(e => {
  const v = e.target; if (e.isIntersecting) v.play().catch(() => {}); else v.pause();
}), { threshold: 0.6 });
const animar = box => visto && box.querySelectorAll('.gal video').forEach(v => visto.observe(v));

function verIg(p) {
  A.abrirModal(p.autor ? '@' + p.autor : 'Menorca live', p.mp4 ? vid(p, 'autoplay controls') : `<img src="${esc(p.img)}" alt="${esc(p.texto || '')}">`);
  const v = document.querySelector('#modal video'); if (v) v.play().catch(() => {});
  const cr = document.querySelector('#modal .credit');
  if (cr) cr.innerHTML = `${p.texto ? `<div class="igTxt">${esc(p.texto)}</div>` : ''}${fecha(p.fecha)} · <a href="${APP.web(p.permalink) || PERFIL}" target="_blank" rel="noopener">${t('Ver en Instagram')} ↗</a>`;
}

window.pintarGaleria = async function () {
  const box = $('#galeria');
  document.querySelectorAll('#galSeg button').forEach(b => b.classList.toggle('on', b.dataset.g === modo));
  if (modo === 'rec') { box.innerHTML = pintarCuentas(); return; }
  if (datos === undefined) box.innerHTML = `<p class="note">${t('Cargando…')}</p>`;
  const j = await cargar() || {}, propias = j.propias || [], etiq = j.etiquetadas || [];
  if (modo === 'sel') {
    const manuales = A.todasFotos().filter(f => f.id[0] === 'd');
    if (!manuales.length && !propias.length) { box.innerHTML = vacio(t('Muy pronto, las mejores fotos'), t('Aquí saldrán las fotos que publicamos en @menorca.live, con el nombre de su autor.')); return; }
    box.innerHTML = `<div class="gal">${propias.map((p, i) => celda(p, i, 'p')).join('')}${manuales.slice().reverse().map(f => `<button data-foto="${esc(f.id)}"><img src="${esc(f.src)}" alt="${esc(f.titulo)}" loading="lazy"><small>${A.autorDe(f) ? '@' + esc(A.autorDe(f)) : esc(f.titulo)}</small></button>`).join('')}</div>`;
  } else {
    if (!etiq.length) { box.innerHTML = vacio(t('De la comunidad'), t('Etiqueta a @menorca.live en tu foto de Menorca. Cuando aceptemos la etiqueta, saldrá aquí con tu nombre.')); return; }
    box.innerHTML = `<div class="gal">${etiq.map((p, i) => celda(p, i, 'e')).join('')}</div>`;
    box.insertAdjacentHTML('beforeend', `<p class="note">${t('Al etiquetar a @menorca.live nos das permiso para mostrar tu foto aquí y en nuestras redes, con tu nombre. Si quieres que la quitemos, escríbenos.')} <a href="mailto:menorcalive@gmail.com">menorcalive@gmail.com</a></p>`);
  }
  animar(box);
  if (j.actualizado) box.insertAdjacentHTML('beforeend', `<p class="note">${t('Actualizado')}: ${new Date(j.actualizado).toLocaleString(LANG, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>`);
};
$('#galSeg').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) { modo = b.dataset.g; pintarGaleria(); } });
$('#galeria').addEventListener('click', e => {
  const b = e.target.closest('[data-ig]'); if (!b) return;
  const [l, i] = b.dataset.ig.split(':'); verIg((l === 'p' ? datos.propias : datos.etiquetadas)[+i]);
});
}
