// Pestaña Noche: luna, fases, cielo oscuro y Vía Láctea
{
const A = window.APP, $ = A.$, t = A.t, hm = A.hm, AS = window.ASTRO, MIRA = FICHA.miradores;
const [LAT, LON] = FICHA.centro, OSCUROS = FICHA.oscuros;

function luna(fr, fase, r = 60) {
  const k = 2 * fr - 1, rx = Math.abs(k) * r, crece = fase < .5;
  const lit = fr < .01 ? '' : fr > .99 ? `<circle r="${r}" fill="#f4f1e6"/>` : `<path d="M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx} ${r} 0 0 ${k > 0 ? 1 : 0} 0 ${-r}z" fill="#f4f1e6" ${crece ? '' : 'transform="scale(-1,1)"'}/>`;
  return `<svg viewBox="${-r - 4} ${-r - 4} ${2 * r + 8} ${2 * r + 8}" aria-hidden="true"><circle r="${r}" fill="#2a3346"/>${lit}<circle r="${r}" fill="none" stroke="#ffffff22"/></svg>`;
}
const dia = (d, opt = { weekday: 'short', day: 'numeric', month: 'short' }) => d.toLocaleDateString(window.LANG, opt);
function proximas() {
  // Próxima luna llena y nueva (busca el máximo y mínimo de iluminación hora a hora)
  let llena = null, nueva = null, prev = AS.iluminacion(new Date()).fraccion, sub = null;
  for (let h = 1; h < 24 * 32 && (!llena || !nueva); h++) {
    const d = new Date(Date.now() + h * 3600000), f = AS.iluminacion(d).fraccion, s = f > prev;
    if (sub !== null && sub && !s && !llena) llena = d;
    if (sub !== null && !sub && s && !nueva) nueva = d;
    sub = s; prev = f;
  }
  return { llena, nueva };
}
function nubesNoche(fecha) {
  const wx = A.wx; if (!wx) return null;
  const d = new Date(fecha); d.setDate(d.getDate() + 1); d.setHours(0, 0, 0, 0);
  const p = x => String(x).padStart(2, '0'), k = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T00:00`, i = wx.hourly.time.indexOf(k);
  return i < 0 ? null : wx.hourly.cloud_cover[i];
}
window.pintarNoche = function () {
  const hoy = new Date(), il = AS.iluminacion(hoy), lu = AS.horasLuna(hoy, LAT, LON), n0 = AS.noche(hoy, LAT, LON), px = proximas();
  const noches = Array.from({ length: 10 }, (_, i) => { const f = new Date(); f.setDate(f.getDate() + i); return { f, ...AS.noche(f, LAT, LON), nubes: nubesNoche(f) }; });
  const conVL = noches.find(x => x.vlIni);
  $('#nocheHero').innerHTML = `
    <div class="moon">${luna(il.fraccion, il.fase)}</div>
    <div><h2>${t(AS.nombreFase(il.fase))}</h2><p class="big2">${Math.round(il.fraccion * 100)}% ${t('iluminada')}</p>
    <p>${t('Sale')} ${hm(lu.sale)} · ${t('Se pone')} ${hm(lu.pone)}</p>
    <p class="soft">${t('Luna llena')}: ${px.llena ? dia(px.llena) : '–'} · ${t('Luna nueva')}: ${px.nueva ? dia(px.nueva) : '–'}</p></div>`;
  $('#nocheHoy').innerHTML = `
    <div><span>${t('Noche cerrada')}</span><b>${hm(n0.ini)}–${hm(n0.fin)}</b></div>
    <div><span>${t('Cielo oscuro sin luna')}</span><b>${n0.oscuroH.toFixed(1)} h</b></div>
    <div><span>${t('Núcleo de la Vía Láctea')}</span><b>${n0.vlIni ? `${hm(n0.vlIni)}–${hm(n0.vlFin)}` : t('No visible')}</b></div>
    <div><span>${t('Nubes a medianoche')}</span><b>${noches[0].nubes != null ? noches[0].nubes + '%' : '–'}</b></div>`;
  $('#vlNota').textContent = conVL ? `${t('Próxima noche con el núcleo visible')}: ${dia(conVL.f)}, ${hm(conVL.vlIni)}–${hm(conVL.vlFin)}.` : FICHA.id !== 'menorca' ? t('Ahora no se ve de noche. Su temporada va de marzo a octubre.') : t('Ahora el núcleo de la Vía Láctea no se ve de noche desde Menorca. Su temporada va de marzo a octubre, y la mejor de junio a agosto, mirando al sur.');
  $('#noches').innerHTML = noches.map((x, i) => {
    const buena = x.oscuroH >= 3 && (x.nubes == null || x.nubes < 30);
    return `<div class="row"><span class="mini">${luna(x.fraccion, x.fase, 12)}</span><div><b>${i === 0 ? t('Esta noche') : dia(x.f, { weekday: 'short', day: 'numeric' })}</b><span>${Math.round(x.fraccion * 100)}% · ${x.oscuroH.toFixed(1)} h ${t('oscuras')}${x.vlIni ? ` · VL ${hm(x.vlIni)}` : ''}</span></div><div class="r">${x.nubes != null ? `<span>${t('Nubes')} ${x.nubes}%</span><br>` : ''}<span class="${buena ? 'ok' : ''}">${buena ? t('Buena para estrellas') : x.oscuroH < 1 ? t('Mucha luna') : ''}</span></div></div>`;
  }).join('');
  $('#oscuros').innerHTML = MIRA.filter(m => OSCUROS.includes(m.nombre)).map(m => `<div class="row" data-plan="${MIRA.indexOf(m)}" style="cursor:pointer"><span class="dot" style="background:#8a5cc7"></span><div><b>${A.esc(m.nombre)}</b><span>${A.esc(t(m.nota))}</span></div><div class="r">${t('Cómo llegar')} →</div></div>`).join('');
};
}
