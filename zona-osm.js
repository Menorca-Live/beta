// Crea la ficha de cualquier lugar con datos abiertos: Wikidata (CC0) y Wikipedia (CC BY-SA: de ahí solo se usan el nombre,
// la posición y el enlace) dan lo conocido y responden rápido; OpenStreetMap (ODbL) completa con miradores, cumbres y servicios,
// pero sus servidores públicos se saturan a menudo. Aquí no se pide nada por red: solo se preparan las consultas y se
// ordenan las respuestas. Lo usan buscador.js (en el móvil) y scripts/zona.mjs (para las zonas que van ya preparadas, como León).
{
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111.2, (a.lon - b.lon) * 111.2 * Math.cos(a.lat * Math.PI / 180));
const r5 = n => Math.round(n * 1e5) / 1e5;
const plano = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const LADO = 45;   // km como mucho desde el centro hasta el borde: una zona más grande tarda demasiado y no cabe en el móvil

// Límites de una zona: un cuadrado de «medio» km hacia cada lado
const cuadro = (lat, lon, medio) => { const m = Math.min(LADO, medio), a = m / 111.2, b = m / (111.2 * Math.cos(lat * Math.PI / 180)); return [[r5(lat - a), r5(lon - b)], [r5(lat + a), r5(lon + b)]]; };
const caja = ([[s, o], [n, e]]) => [s, o, n, e].join(',');

// 1) Qué ver. La línea de costa solo se pide junto a las playas: sirve para saber hacia dónde miran
const consultaSitios = lim => `[out:json][timeout:25][bbox:${caja(lim)}];
nwr["tourism"="viewpoint"]["name"];out center tags 80;
nwr["tourism"="museum"]["name"];out center tags 50;
node["natural"="peak"]["name"]["ele"];out tags center 150;
nwr["historic"~"^(castle|monument|archaeological_site|fort|city_gate|monastery|ruins|tower|church|aqueduct|bridge)$"]["name"];out center tags 150;
nwr["man_made"="lighthouse"]["name"];out center tags 30;
node["place"~"^(city|town|village)$"]["name"];out tags center 150;
nwr["natural"="beach"]["name"]->.b;.b out center tags 80;
way(around.b:150)["natural"="coastline"];out geom qt 60;`;
// 2) Servicios, solo cerca del centro
const consultaServicios = (lat, lon) => `[out:json][timeout:25][bbox:${caja(cuadro(lat, lon, 6))}];
nwr["amenity"~"^(pharmacy|hospital|clinic|police|bus_station|ferry_terminal)$"];out center tags 160;
nwr["shop"~"^(supermarket|sports|outdoor|electronics|doityourself|laundry)$"]["name"];out center tags 160;`;

const TIPO = { supermarket: 'super', sports: 'deporte', outdoor: 'deporte', electronics: 'electro', doityourself: 'casa', laundry: 'lava', pharmacy: 'farmacia', hospital: 'hospital', clinic: 'medico', police: 'policia', bus_station: 'bus', ferry_terminal: 'aero' };
const SIN_NOMBRE = { farmacia: 'Farmacia', lava: 'Lavandería' };
function servicios(elementos) {
  const out = [];
  for (const e of elementos) {
    const t = e.tags || {}, c = e.center || e; let k = TIPO[t.amenity] || TIPO[t.shop]; if (!k || c.lat == null) continue;
    let n = (t['name:es'] || t.name || '').trim();
    if (k === 'policia') { if (/guardia civil/i.test(n)) { k = 'gc'; n = 'Guardia Civil'; } else n = /nacional/i.test(n) ? 'Policía Nacional' : /local|municipal/i.test(n) ? 'Policía Local' : n; }
    n = n || SIN_NOMBRE[k]; if (!n) continue;
    const p = { n, k, lat: r5(c.lat), lon: r5(c.lon) };
    if (t.amenity === 'bus_station' || k === 'aero') p.top = 1;
    if (t.amenity === 'ferry_terminal') p.barco = 1;
    if (t['addr:street']) p.d = t['addr:street'] + (t['addr:housenumber'] ? ', ' + t['addr:housenumber'] : '');
    if (/\d:\d\d|24\/7/.test(t.opening_hours || '') && !t.opening_hours.includes('"')) p.h = t.opening_hours;
    const tel = (t.phone || t['contact:phone'] || '').split(';')[0].trim(); if (/^\+?[\d ]{9,}$/.test(tel)) p.t = tel.replace(/^\+34 ?/, '');
    const web = t.website || t['contact:website'] || ''; if (/^https?:\/\//.test(web)) p.w = web;
    if (!out.some(o => o.k === p.k && plano(o.n) === plano(p.n) && km(o, p) < .1)) out.push(p);
  }
  return out;
}

// Hacia dónde mira una playa (0 = norte, 90 = este…). En OpenStreetMap la costa se dibuja con el agua a la derecha:
// se hace la media de los tramos a menos de 400 m, y los más cercanos cuentan más. null si no hay costa cerca o no está claro.
function rumbo(p, costa) {
  let x = 0, y = 0, tot = 0; const cos = Math.cos(p.lat * Math.PI / 180);
  for (const l of costa) for (let i = 1; i < l.length; i++) {
    const a = l[i - 1], b = l[i]; if (!a || !b) continue;
    const d = km(p, { lat: (a.lat + b.lat) / 2, lon: (a.lon + b.lon) / 2 }); if (d > .4) continue;
    const dx = (b.lon - a.lon) * cos, dy = b.lat - a.lat, w = 1 / (.05 + d);   // derecha de (dx, dy) = (dy, -dx)
    x += dy * w; y -= dx * w; tot += Math.hypot(dx, dy) * w;
  }
  return tot && Math.hypot(x, y) > tot * .3 ? Math.round((Math.atan2(x, y) * 180 / Math.PI + 360) % 360) : null;
}
const LADOS = { N: ['norte', 'Norte', '#2f7dd1', 0], E: ['este', 'Este', '#d9574a', 90], S: ['sur', 'Sur', '#e8a33b', 180], W: ['oeste', 'Oeste', '#8a5cc7', 270] };
const ladoDe = r => ['N', 'E', 'S', 'W'][Math.round(r / 90) % 4];
const media = (l, k) => l.reduce((s, p) => s + p[k], 0) / l.length;

// Sin repetidos: el mismo nombre (sin contar números: «Mirador 1», «Mirador 2») a menos de «d» km
const unicos = (l, d) => l.filter((p, i) => { const sin = n => plano(n).replace(/ \d+$/, '').replace(/ (de|del|la|el|los|las|d|l)(?= )/g, ''), a = sin(p.n); return !l.slice(0, i).some(q => { const b = sin(q.n), k = km(p, q); return (a === b && k < d) || (k < .15 && (a.startsWith(b) || b.startsWith(a))); }); });

// 3) Wikidata: playas, faros, castillos, museos, iglesias, monumentos, cumbres y municipios, por su tipo
const TIPO_WD = { Q40080: 'playa', Q39715: 'faro', Q6017969: 'mirador', Q8502: 'cumbre', Q33506: 'museo', Q207694: 'museo', Q2074737: 'pueblo', Q23413: 'monumento', Q57821: 'monumento', Q16560: 'monumento', Q2977: 'monumento', Q56242215: 'monumento', Q163687: 'monumento', Q120560: 'monumento', Q16748868: 'monumento', Q92026: 'monumento', Q4989906: 'monumento', Q12518: 'monumento', Q44613: 'monumento', Q16970: 'monumento', Q839954: 'monumento', Q12280: 'monumento' };
const FLOJO = new Set(['Q16970', 'Q839954', 'Q12280']);   // iglesias, yacimientos y puentes hay a cientos: solo los que tienen artículo
const urlWikidata = l => 'https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(`SELECT ?i ?iLabel ?c ?t ?alt ?hab ?w ?s WHERE {
SERVICE wikibase:around { ?i wdt:P625 ?c. bd:serviceParam wikibase:center "Point(${l.lon.toFixed(4)} ${l.lat.toFixed(4)})"^^geo:wktLiteral; wikibase:radius "${Math.round((l.limites[1][0] - l.limites[0][0]) * 111.2 / 2 * 1.2)}". }
VALUES ?t { ${Object.keys(TIPO_WD).map(q => 'wd:' + q).join(' ')} } ?i wdt:P31 ?t; wikibase:sitelinks ?s.
OPTIONAL { ?i wdt:P2044 ?alt } OPTIONAL { ?i wdt:P1082 ?hab } OPTIONAL { ?w schema:about ?i; schema:isPartOf <https://es.wikipedia.org/> }
SERVICE wikibase:label { bd:serviceParam wikibase:language "es,ca,gl,eu,en". } } LIMIT 700`);
const filasWd = j => (j && j.results && j.results.bindings || []).map(x => {
  const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(x.c && x.c.value), q = x.t.value.split('/').pop(), n = x.iLabel ? x.iLabel.value : '';
  if (!m || !n || /^Q\d+$/.test(n) || (FLOJO.has(q) && !x.w)) return null;
  return { k: TIPO_WD[q], n: n[0].toUpperCase() + n.slice(1).replace(/ \([^)]*\)$/, ''), lat: r5(+m[2]), lon: r5(+m[1]), alt: x.alt ? Math.round(+x.alt.value) : 0, hab: x.hab ? +x.hab.value : 0, web: x.w && x.w.value, s: x.s ? +x.s.value : 0 };   // s: en cuántas Wikipedias sale, para poner delante lo más conocido
}).filter(Boolean);

// 4) Hacia dónde mira una playa cuando no hay línea de costa: alturas de 8 puntos a 700 m (0 = mar). 12 playas por petición
const urlsAltura = ps => { const out = []; for (let i = 0; i < ps.length && i < 24; i += 12) { const la = [], lo = []; for (const p of ps.slice(i, i + 12)) for (let g = 0; g < 360; g += 45) { const a = g * Math.PI / 180; la.push((p.lat + Math.cos(a) * .7 / 111.2).toFixed(4)); lo.push((p.lon + Math.sin(a) * .7 / 111.2 / Math.cos(p.lat * Math.PI / 180)).toFixed(4)); } out.push(`https://api.open-meteo.com/v1/elevation?latitude=${la}&longitude=${lo}`); } return out; };
const clavePl = p => p.lat + ',' + p.lon;
function rumbosDe(ps, respuestas) {
  const out = {};
  ps.slice(0, 24).forEach((p, i) => {
    const e = respuestas[Math.floor(i / 12)], h = e && e.elevation && e.elevation.slice(i % 12 * 8, i % 12 * 8 + 8); if (!h || h.length < 8) return;
    let x = 0, y = 0, n = 0; h.forEach((v, j) => { if (v <= 0) { const a = j * Math.PI / 4; x += Math.sin(a); y += Math.cos(a); n++; } });
    if (n && n < 8 && Math.hypot(x, y) > .5) out[clavePl(p)] = Math.round((Math.atan2(x, y) * 180 / Math.PI + 360) % 360);
  });
  return out;
}

// 5) Datos de toda España ya preparados (carpeta espana/, un archivo por cuadro de medio grado; los hace beta-bot/espana.py).
//    Son la vía normal; Overpass queda para cuando no se puedan leer.
const cuadrosDe = ([[s, o], [n, e]], paso, hay) => { const out = []; for (let a = Math.floor(s / paso); a <= Math.floor(n / paso); a++) for (let b = Math.floor(o / paso); b <= Math.floor(e / paso); b++) if (hay.includes(a + '_' + b)) out.push(a + '_' + b); return out; };
const ETIQUETAS = { mirador: { tourism: 'viewpoint' }, museo: { tourism: 'museum' }, cumbre: { natural: 'peak' }, playa: { natural: 'beach' }, faro: { man_made: 'lighthouse' }, monumento: { historic: 'yes' }, pueblo: { place: 'village' } };
const sitiosDe = cuadros => cuadros.flatMap(c => Object.keys(ETIQUETAS).flatMap(k => (c[k] || []).map(x => ({ lat: x[1], lon: x[2], tags: { ...ETIQUETAS[k], name: x[0], ...(k === 'cumbre' ? { ele: x[3] } : k === 'pueblo' ? { population: x[3] } : k === 'museo' ? { website: x[5] } : k === 'playa' ? { rumbo: x[3] || 0 } : { wikidata: x[3] }) } }))));
const conocidosDe = cuadros => cuadros.flat().map(([k, n, lat, lon, s, w, alt, hab]) => ({ k, n, lat, lon, s: s || 0, web: w ? 'https://es.wikipedia.org/wiki/' + w : undefined, alt: alt || 0, hab: hab || 0 }));
// Servicios: cerca del centro; hospitales, estaciones, puertos y aeropuertos, de toda la zona
function serviciosDe(cuadros, centro) {
  const out = [];
  for (const k of ['farmacia', 'super', 'hospital', 'medico', 'policia', 'bus', 'barco', 'aero', 'lava', 'deporte', 'electro', 'casa']) {
    const lejos = ['hospital', 'bus', 'barco', 'aero'].includes(k) ? 45 : k === 'policia' || k === 'medico' ? 15 : 8;
    cuadros.flatMap(c => c[k] || []).map(x => ({ x, d: km(centro, { lat: x[1], lon: x[2] }) })).filter(o => o.d < lejos).sort((a, b) => a.d - b.d).slice(0, 50).forEach(({ x: [n, lat, lon, d, t, w] }) => {
      const p = { n, k, lat, lon }; if (d) p.d = d; if (t) p.t = t; if (w) p.w = w;
      if (k === 'barco') { p.k = 'aero'; p.barco = 1; }
      if (k === 'barco' || k === 'aero' || k === 'bus') p.top = 1;
      if (k === 'policia' && /guardia civil/i.test(n)) p.k = 'gc';
      out.push(p);
    });
  }
  return { hechos: out };
}

/* wd: filas de Wikidata · rumbos: orientación de playas ya calculada con las alturas
   lugar: { id, nombre, region, lat, lon, tz, limites } · sitios y serv: elementos de Overpass (null = no han llegado) · wiki: páginas de Wikipedia */
function construir(lugar, sitios, serv, wiki, wd = [], rumbos = {}) {
  const [[s, o], [n, e]] = lugar.limites, dentro = p => p.lat > s && p.lat < n && p.lon > o && p.lon < e, aqui = { lat: lugar.lat, lon: lugar.lon };
  const L = { mirador: [], museo: [], cumbre: [], monumento: [], faro: [], playa: [], pueblo: [] }, costa = [];
  for (const x of sitios || []) {
    const t = x.tags || {}, c = x.center || x;
    if (t.natural === 'coastline') { if (x.geometry) costa.push(x.geometry); continue; }
    const nom = (t['name:es'] || t.name || '').trim(); if (!nom || c.lat == null) continue;
    const p = { n: nom, lat: r5(c.lat), lon: r5(c.lon), wiki: !!(t.wikipedia || t.wikidata) }; if (!dentro(p)) continue;
    if (t.tourism === 'viewpoint') L.mirador.push(p);
    else if (t.tourism === 'museum') L.museo.push({ ...p, w: t.website || t['contact:website'] });
    else if (t.natural === 'peak') L.cumbre.push({ ...p, alt: Math.round(parseFloat(t.ele)) || 0 });
    else if (t.man_made === 'lighthouse') L.faro.push(p);
    else if (t.natural === 'beach') L.playa.push(t.rumbo != null ? { ...p, r: t.rumbo } : p);
    else if (t.place) L.pueblo.push({ ...p, hab: +t.population || { city: 50000, town: 8000, village: 300 }[t.place] || 0 });
    else if (t.historic) L.monumento.push({ ...p, h: t.historic });
  }
  for (const w of wd) {
    if (!dentro(w)) continue;
    const { k, alt, hab, ...p } = w; if (!p.web) delete p.web;
    L[k].push({ ...p, wiki: true, ...(p.web ? { fama: 1 } : {}), ...(k === 'cumbre' ? { alt } : k === 'pueblo' ? { hab } : {}) });
  }
  // Wikipedia: por el título y la descripción se sabe qué es cada sitio
  for (const w of wiki || []) {
    const c = w.coordinates && w.coordinates[0]; if (!c) continue;
    const nom = w.title.replace(/ \([^)]*\)$/, ''), d = plano(w.title + ' ' + (w.description || '')), p = { n: nom, lat: r5(c.lat), lon: r5(c.lon), wiki: true, web: 'https://es.wikipedia.org/wiki/' + encodeURIComponent(w.title.replace(/ /g, '_')) };
    if (!dentro(p) || /desaparecid|demolid|derribad|estacion|instituto|colegio|escuela|equipo|club|barrio|calle|avenida|periodico|empresa|hotel|estadio|batalla|incendio|deporte|deportiv|accidente|atentado|diocesis|partido judicial/.test(d)) continue;
    const k = /\bmirador\b/.test(d) ? 'mirador' : /\bmuseo|pinacoteca/.test(d) ? 'museo' : /\bfaro\b/.test(d) ? 'faro' : /\bplaya\b/.test(d) ? 'playa'
      : /castillo|alcazar|alcazaba|palacio|catedral|iglesia|basilica|colegiata|monasterio|convento|ermita|santuario|muralla|puente|torre\b|yacimiento|acueducto|castro\b|dolmen|teatro romano|anfiteatro|arco\b|monumento|fortaleza|ruinas|casa (consistorial|de)/.test(d) ? 'monumento' : null;
    // Wikipedia no dice en cuántos idiomas sale: se calcula a ojo por lo que es
    if (k) L[k].push({ ...p, fama: 1, s: /catedral|alcazar|acueducto|patrimonio de la humanidad/.test(d) ? 25 : /basilica|alcazaba|muralla|teatro romano|anfiteatro/.test(d) ? 12 : /castillo|monasterio|dolmen/.test(d) ? 6 : 2 });
  }
  // Primero lo conocido: si está en las dos fuentes, se queda la ficha con enlace
  const lista = (k, d) => unicos(L[k].sort((a, b) => (b.s || 0) - (a.s || 0) || (b.fama || 0) - (a.fama || 0) || b.wiki - a.wiki || (k === 'mirador' ? /mirador|miradoiro|begirato/i.test(b.n) - /mirador|miradoiro|begirato/i.test(a.n) : 0) || km(aqui, a) - km(aqui, b)), d);
  const lejos = (l, d) => l.filter((p, i) => !l.slice(0, i).some(q => km(p, q) < d));
  const mirador = lista('mirador', 1), museo = lejos(lista('museo', .6), .03), faro = lejos(lista('faro', 1), .6), monumento = lejos(lista('monumento', 3), .03), playa = lejos(lista('playa', 1), .12);
  const cumbre = unicos(L.cumbre.sort((a, b) => b.alt - a.alt), 2);
  const sitio = p => ({ n: p.n, lat: p.lat, lon: p.lon, ...(p.web ? { web: p.web } : {}) });

  // Playas con orientación: solo esas entran en la recomendación según el viento
  // Las playas de Wikidata y Wikipedia no traen orientación: se coge la de la misma playa (o la de al lado) en los datos de España
  const conR = L.playa.filter(p => p.r != null), rDe = p => { if (p.r != null) return p.r; let m = null, dm = .6; for (const q of conR) { const d = km(p, q); if (d < dm) { dm = d; m = q.r; } } return m; };
  const sinRumbo = [], playas = playa.map(p => { const hecho = rDe(p); if (hecho === 0) return null;
    const r = hecho ? hecho % 360 : rumbo(p, costa) ?? rumbos[clavePl(p)]; if (r == null) { sinRumbo.push({ lat: p.lat, lon: p.lon }); return null; } const a = ladoDe(r); return { nombre: p.n, zona: LADOS[a][0], lat: p.lat, lon: p.lon, abierta: a, rumbo: r }; }).filter(Boolean).slice(0, 40);
  const costas = {}, costaZona = {}, subzonas = [];
  for (const k in LADOS) {
    const l = playas.filter(p => p.abierta === k); if (!l.length) continue;
    const [id, nombre, color, g] = LADOS[k], la = media(l, 'lat'), lo = media(l, 'lon'), a = g * Math.PI / 180;
    costaZona[k] = id; subzonas.push({ id, nombre, color, centro: [r5(la), r5(lo)], zoom: 12 });
    costas[k] = [r5(la + Math.cos(a) * .05), r5(lo + Math.sin(a) * .05 / Math.cos(la * Math.PI / 180))];
  }
  // Miradores (12 como mucho: cada uno pide su previsión): los que lo son, faros y cumbres altas, y siempre el propio lugar
  const mira = [{ n: lugar.nombre, ...aqui, nota: 'Centro' }, ...mirador.slice(0, 7).map(p => ({ ...p, nota: 'Mirador' })), ...faro.slice(0, 3).map(p => ({ ...p, nota: 'Faro' })), ...cumbre.slice(0, 5).map(p => ({ ...p, nota: 'Cumbre', alt: p.alt }))].slice(0, 12)
    .map(p => ({ nombre: p.n, zona: 'interior', lat: p.lat, lon: p.lon, mira: 'ambos', nota: p.nota, ...(p.alt ? { alt: p.alt } : {}) }));
  const cerca = unicos(L.pueblo, 6).filter(p => km(p, aqui) > .8).sort((a, b) => b.hab - a.hab || km(aqui, a) - km(aqui, b)).slice(0, 40).map(p => ({ nombre: p.n, lat: p.lat, lon: p.lon }));
  const pueblos = [{ nombre: lugar.nombre, ...aqui }, ...cerca.filter((p, i) => p.nombre !== lugar.nombre && cerca.findIndex(q => q.nombre === p.nombre) === i)];
  const puebloDe = p => pueblos.reduce((m, x) => km(p, x) < km(p, m) ? x : m).nombre;
  const ICOS = [[/castillo|alc[aá]zar|fortaleza|muralla|torre/i, 'castle'], [/catedral|iglesia|bas[ií]lica|monasterio|convento|ermita|colegiata|santuario/i, 'church']];
  const conocidos = monumento.filter(p => p.fama || p.wiki);
  return {
    ...lugar, centro: [lugar.lat, lugar.lon], etiqueta: plano(lugar.nombre).replace(/ /g, ''),
    mar: subzonas.length > 0, costas, costaZona, subzonas, pueblos, rapidos: pueblos.slice(0, 3).map(p => p.nombre),
    miradores: mira, playas,
    lugares: { playas: playa.slice(0, 80).map(sitio), monumentos: monumento.slice(0, 120).map(sitio), faros: faro.map(sitio), cumbres: cumbre.slice(0, 40).map(p => ({ ...sitio(p), alt: p.alt })), cami: [] },
    servicios: serv ? serv.hechos || servicios(serv) : [],
    malTiempo: museo.slice(0, 8).map(p => ({ tipo: 'techo', n: p.n, z: puebloDe(p), ll: [p.lat, p.lon], q: `${p.n} ${puebloDe(p)}`, d: '' })),
    ideas: (conocidos.length > 3 ? conocidos : monumento).slice(0, 14).map(p => ({ ico: (ICOS.find(([r]) => r.test(p.n)) || [0, 'landmark'])[1], con: 'siempre', n: p.n, z: puebloDe(p), ll: [p.lat, p.lon], d: '', ...(p.web ? { web: p.web } : {}) })),
    sinRumbo,
    falta: [...(sitios ? [] : ['sitios']), ...(serv ? [] : ['servicios'])],
  };
}
const urlWiki = (lat, lon) => `https://es.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=geosearch&ggscoord=${lat.toFixed(4)}%7C${lon.toFixed(4)}&ggsradius=10000&ggslimit=100&prop=coordinates%7Cdescription&colimit=max`;
const paginas = j => j && j.query && j.query.pages ? Object.values(j.query.pages).sort((a, b) => a.index - b.index) : [];
window.ZONA_OSM = { conocidosDe, cuadrosDe, sitiosDe, serviciosDe, urlWikidata, filasWd, urlsAltura, rumbosDe, cuadro, consultaSitios, consultaServicios, construir, urlWiki, paginas, rumbo, plano, km, LADO };
}
