// Mini calendario de Planes: próximos actos de Menorca (agenda.json, lo genera cada día la acción "Agenda").
// Tira de 14 días; al tocar un día salen sus actos. Los programas largos (Navidad, exposiciones…) van aparte, "En curso".
{
const A = window.APP, $ = A.$, esc = A.esc, t = A.t, LANG = window.LANG;
const DIAS = 14, LARGO = 4;   // un acto de más de LARGO días cuenta como "en curso"
const AGENDA_WEB = FICHA.agenda && FICHA.agenda.web;   // agenda completa de la fuente
let datos, sel = 0, todos = false;

const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dif = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const largo = a => dif(a.ini, a.fin) > LARGO;
const fechaTxt = (f, op) => new Date(f + 'T12:00').toLocaleDateString(LANG, op);

async function cargar() {
  if (datos !== undefined) return datos;
  try {
    if (!FICHA.agenda) return null;
    const k = FICHA.llave('agenda'), g = JSON.parse(localStorage.getItem(k) || 'null');
    // Se guarda en el móvil 6 horas: la agenda solo cambia una vez al día
    if (g && Date.now() - g.t < 6 * 36e5) return datos = g.j;
    const j = await fetch(ENTORNO.datos + 'agenda.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null);
    if (j) localStorage.setItem(k, JSON.stringify({ t: Date.now(), j }));
    datos = j || g?.j || null;
  } catch { datos = null; }
  return datos;
}

const fila = (a, i) => `<button class="row agActo" data-ag="${i}"><span class="plIco">${ICO(a.ico || 'calendar-days')}</span><div><b>${esc(a.n)}</b><span>${[a.h, a.pueblo || a.lugar].filter(Boolean).map(esc).join(' · ')}${largo(a) ? ` · ${t('hasta el')} ${fechaTxt(a.fin, { day: 'numeric', month: 'short' })}` : ''}</span></div></button>`;

function verActo(a) {
  const cuando = a.ini === a.fin ? fechaTxt(a.ini, { weekday: 'long', day: 'numeric', month: 'long' }) + (a.h ? ` · ${a.h}` : '')
    : `${fechaTxt(a.ini, { day: 'numeric', month: 'short' })} – ${fechaTxt(a.fin, { day: 'numeric', month: 'short' })}${a.h ? ` · ${a.h}` : ''}`;
  const donde = [a.lugar, a.pueblo].filter(Boolean).filter((x, i, l) => i === 0 || !l[0].includes(x));
  const q = encodeURIComponent([a.lugar, a.pueblo, FICHA.nombre].filter(Boolean).join(', '));
  A.abrirModal(t('Agenda'), `<div class="about plDet">
    <div class="plCab"><span class="plIco">${ICO(a.ico || 'calendar-days')}</span><div><b>${esc(a.n)}</b><span>${esc(t(a.tipo || 'otros').replace(/^./, c => c.toUpperCase()))}</span></div></div>
    <p class="plMot">${ICO('calendar')} ${esc(cuando)}</p>
    ${donde.length ? `<p class="plMot">${ICO('map-pin')} ${esc(donde.join(' · '))}</p>` : ''}
    <div class="plBotones">${a.ll ? `<button class="btn" id="agMapa">${t('Ver en el mapa')}</button>` : ''}<a class="btn alt" href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">${t('Cómo llegar')} ↗</a></div>
    <p class="note">${t('Horarios y precios pueden cambiar.')} <a href="${APP.web(a.url) || AGENDA_WEB}" target="_blank" rel="noopener">${t('Más información')} ↗</a></p></div>`);
  const b = document.getElementById('agMapa');
  if (b) b.onclick = () => {
    $('#mClose').click(); A.ir('mapa');
    const m = L.marker(a.ll, { icon: L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 15], html: `<div class="reco">${ICO(a.ico || 'calendar-days')}</div>` }) }).bindPopup(`<b>${esc(a.n)}</b><br>${esc(a.pueblo || '')}`).addTo(A.map).openPopup();
    setTimeout(() => A.map.setView(a.ll, 14), 80);
    A.map.once('popupclose', () => A.map.removeLayer(m));
  };
}

let lista = [];
window.pintarAgenda = async function () {
  const box = document.getElementById('plAgenda'); if (!box) return;
  const j = await cargar(); if (!document.body.contains(box)) return;
  const actos = (j?.actos || []);
  if (!actos.length) { box.innerHTML = ''; return; }
  const hoy = new Date(), dias = Array.from({ length: DIAS }, (_, i) => ymd(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i)));
  const delDia = f => actos.filter(a => !largo(a) && a.ini <= f && a.fin >= f);
  const f = dias[sel], hoyL = delDia(f), curso = actos.filter(a => largo(a) && a.ini <= f && a.fin >= f);
  lista = [...hoyL, ...curso];
  const tira = dias.map((d, i) => { const n = delDia(d).length; return `<button class="agDia${i === sel ? ' on' : ''}${n ? '' : ' vacio'}" data-agd="${i}"><small>${i === 0 ? t('Hoy') : fechaTxt(d, { weekday: 'short' })}</small><b>${new Date(d + 'T12:00').getDate()}</b><i>${n ? '•'.repeat(Math.min(n, 3)) : ''}</i></button>`; }).join('');
  const MAX = 4, verTodos = todos || hoyL.length <= MAX + 1;
  box.innerHTML = `<div class="sec"><h3>${ICO('calendar-days')} ${t('Agenda')}</h3><small>${esc(fechaTxt(f, { weekday: 'long', day: 'numeric', month: 'long' }))}</small></div>
    <div class="agTira">${tira}</div>
    <div class="list">${hoyL.length ? hoyL.slice(0, verTodos ? 99 : MAX).map((a, i) => fila(a, i)).join('') : `<p class="note">${t('Nada en la agenda este día.')}</p>`}</div>
    ${verTodos ? '' : `<button class="btn alt agMas" data-agmas>${t('Ver todo')} (${hoyL.length})</button>`}
    ${curso.length ? `<details class="agCurso"><summary>${ICO('sparkles')} ${t('En curso')}: ${curso.length}</summary><div class="list">${curso.map((a, i) => fila(a, hoyL.length + i)).join('')}</div></details>` : ''}
    <p class="note agFuente">${t('Agenda de Ocio en Menorca, que también recoge los actos de los ayuntamientos.')} <a href="${AGENDA_WEB}" target="_blank" rel="noopener">${t('Ver la agenda completa')} ↗</a></p>`;
};

document.addEventListener('click', e => {
  const d = e.target.closest('[data-agd]'); if (d) { sel = +d.dataset.agd; todos = false; pintarAgenda(); return; }
  if (e.target.closest('[data-agmas]')) { todos = true; pintarAgenda(); return; }
  const a = e.target.closest('[data-ag]'); if (a) verActo(lista[+a.dataset.ag]);
});
}
