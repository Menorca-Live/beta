// "Voy a estar en Menorca": plan día a día según la previsión (hasta 7 días)
{
const A = window.APP, $ = A.$, t = A.t, esc = A.esc, MIRA = FICHA.miradores, PLAYAS = FICHA.playas, TX = FICHA.textos;
const ABRE = { N: 0, E: 90, S: 180, W: 270 }, ZONA = FICHA.costaZona;
const dif = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const hoyStr = () => FICHA.local().slice(0, 10);

let cfg = { desde: hoyStr(), dias: 3 };
try { const g = JSON.parse(localStorage.getItem(FICHA.llave('viaje')) || 'null'); if (g && g.desde >= hoyStr()) cfg = g; } catch {}

$('#vDesde').value = cfg.desde; $('#vDesde').min = hoyStr();
$('#vDias').innerHTML = [1, 2, 3, 4, 5, 6, 7].map(n => `<option value="${n}" ${n === cfg.dias ? 'selected' : ''}>${n} ${n === 1 ? t('día') : t('días')}</option>`).join('');
const guardar = () => { cfg = { desde: $('#vDesde').value || hoyStr(), dias: +$('#vDias').value }; try { localStorage.setItem(FICHA.llave('viaje'), JSON.stringify(cfg)); } catch {} pintarViaje(); };
$('#vDesde').onchange = guardar; $('#vDias').onchange = guardar;

// Ola más alta del día (solo la usan las zonas con mar de fondo)
const olaDia = dia => { const m = A.S.mar && A.S.mar.hourly; return m ? Math.max(0, ...m.wave_height.filter((x, j) => x != null && m.time[j].startsWith(dia))) : 0; };
function planDia(i) {
  const d = A.wx.daily, dir = d.wind_direction_10m_dominant[i], v = d.wind_speed_10m_max[i], lluvia = d.precipitation_probability_max[i] ?? 0, cod = d.weather_code[i];
  let zona, titulo, playas = [], idea;
  if (lluvia >= 60 || cod >= 61) {
    titulo = t('Día de pueblos y cultura'); zona = FICHA.interior;
    idea = t(TX.viajeLluvia);
  } else if (!FICHA.mar) {
    // Interior: sin costas que comparar
    const viento = v >= 40, calor = d.temperature_2m_max[i] >= 34, frio = d.temperature_2m_max[i] <= 6;
    titulo = t(viento ? 'Mucho viento: evita cumbres y crestas' : calor ? 'Mucho calor: sal temprano y busca sombra' : frio ? 'Día frío: abrígate y busca el sol' : 'Buen día para salir');
    const l = FICHA.ideas.slice(i * 3 % Math.max(1, FICHA.ideas.length)).slice(0, 3).map(x => A.esc(x.n));
    idea = l.length ? `${t('Por ejemplo')}: ${l.join(', ')}.` : A.viento(dir, v);
  } else if (v < 15 && FICHA.id !== 'menorca' && olaDia(d.time[i]) >= 1) {
    titulo = t('Mar con olas: cuidado al bañarte');
    idea = `${A.viento(dir, v)} · ${t('olas')} ${olaDia(d.time[i]).toFixed(1)} m`;
  } else if (v < 15) {
    titulo = t(TX.viajeCalma); zona = ZONA.N || Object.values(ZONA)[0];
    playas = PLAYAS.filter(p => p.zona === zona);
    idea = t(TX.viajeCalmaIdea);
  } else {
    const mejor = ['S', 'E', 'N', 'W'].filter(k => ZONA[k]).sort((a, b) => dif(dir, ABRE[b]) - dif(dir, ABRE[a]))[0];
    zona = ZONA[mejor]; titulo = t(i === 0 ? 'Hoy, mejor en el ' + zona : 'Mejor en el ' + zona);
    // Resguardadas del viento, primero las de la zona recomendada y luego las más protegidas
    playas = PLAYAS.filter(p => dif(dir, FICHA.rumbo(p)) >= 110)
      .sort((a, b) => ((b.zona === zona) - (a.zona === zona)) || (dif(dir, FICHA.rumbo(b)) - dif(dir, FICHA.rumbo(a))));
    idea = `${A.viento(dir, v)}: ${t('las playas abiertas al viento tendrán oleaje.')}`;
  }
  // Atardecer: nota en cada mirador si hay datos de detalle (3 días); si no, el mirador de atardecer más cercano a la zona
  const rk = i < 3 ? A.ranking('atardecer', i) : [];
  const sunset = A.soles()[i] || {};
  const mir = rk[0]?.m || MIRA.filter(m => m.mira !== 'amanecer').find(m => m.zona === zona) || MIRA[0];
  return { zona, titulo, playas: playas.slice(0, 3), idea, mir, nota: rk[0]?.n ?? sunset.n, dir, v, lluvia, cod, tmax: d.temperature_2m_max[i] };
}

window.pintarViaje = function () {
  const box = $('#viaje'); if (!A.wx) { box.innerHTML = `<p class="note">${t('Cargando la previsión…')}</p>`; return; }
  const fechas = A.wx.daily.time, ini = fechas.indexOf(cfg.desde);
  if (ini < 0) { box.innerHTML = `<p class="note">${t('La previsión llega hasta')} ${A.nomDia(fechas[fechas.length - 1], 9)}. ${t('Elige un día de inicio dentro de la próxima semana.')}</p>`; return; }
  const idx = fechas.map((_, i) => i).slice(ini, ini + cfg.dias), faltan = cfg.dias - idx.length;
  box.innerHTML = idx.map((i, n) => {
    const p = planDia(i), z = A.zonaDe(p.zona || 'interior');
    return `<div class="dia">
      <div class="dHead"><b>${t('Día')} ${n + 1} · ${A.nomDia(fechas[i], i)}</b><span>${A.WMO(p.cod)} · ${Math.round(p.tmax)}° · ${t('Lluvia')} ${p.lluvia}%</span></div>
      <h3 style="color:${z.color}">${p.titulo}</h3>
      <p>${p.idea}</p>
      ${p.playas.length ? `<p><b>${t('Playas')}:</b> ${p.playas.map(x => esc(x.nombre)).join(', ')}</p>` : ''}
      <p><b>${t('Atardecer')}:</b> <a href="#" data-plan="${MIRA.indexOf(p.mir)}">${esc(p.mir.nombre)}</a>${p.nota != null ? ` · <span style="color:${A.colNota(p.nota)}">${p.nota}/100 ${A.etiqueta(p.nota).toLowerCase()}</span>` : ''}</p>
      ${FICHA.camaras.length ? `<button class="zBtn" data-vz="${p.zona}">${t('Ver cámaras de la zona')} · ${t(z.nombre)}</button>` : ''}
    </div>`;
  }).join('') + (faltan > 0 ? `<p class="note">${t('Días sin previsión todavía: {n}. Vuelve a mirarlo más cerca de la fecha.', { n: faltan })}</p>` : '');
  box.querySelectorAll('[data-vz]').forEach(b => b.onclick = () => A.elegirZona(b.dataset.vz));
  box.querySelectorAll('a[data-plan]').forEach(a => a.addEventListener('click', e => e.preventDefault()));
};
pintarViaje();
}

// Botón «¿Vienes unos días?» del mapa (antes era un <script> dentro de index.html; fuera por la CSP)
document.getElementById('irViaje').onclick = () => { APP.ir('tiempo'); setTimeout(() => document.getElementById('viajeSec').scrollIntoView({ behavior: 'smooth' }), 80); };
