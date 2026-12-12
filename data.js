// ============================================================
//  DATOS DE LA APP — aquí es donde se añade todo el contenido
// ============================================================

// Zonas de la isla (centro aproximado para encuadrar el mapa)
window.ZONAS = [
  { id: 'norte',  nombre: 'Norte',  color: '#2f7dd1', centro: [40.045, 4.08],  zoom: 11 },
  { id: 'sur',    nombre: 'Sur',    color: '#e8a33b', centro: [39.885, 4.05],  zoom: 11 },
  { id: 'este',   nombre: 'Este',   color: '#d9574a', centro: [39.92,  4.25],  zoom: 11 },
  { id: 'oeste',  nombre: 'Oeste',  color: '#8a5cc7', centro: [39.99,  3.86],  zoom: 11 },
  { id: 'centro', nombre: 'Centro', color: '#3a9a6a', centro: [39.98,  4.08],  zoom: 11 },
];

// ------------------------------------------------------------
//  WEBCAMS
//  hls  -> vídeo en directo (.m3u8)
//  img  -> captura que la cámara actualiza (se refresca cada minuto)
//  web  -> página original de la cámara (crédito y enlace)
// ------------------------------------------------------------
const AV = 'Avista Baleares', VI = 'Visiona · ConectaBalear';
const av = (slug, canal) => ({ fuente: AV, hls: canal, web: 'https://www.avistabaleares.es/camara/' + slug + '/' });
const vi = (code, path) => ({ fuente: VI, img: 'https://visiona.conectabalear.com/preview/' + code + '/', hls: 'https://livecam.conectabalear.tv/' + code + '/index.m3u8', web: 'https://visiona.conectabalear.com/' + path + '/' });

window.WEBCAMS = [
  // --- Avista Baleares (coordenadas de su web)
  { nombre: 'Cala Morell',   zona: 'norte',  lat: 40.0529, lon: 3.8829, ...av('cala-morell',  'https://str4.strei.es/canal_ar/index.m3u8') },
  { nombre: 'Cala Tirant',   zona: 'norte',  lat: 40.0462, lon: 4.1023, ...av('cala-tirant',  'https://str4.strei.es/canal_aj/index.m3u8') },
  { nombre: 'Santo Tomás',   zona: 'sur',    lat: 39.9161, lon: 4.0365, ...av('santo-tomas',  'https://str4.strei.es/canal_au/index.m3u8') },
  { nombre: 'Cala Torret',   zona: 'sur',    lat: 39.8169, lon: 4.2452, ...av('cala-torret',  'https://str2.eivotv.es/canal_d/index.m3u8') },
  { nombre: 'Punta Prima',   zona: 'sur',    lat: 39.8145, lon: 4.2809, ...av('punta-prima',  'https://str4.strei.es/canal_al/index.m3u8') },
  { nombre: 'Maó',           zona: 'este',   lat: 39.8899, lon: 4.2713, ...av('mao',          'https://str4.strei.es/canal_ap/index.m3u8') },
  { nombre: 'Es Castell',    zona: 'este',   lat: 39.8793, lon: 4.2954, ...av('es-castell',   'https://str4.strei.es/canal_aq/index.m3u8') },
  { nombre: 'Sa Mesquida',   zona: 'este',   lat: 39.9106, lon: 4.2913, ...av('sa-mesquida',  'https://str4.strei.es/canal_ak/index.m3u8') },
  { nombre: 'Cala en Bosch', zona: 'oeste',  lat: 39.9266, lon: 3.8217, ...av('cala-en-bosch','https://str4.strei.es/canal_x/index.m3u8') },
  { nombre: 'Monte Toro',    zona: 'centro', lat: 39.9843, lon: 4.1132, ...av('monte-toro',   'https://str2.eivotv.es/canal_g/index.m3u8') },
  // --- Visiona · ConectaBalear (posición aproximada de lo que se ve)
  { nombre: 'Binibèquer',               zona: 'sur',    lat: 39.823, lon: 4.229, ...vi('BNB-CAM1', 'camara-binibequer/c/55') },
  { nombre: 'Biniancolla',              zona: 'sur',    lat: 39.817, lon: 4.262, ...vi('BIN-CAM1', 'camara-biniancolla/c/54') },
  { nombre: 'Pla de Binibèquer',        zona: 'sur',    lat: 39.828, lon: 4.243, ...vi('BIN-CAM2', 'camara-pla-de-binibequer/c/107') },
  { nombre: 'Sur de Menorca (desde Monte Toro)', zona: 'sur', lat: 39.935, lon: 4.100, ...vi('MTR-CAM2', 'camara-sur-de-menorca/c/108') },
  { nombre: "Illa de l'Aire",           zona: 'este',   lat: 39.801, lon: 4.290, ...vi('BIN-CAM3', 'camara-illa-de-l-aire/c/106') },
  { nombre: 'POIMA (Maó)',              zona: 'este',   lat: 39.895, lon: 4.245, ...vi('PMA-CAM1', 'camara-poima/c/88') },
  { nombre: 'Polígono de Maó',          zona: 'este',   lat: 39.899, lon: 4.240, ...vi('PMA-CAM2', 'camara-poligono-industrial-de-mahon/c/105') },
  { nombre: 'Ciutadella',               zona: 'oeste',  lat: 40.001, lon: 3.840, ...vi('CTT-CAM1', 'camara-ciutadella/c/96') },
  { nombre: 'Pla de Ciutadella',        zona: 'oeste',  lat: 39.995, lon: 3.862, ...vi('CTT-CAM2', 'camara-pla-de-ciutadella/c/109') },
  { nombre: 'Monte Toro (desde Ciutadella)', zona: 'oeste', lat: 40.004, lon: 3.852, ...vi('CTT-CAM3', 'camara-monte-toro/c/110') },
  { nombre: 'Santuario del Toro',       zona: 'centro', lat: 39.986, lon: 4.115, ...vi('MTR-CAM1', 'camara-santuario-virgen-del-toro/c/50') },
  { nombre: 'Alaior (desde Monte Toro)',zona: 'centro', lat: 39.931, lon: 4.140, ...vi('MTR-CAM3', 'camara-alaior/c/111') },
];

// ------------------------------------------------------------
//  MIRADORES de amanecer / atardecer
//  mira: 'atardecer' | 'amanecer' | 'ambos'
// ------------------------------------------------------------
//  tags: hashtags de Instagram para ver las últimas fotos del sitio
window.MIRADORES = [
  { nombre: "Pont d'en Gil",     zona: 'oeste',  lat: 40.0109191, lon: 3.7942378, mira: 'atardecer', nota: 'Arco natural sobre el mar', tags: ['pontdengil', 'ciutadella'] },
  { nombre: 'Punta Nati',        zona: 'oeste',  lat: 40.0502748, lon: 3.8236187, mira: 'atardecer', nota: 'Acantilados y faro, sol sobre el mar', tags: ['puntanati', 'farodepuntanati'] },
  { nombre: "Cap d'Artrutx",     zona: 'oeste',  lat: 39.9226349, lon: 3.8241786, mira: 'atardecer', nota: 'Faro con Mallorca al fondo', tags: ['artrutx', 'capdartrutx'] },
  { nombre: "Cova d'en Xoroi",   zona: 'sur',    lat: 39.86566, lon: 4.132834, mira: 'atardecer', nota: 'Cueva en el acantilado (entrada de pago)', tags: ['covadenxoroi', 'calaenporter'] },
  { nombre: 'Monte Toro',        zona: 'centro', lat: 39.98522, lon: 4.11311, mira: 'ambos',     nota: 'El punto más alto: toda la isla a la vista', tags: ['montetoro', 'eltoromenorca'] },
  { nombre: 'Cap de Cavalleria', zona: 'norte',  lat: 40.08879, lon: 4.09229, mira: 'ambos',     nota: 'Faro en el extremo norte', tags: ['capdecavalleria', 'cavalleria'] },
  { nombre: 'Far de Favàritx',   zona: 'este',   lat: 39.99739, lon: 4.26634, mira: 'amanecer',  nota: 'Paisaje lunar de pizarra', tags: ['favaritx', 'fardefavaritx'] },
  { nombre: 'Es Castell (Cales Fonts)', zona: 'este', lat: 39.8783737, lon: 4.2932044, mira: 'amanecer',  nota: 'El primer sol de España', tags: ['escastell', 'calesfonts'] },
  { nombre: 'Binibeca Vell',     zona: 'este',   lat: 39.82328, lon: 4.22963, mira: 'amanecer',  nota: 'Casitas blancas junto al mar', tags: ['binibeca', 'binibecavell'] },
];

// Pueblos desde donde salir (si el móvil no da la ubicación o estás fuera de la isla)
window.PUEBLOS = [
  { nombre: 'Maó',            lat: 39.8885, lon: 4.2658 },
  { nombre: 'Ciutadella',     lat: 40.0012, lon: 3.8410 },
  { nombre: 'Alaior',         lat: 39.9301, lon: 4.1399 },
  { nombre: 'Es Mercadal',    lat: 39.9906, lon: 4.0927 },
  { nombre: 'Ferreries',      lat: 39.9832, lon: 4.0112 },
  { nombre: 'Es Migjorn Gran',lat: 39.9463, lon: 4.0513 },
  { nombre: 'Sant Lluís',     lat: 39.8508, lon: 4.2573 },
  { nombre: 'Es Castell',     lat: 39.8774, lon: 4.2900 },
  { nombre: 'Fornells',       lat: 40.0565, lon: 4.1306 },
];

// ------------------------------------------------------------
//  PLAYAS para la recomendación según el viento
//  (la tramontana del norte manda a las playas del sur y al revés)
// ------------------------------------------------------------
window.PLAYAS = [
  { nombre: 'Cala Macarella',  zona: 'sur',   lat: 39.9385586, lon: 3.9372421, abierta: 'S' },
  { nombre: 'Cala Turqueta',   zona: 'sur',   lat: 39.93236, lon: 3.91512, abierta: 'S' },
  { nombre: 'Son Bou',         zona: 'sur',   lat: 39.89774, lon: 4.07614, abierta: 'S' },
  { nombre: 'Binibeca',        zona: 'sur',   lat: 39.8148855, lon: 4.2396974, abierta: 'S' },
  { nombre: 'Cala Pregonda',   zona: 'norte', lat: 40.05681, lon: 4.04056, abierta: 'N' },
  { nombre: 'Cala Tortuga',    zona: 'norte', lat: 39.988585, lon: 4.2551673, abierta: 'N' },
  { nombre: 'Binimel·là',      zona: 'norte', lat: 40.051623, lon: 4.0531783, abierta: 'N' },
  { nombre: 'Cala Mesquida',   zona: 'este',  lat: 39.9160969, lon: 4.2867608, abierta: 'E' },
  { nombre: 'Cala en Forcat',  zona: 'oeste', lat: 39.9993156, lon: 3.7998161, abierta: 'W' },
];

// ------------------------------------------------------------
//  FOTOS: las tuyas y las de la gente que etiqueta #menorcalive en Instagram
//  (siempre con permiso del autor). Archivo en la carpeta /fotos.
//  autor = su usuario de Instagram (sale como crédito), post = enlace a su publicación.
// ------------------------------------------------------------
window.FOTOS = [
  // { titulo: 'Atardecer en Punta Nati', archivo: 'fotos/punta-nati.jpg', lat: 40.051, lon: 3.824, zona: 'oeste', autor: 'usuario', post: 'https://www.instagram.com/p/XXXX/' },
];
