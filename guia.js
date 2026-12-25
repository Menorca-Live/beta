// Guía práctica (Planes): mercadillos, producto local, fiestas patronales, buenas prácticas, socorrismo,
// teléfonos útiles y «Quiero colaborar» (correo, en about.js).
// Todo es contenido propio y orientativo: horarios y fechas cambian cada año, por eso cada sección lo avisa.
//
// CÓMO AÑADIR COSAS
//   Mercadillos: MERCADOS (dias: 0 = domingo … 6 = sábado; temporada 'todo' o 'verano')
//   Teléfonos:   TELEFONOS. Los talleres y grúas van en TALLERES: ponlos solo cuando hayas comprobado el número.
{
const A = window.APP, $ = A.$, esc = A.esc, t = A.t, LANG = window.LANG;
const FALL = { ca: 'es', de: 'en', it: 'en', fr: 'en', en: 'es' };
const tx = v => v == null ? '' : typeof v === 'string' ? v : (v[LANG] || v[FALL[LANG]] || v.es || v.en || '');
const DIAS = { es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
const nomDia = i => (LANG === 'es' || LANG === 'ca' ? DIAS.es : DIAS.en)[i];

/* ---------- mercadillos ---------- */
const MANANA = '8:30–14:00', NOCHE = '19:00–24:00';
const MERCADOS = [
  // Todo el año (mañanas)
  { p: 'Maó', sitio: 'Plaça de s\'Esplanada', dias: [2, 6], tem: 'todo', h: MANANA, tipo: { es: 'Mercadillo', en: 'Street market' } },
  { p: 'Maó', sitio: 'AgroMaó', dias: [0], tem: 'todo', h: MANANA, tipo: { es: 'Producto del campo', en: 'Farm produce' } },
  { p: 'Ciutadella', sitio: 'Plaça des Born', dias: [1, 5], tem: 'todo', h: MANANA, tipo: { es: 'Mercadillo', en: 'Street market' } },
  { p: 'Ciutadella', sitio: 'Plaça de la Llibertat', dias: [3, 6], tem: 'todo', h: MANANA, tipo: { es: 'Mercado agrario', en: 'Farmers\' market' } },
  { p: 'Es Castell', dias: [1, 3], tem: 'todo', h: MANANA, tipo: { es: 'Mercadillo', en: 'Street market' } },
  { p: 'Sant Lluís', dias: [1, 3], tem: 'todo', h: MANANA, tipo: { es: 'Mercadillo', en: 'Street market' } },
  { p: 'Alaior', dias: [4], tem: 'todo', h: MANANA, tipo: { es: 'Mercadillo', en: 'Street market' } },
  { p: 'Ferreries', dias: [5], tem: 'todo', h: MANANA, tipo: { es: 'Mercadillo', en: 'Street market' } },
  { p: 'Ferreries', dias: [6], tem: 'todo', h: MANANA, tipo: { es: 'Artesanía y producto local', en: 'Crafts and local produce' } },
  // Solo en verano (noches, con artesanía y música)
  { p: 'Es Castell', sitio: 'Cales Fonts', dias: [0, 1, 2, 3, 4, 5, 6], tem: 'verano', h: NOCHE, tipo: { es: 'Artesanía', en: 'Crafts' } },
  { p: 'Ciutadella', sitio: 'Costa Marina y Capllonc', dias: [0, 1, 2, 3, 4, 5, 6], tem: 'verano', h: NOCHE, tipo: { es: 'Artesanía', en: 'Crafts' } },
  { p: 'Maó', sitio: { es: 'Centro', en: 'Town centre' }, dias: [2], tem: 'verano', h: NOCHE, tipo: { es: 'Mercat de Nit', en: 'Night market' } },
  { p: 'Maó', sitio: { es: 'Puerto', en: 'Harbour' }, dias: [6], tem: 'verano', h: NOCHE, tipo: { es: 'Mercat de Nit', en: 'Night market' } },
  { p: 'Es Mercadal', dias: [4], tem: 'verano', h: NOCHE, tipo: { es: 'Artesanía', en: 'Crafts' } },
  { p: 'Alaior', dias: [3], tem: 'verano', h: NOCHE, tipo: { es: 'Artesanía', en: 'Crafts' } },
  { p: 'Fornells', dias: [0, 1], tem: 'verano', h: NOCHE, tipo: { es: 'Artesanía', en: 'Crafts' } },
  { p: 'Es Migjorn Gran', dias: [2], tem: 'verano', h: NOCHE, tipo: { es: 'Artesanía', en: 'Crafts' } },
  { p: 'Ferreries', dias: [5], tem: 'verano', h: NOCHE, alt: true, tipo: { es: 'Artesanía', en: 'Crafts' } },
  { p: 'Sant Lluís', dias: [5], tem: 'verano', h: NOCHE, alt: true, tipo: { es: 'Artesanía', en: 'Crafts' } },
  { p: { es: 'Urbanizaciones', en: 'Resorts' }, sitio: 'Cala en Bosch, Punta Prima, Cala en Porter, Port de Maó', dias: [0, 1, 2, 3, 4, 5, 6], tem: 'verano', h: NOCHE, tipo: { es: 'Mercadillo', en: 'Street market' } },
];
const esVerano = d => { const m = d.getMonth() + 1; return m >= 6 && m <= 9; };
function verMercados() {
  const hoy = new Date(), dHoy = hoy.getDay(), ver = esVerano(hoy);
  const fila = m => `<div class="row gMer${m.dias.includes(dHoy) && (m.tem === 'todo' || ver) ? ' hoy' : ''}"><span class="plIco">${ICO(m.tem === 'verano' ? 'moon' : 'sun')}</span><div><b>${esc(tx(m.p))}${m.sitio ? ` · ${esc(tx(m.sitio))}` : ''}</b><span>${esc(tx(m.tipo))} · ${m.dias.length === 7 ? t('cada día') : m.dias.map(nomDia).join(', ')}${m.alt ? ` (${t('alternos')})` : ''} · ${m.h}</span></div></div>`;
  const deHoy = MERCADOS.filter(m => m.dias.includes(dHoy) && (m.tem === 'todo' || ver));
  A.abrirModal(t('Mercadillos'), `<div class="about plDet">
    <h3>${ICO('calendar')} ${t('Hoy')} (${nomDia(dHoy)})</h3><div class="list">${deHoy.map(fila).join('') || `<p class="note">${t('Hoy no hay ninguno en la lista.')}</p>`}</div>
    <h3>${ICO('sun')} ${t('Todo el año (por la mañana)')}</h3><div class="list">${MERCADOS.filter(m => m.tem === 'todo').map(fila).join('')}</div>
    <h3>${ICO('moon')} ${t('Solo en verano (por la noche, de junio a septiembre)')}</h3><div class="list">${MERCADOS.filter(m => m.tem === 'verano').map(fila).join('')}</div>
    <p class="note">${t('Días y horas orientativos: pueden cambiar según la temporada. Confírmalos en el ayuntamiento.')}</p></div>`);
}

/* ---------- producto local ---------- */
const PRODUCTOS = [
  { ico: 'shopping-basket', n: { es: 'Queso Mahón-Menorca', en: 'Mahón-Menorca cheese' }, d: { es: 'Con denominación de origen. Tierno, semicurado, curado o añejo. Lo más auténtico: comprarlo en la misma finca (lloc).', en: 'Protected designation of origin. Young, semi-cured, cured or aged. The most authentic way: buy it at the farm itself (lloc).' } },
  { ico: 'gem', n: { es: 'Gin de Menorca', en: 'Menorcan gin' }, d: { es: 'Herencia de la época británica. Se toma solo o en «pomada», con limonada: la bebida de las fiestas.', en: 'A legacy of British rule. Drunk neat or as "pomada" with lemonade: the festival drink.' } },
  { ico: 'footprints', n: { es: 'Avarcas', en: 'Avarcas (sandals)' }, d: { es: 'La sandalia tradicional, hecha a mano. Busca las de fabricación menorquina, con su etiqueta de garantía.', en: 'The traditional handmade sandal. Look for ones made in Menorca, with a guarantee label.' } },
  { ico: 'utensils', n: { es: 'Embutidos: sobrasada y carn i xulla', en: 'Cured meats: sobrasada and carn i xulla' }, d: { es: 'Los embutidos de la isla, para un bocadillo o una tabla.', en: 'The island\'s cured meats, for a sandwich or a sharing board.' } },
  { ico: 'wheat', n: { es: 'Dulces: pastissets, carquinyols y ensaimada', en: 'Sweets: pastissets, carquinyols and ensaïmada' }, d: { es: 'Galletas y dulces de horno tradicional. Las pastelerías de cada pueblo tienen su versión.', en: 'Traditional baked biscuits and pastries. Every town\'s bakery has its own take.' } },
  { ico: 'leaf', n: { es: 'Aceite, miel, camamil·la y vino', en: 'Olive oil, honey, camamil·la and wine' }, d: { es: 'Aceite de oliva de la isla, miel de flores, la manzanilla autóctona (camamil·la) para infusión y vinos de la tierra.', en: 'Island olive oil, wildflower honey, native chamomile (camamil·la) for tea and local wines.' } },
  { ico: 'palette', n: { es: 'Cerámica, piel y bisutería', en: 'Ceramics, leather and jewellery' }, d: { es: 'Talleres artesanos de toda la isla. En verano muchos venden en los mercadillos nocturnos.', en: 'Craft workshops all over the island. In summer many sell at the night markets.' } },
];
const DONDE = { es: ['Venta directa en las fincas (llocs) y queserías.', 'Mercados agrarios (Ciutadella, AgroMaó) y cooperativas del campo.', 'Talleres artesanos y el Centre Artesanal de Menorca (Es Mercadal).', 'Tiendas de producto local en los centros de los pueblos.'],
  en: ['Direct sale at farms (llocs) and cheese dairies.', 'Farmers\' markets (Ciutadella, AgroMaó) and farm cooperatives.', 'Craft workshops and the Menorca Craft Centre (Es Mercadal).', 'Local produce shops in town centres.'] };
function verProductos() {
  A.abrirModal(t('Producto local y artesanía'), `<div class="about plDet"><div class="list">${PRODUCTOS.map(p => `<div class="row"><span class="plIco">${ICO(p.ico)}</span><div><b>${esc(tx(p.n))}</b><span>${esc(tx(p.d))}</span></div></div>`).join('')}</div>
    <h3>${ICO('store')} ${t('Dónde comprar')}</h3><ul>${tx(DONDE).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <div class="plBotones"><a class="btn alt" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('venta queso Mahón-Menorca')}" target="_blank" rel="noopener">${t('Buscar queserías')} ↗</a></div></div>`);
}

/* ---------- fiestas patronales ---------- */
const FIESTAS = [
  { m: 6, n: 'Sant Joan', p: 'Ciutadella', f: { es: '23 y 24 de junio', en: '23–24 June' } },
  { m: 7, n: 'Sant Cristòfol', p: 'Es Migjorn Gran', f: { es: 'Julio', en: 'July' } },
  { m: 7, n: 'Sant Martí', p: 'Es Mercadal', f: { es: 'Tercer fin de semana de julio', en: 'Third weekend of July' } },
  { m: 7, n: 'Sant Jaume', p: 'Es Castell', f: { es: 'Hacia el 25 de julio', en: 'Around 25 July' } },
  { m: 7, n: 'Sant Antoni', p: 'Fornells', f: { es: 'Finales de julio', en: 'Late July' } },
  { m: 8, n: 'Sant Llorenç', p: 'Alaior', f: { es: 'Segundo fin de semana de agosto', en: 'Second weekend of August' } },
  { m: 8, n: 'Sant Bartomeu', p: 'Ferreries', f: { es: 'Hacia el 24 de agosto', en: 'Around 24 August' } },
  { m: 8, n: 'Sant Lluís', p: 'Sant Lluís', f: { es: 'Último fin de semana de agosto', en: 'Last weekend of August' } },
  { m: 9, n: 'Mare de Déu de Gràcia', p: 'Maó', f: { es: '7 y 8 de septiembre', en: '7–8 September' } },
];
const CONSEJOS_JALEO = {
  es: ['No te pongas nunca detrás de un caballo ni lo toques sin que el jinete lo vea.', 'Con niños, mejor a los lados de la plaza o en un balcón, no en el centro del jaleo.', 'Calzado cerrado: hay mucha gente y los cascos pisan fuerte.', 'Bebe agua entre pomada y pomada: hace calor y se alarga hasta tarde.', 'Hay calles cortadas: aparca a las afueras y entra caminando.', 'Respeta el protocolo: los caballos y los caixers mandan.'],
  en: ['Never stand behind a horse or touch it unless the rider can see you.', 'With children, stay at the edges of the square or on a balcony, not in the middle of the jaleo.', 'Wear closed shoes: it\'s crowded and hooves hit hard.', 'Drink water between pomadas: it\'s hot and goes on late.', 'Streets are closed: park on the outskirts and walk in.', 'Respect the ritual: the horses and riders (caixers) come first.'] };
function verFiestas() {
  const mes = new Date().getMonth() + 1;
  A.abrirModal(t('Fiestas de los pueblos'), `<div class="about plDet">
    <p>${t('De junio a septiembre, cada pueblo celebra a su patrón con caballos, el jaleo en la plaza, música y pomada.')}</p>
    <div class="list">${FIESTAS.map(f => `<div class="row${f.m === mes ? ' gMer hoy' : ''}"><span class="plIco">${ICO('party-popper')}</span><div><b>${esc(f.n)} · ${esc(f.p)}</b><span>${esc(tx(f.f))}</span></div></div>`).join('')}</div>
    <h3>${ICO('triangle-alert')} ${t('Para disfrutar del jaleo sin riesgos')}</h3><ul>${tx(CONSEJOS_JALEO).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <p class="note">${t('Las fechas son orientativas y cambian cada año: mira el programa del ayuntamiento. Las fechas exactas salen en la Agenda cuando se publican.')}</p></div>`);
}

/* ---------- buenas prácticas ---------- */
const PRACTICAS = [
  { ico: 'stone', n: { es: 'No hagas montañitas de piedras', en: 'Don\'t build stone stacks' }, d: { es: 'Mover piedras altera el refugio de muchos animales pequeños y cambia el paisaje. Déjalas donde están.', en: 'Moving stones disturbs the shelter of many small creatures and changes the landscape. Leave them where they are.' } },
  { ico: 'triangle-alert', n: { es: 'Nada de baños de barro', en: 'No mud baths' }, d: { es: 'Arrancar arcilla de los taludes de las calas los erosiona y puede acabar en multa.', en: 'Digging clay out of cove banks erodes them and can lead to a fine.' } },
  { ico: 'trash-2', n: { es: 'Llévate toda tu basura', en: 'Take all your rubbish with you' }, d: { es: 'En las playas vírgenes no hay papeleras. Lleva una bolsa y vuelve con todo, también colillas y restos de fruta.', en: 'Unspoilt beaches have no bins. Bring a bag and take everything back, including cigarette ends and fruit peel.' } },
  { ico: 'footprints', n: { es: 'Sigue los caminos marcados', en: 'Stick to marked paths' }, d: { es: 'No pises las dunas ni abras atajos: la vegetación tarda años en recuperarse.', en: 'Don\'t walk on dunes or cut corners: plants take years to recover.' } },
  { ico: 'sailboat', n: { es: 'No fondees sobre la posidonia', en: 'Don\'t anchor on posidonia' }, d: { es: 'Las praderas de Posidonia oceánica están protegidas: limpian el agua y sostienen las playas. Si alquilas barco, echa el ancla sobre arena.', en: 'Posidonia oceanica meadows are protected: they clean the water and hold the beaches together. If you hire a boat, drop anchor on sand.' } },
  { ico: 'leaf', n: { es: 'Menorca es Reserva de Biosfera', en: 'Menorca is a Biosphere Reserve' }, d: { es: 'Desde 1993. Todo lo anterior ayuda a que siga siéndolo.', en: 'Since 1993. All of the above helps keep it that way.' } },
];
function verPracticas() {
  A.abrirModal(t('Buenas prácticas'), `<div class="about plDet"><div class="list">${PRACTICAS.map(p => `<div class="row"><span class="plIco">${ICO(p.ico)}</span><div><b>${esc(tx(p.n))}</b><span>${esc(tx(p.d))}</span></div></div>`).join('')}</div>
    <div class="plBotones"><a class="btn alt" href="https://www.posidonia.org" target="_blank" rel="noopener">posidonia.org ↗</a></div></div>`);
}

/* ---------- teléfonos útiles ---------- */
const TELEFONOS = [
  { n: '112', q: { es: 'Emergencias (todo)', en: 'Emergencies (all)' } },
  { n: '061', q: { es: 'Urgencias sanitarias', en: 'Medical emergencies' } },
  { n: '062', q: { es: 'Guardia Civil', en: 'Guardia Civil' } },
  { n: '091', q: { es: 'Policía Nacional', en: 'National Police' } },
  { n: '092', q: { es: 'Policía Local', en: 'Local Police' } },
  { n: '900202202', ver: '900 202 202', q: { es: 'Salvamento Marítimo', en: 'Sea rescue' } },
  { n: '971367111', ver: '971 367 111', q: { es: 'Radio Taxi Menorca', en: 'Radio Taxi Menorca' } },
];
// Talleres y grúas: añadir solo números comprobados. Ejemplo: { n: '971000000', ver: '971 00 00 00', q: { es: 'Grúas X (24 h) · Maó', en: 'X tow trucks (24 h) · Maó' } }
const TALLERES = [];
const filaTel = x => `<a class="row gTel" href="tel:${x.n}"><span class="plIco">${ICO('phone')}</span><div><b>${esc(x.ver || x.n)}</b><span>${esc(tx(x.q))}</span></div><span class="gLlamar">${t('Llamar')}</span></a>`;
window.verTelefonos = () => {
  A.abrirModal(t('Teléfonos útiles'), `<div class="about plDet"><div class="list">${TELEFONOS.filter(x => FICHA.id === 'menorca' || !/Menorca/.test(x.q.es)).map(filaTel).join('')}</div>
    <h3>${ICO('car')} ${t('Avería o accidente con el coche')}</h3>
    <ul><li>${t('Coche de alquiler: llama a la asistencia de la empresa (el número está en el contrato o en la llave).')}</li><li>${t('Coche propio: llama a la asistencia en carretera de tu seguro.')}</li><li>${t('Si hay heridos o peligro en la carretera: 112.')}</li></ul>
    ${TALLERES.length ? `<div class="list">${TALLERES.map(filaTel).join('')}</div>` : ''}
    <div class="plBotones"><a class="btn alt" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(FICHA.id === 'menorca' ? 'Hospital Mateu Orfila Maó' : 'hospital ' + FICHA.nombre)}" target="_blank" rel="noopener">${FICHA.id === 'menorca' ? t('Hospital Mateu Orfila') : t('Hospitales')} ↗</a></div></div>`);
};

/* ---------- socorrismo ---------- */
// Lo contrata cada ayuntamiento y cambia cada año. Datos de la temporada 2026 sacados de las noticias de cada
// ayuntamiento: son orientativos. Donde no hay datos comprobados, se dice. Revisar cada primavera.
const SOCORRISMO = [
  { p: 'Maó', d: { es: 'Es Grau y Sa Mesquida. De mediados de mayo a mediados de octubre. En pleno verano (junio a principios de septiembre), de 11 a 20 h; el resto de la temporada, algo menos.', en: 'Es Grau and Sa Mesquida. Mid-May to mid-October. In high summer (June to early September), 11:00–20:00; a little shorter the rest of the season.' } },
  { p: 'Ciutadella', d: { es: 'Las playas más concurridas, hasta mediados de octubre. Sa Platja Gran y Sa Caleta, solo en julio y agosto.', en: 'The busiest beaches, until mid-October. Sa Platja Gran and Sa Caleta, July and August only.' } },
  { p: 'Alaior', d: { es: 'Playas urbanas (como Son Bou y Cala en Porter) desde principios de mayo. En temporada baja, de 11 a 18 h.', en: 'Resort beaches (such as Son Bou and Cala en Porter) from early May. In low season, 11:00–18:00.' } },
  { p: 'Ferreries', d: { es: 'Playas urbanas (Cala Galdana) desde principios de mayo. En temporada baja, de 11 a 18 h.', en: 'Resort beaches (Cala Galdana) from early May. In low season, 11:00–18:00.' } },
  { p: 'Es Migjorn Gran', d: { es: 'Playas urbanas (Sant Tomàs) desde principios de mayo. En temporada baja, de 11 a 18 h.', en: 'Resort beaches (Sant Tomàs) from early May. In low season, 11:00–18:00.' } },
  { p: 'Es Mercadal', d: { es: 'De mediados de mayo a mediados de octubre. Cala Mitjana tiene socorrista fijo solo en julio y agosto.', en: 'Mid-May to mid-October. Cala Mitjana has a lifeguard on site only in July and August.' } },
  { p: 'Sant Lluís · Es Castell', d: { es: 'Sin datos comprobados de esta temporada: consulta al ayuntamiento.', en: 'No confirmed data for this season: check with the town hall.' } },
];
const BANDERAS = [
  { c: '#2fb36b', n: { es: 'Verde', en: 'Green' }, d: { es: 'Baño permitido.', en: 'Swimming allowed.' } },
  { c: '#f2c230', n: { es: 'Amarilla', en: 'Yellow' }, d: { es: 'Báñate con precaución y sin alejarte.', en: 'Swim with care and stay close to shore.' } },
  { c: '#e5484d', n: { es: 'Roja', en: 'Red' }, d: { es: 'Prohibido bañarse.', en: 'No swimming.' } },
];
const CONSEJOS_MAR = {
  es: ['Fuera de temporada y en las calas vírgenes no suele haber socorrista: no te bañes solo y no te alejes.', 'Con viento del norte (tramontana), la costa norte es peligrosa aunque luzca el sol. Mira los avisos y el viento en la app.', 'Si ves a alguien en apuros, llama al 112 y no te lances al agua sin algo que flote.', 'Medusas: si te pica una, lava con agua del mar (no dulce) y pide ayuda al socorrista.'],
  en: ['Out of season and on unspoilt coves there is usually no lifeguard: don\'t swim alone and stay close to shore.', 'With north wind (tramontana), the north coast is dangerous even on a sunny day. Check the warnings and the wind in the app.', 'If someone is in trouble, call 112 and don\'t jump in without something that floats.', 'Jellyfish: if you get stung, rinse with sea water (not fresh water) and ask the lifeguard for help.'],
};
function verSocorrismo() {
  const mes = new Date().getMonth() + 1, temporada = mes >= 5 && mes <= 10;
  A.abrirModal(t('Socorrismo'), `<div class="about plDet">
    <p class="plMot">${ICO(temporada ? 'life-buoy' : 'circle-alert')} ${temporada ? t('Temporada de socorrismo: las playas vigiladas tienen socorristas de mayo a octubre, según el municipio.') : t('Ahora no es temporada: no hay socorristas en las playas. El servicio va de mayo a octubre, según el municipio.')}</p>
    <div class="list">${SOCORRISMO.map(s => `<div class="row"><span class="plIco">${ICO('life-buoy')}</span><div><b>${esc(s.p)}</b><span>${esc(tx(s.d))}</span></div></div>`).join('')}</div>
    <h3>${ICO('triangle-alert')} ${t('Banderas')}</h3>
    <div class="list">${BANDERAS.map(b => `<div class="row"><span class="plIco" style="background:${b.c};color:#fff">${ICO('triangle-alert')}</span><div><b>${esc(tx(b.n))}</b><span>${esc(tx(b.d))}</span></div></div>`).join('')}</div>
    <h3>${ICO('waves')} ${t('Para bañarte seguro')}</h3><ul>${tx(CONSEJOS_MAR).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <div class="plBotones"><a class="btn" href="tel:112">${ICO('phone')} 112</a><a class="btn alt" href="tel:900202202">${ICO('phone')} ${t('Salvamento Marítimo')}</a></div>
    <p class="note">${t('Fechas y horarios orientativos: cada ayuntamiento los fija cada año. Mira la bandera y los carteles de la playa.')}</p></div>`);
}

/* ---------- bloque en Planes ---------- */
const SECCIONES = [
  ['mercados', 'store', 'Mercadillos', verMercados], ['productos', 'shopping-basket', 'Producto local', verProductos],
  ['fiestas', 'party-popper', 'Fiestas', verFiestas], ['practicas', 'leaf', 'Buenas prácticas', verPracticas],
  ['socorrismo', 'life-buoy', 'Socorrismo', verSocorrismo],
  ['telefonos', 'phone', 'Teléfonos útiles', () => window.verTelefonos()],
  ['colaborar', 'handshake', 'Quiero colaborar', () => { location.href = window.correoColaborar(); }],
];
window.pintarGuia = () => {
  const box = document.getElementById('plGuia'); if (!box) return;
  box.innerHTML = `<div class="sec"><h3>${ICO('book-open')} ${t('Guía práctica')}</h3></div><div class="gChips">${SECCIONES.filter(s => FICHA.guia.includes(s[0])).map(([k, ico, n]) => `<button class="gChip" data-guia="${k}">${ICO(ico)}<span>${t(n)}</span></button>`).join('')}</div>`;
};
document.addEventListener('click', e => { const b = e.target.closest('[data-guia]'); if (b) { const s = SECCIONES.find(x => x[0] === b.dataset.guia); s && s[3](); } });
}
