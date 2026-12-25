// Fichas de zona: todo lo que cambia de un sitio a otro (Menorca, León, cualquier lugar) está en una ficha.
// La app y los scripts leen siempre de window.FICHA, la zona que se está viendo.
//
// crearFicha({ … }) sirve igual para una ficha hecha a mano (ficha-menorca.js) que para una creada al momento a partir
// de un sitio buscado. Lo mínimo es id, nombre y limites; lo demás se calcula o queda vacío:
//   id, nombre            'menorca', 'Menorca'
//   limites               [[sur, oeste], [norte, este]]
//   centro, radio         [lat, lon] y km: desde dónde se pide la previsión y hasta dónde se está «en la zona»
//   vista                 lo que encuadra el mapa al empezar (si no, los límites)
//   tz                    zona horaria ('Europe/Madrid', 'Atlantic/Canary'…)
//   mar, costas           si tiene mar, y un punto de mar frente a cada costa { N, S, E, W }
//   subzonas, costaZona   las zonas del desplegable, cuál es la de cada costa y cuál la del interior
//   pueblos, rapidos      desde dónde salir, y los que salen como botón
//   miradores, playas, camaras, fotos, oscuros
//   lugares, servicios    monumentos, faros, caminos… y farmacias, supermercados…
//   actividades, malTiempo, ideas, trucos, guia   contenido de Planes
//   avisos, agenda, copia de dónde salen los avisos, los actos y la copia de la previsión (null = no hay)
//   enlaces, enlacesServicios, notasServicios, textos
// Lo usan también los scripts (scripts/ficha.mjs), por eso aquí solo se usa window.
{
const FICHAS = window.FICHAS = {};
const km = (a, b) => Math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * Math.cos(a[0] * Math.PI / 180));
const r2 = n => +n.toFixed(2);

// Rejilla del viento y las olas: 5 × 6 puntos que cubren la zona y un margen alrededor
function rejilla([[s, o], [n, e]]) {
  const mLat = Math.max(.1, (n - s) * .6), mLon = Math.max(.13, (e - o) * .5);
  return { lat0: r2(s - mLat), lon0: r2(o - mLon), dLat: (n - s + 2 * mLat) / 4, dLon: (e - o + 2 * mLon) / 5, filas: 5, columnas: 6 };
}

window.crearFicha = f => {
  const [[s, o], [n, e]] = f.limites, c = f.centro || [(s + n) / 2, (o + e) / 2], xy = c.map(x => x.toFixed(3));
  const base = {
    centro: c, radio: Math.max(10, km([s, o], [n, e]) / 2), vista: f.limites, dibujo: f.limites, tz: 'Europe/Madrid', silueta: null, etiqueta: f.id,
    mar: false, costas: {}, subzonas: [], costaZona: {}, interior: null, rejilla: rejilla(f.limites),
    pueblos: [], rapidos: [], miradores: [], playas: [], camaras: [], fotos: [], oscuros: [], lugares: null, servicios: [],
    actividades: [], malTiempo: [], ideas: [], trucos: [], guia: [],
    avisos: null, agenda: null, copia: null,
    vientos: ['Tramuntana', 'Gregal', 'Llevant', 'Xaloc', 'Migjorn', 'Garbí', 'Ponent', 'Mestral'],
    enlaces: {}, enlacesServicios: () => ({}), notasServicios: {}, nombresServicios: [], textos: {},
  };
  // Sin Object.assign: los datos que llegan más tarde (lugares, servicios) se leen con «get» y no se pueden copiar todavía
  for (const k in base) if (!(k in f)) f[k] = base[k];
  f.enlaces = { windy: `https://www.windy.com/${xy.join('/')}?${xy.join(',')},10`, meteoblue: `https://www.meteoblue.com/es/tiempo/semana/${xy[0]}N${c[1] < 0 ? xy[1].slice(1) + 'W' : xy[1] + 'E'}`, ...f.enlaces };
  // Lo que se guarda en el móvil va aparte en cada zona. Menorca conserva los nombres de siempre: así nadie pierde sus fotos ni sus ajustes
  f.llave = k => f.id === 'menorca' ? k : `zona:${f.id}:${k}`;
  // La hora que es allí, no la del móvil: '2026-12-25T13:05' (importa si se mira Canarias desde la península)
  const reloj = new Intl.DateTimeFormat('sv-SE', { timeZone: f.tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  f.local = (d = new Date()) => reloj.format(d).replace(' ', 'T');
  // Hacia dónde mira una playa, en grados
  f.rumbo = p => p.rumbo ?? { N: 0, E: 90, S: 180, W: 270 }[p.abierta];
  f.dentro = p => p.lat > s && p.lat < n && p.lon > o && p.lon < e;
  FICHAS[f.id] = f;
  if (!window.FICHA) window.FICHA = f;   // Menorca, si no hay otra elegida (zona-generica.js)
  return f;
};
}
