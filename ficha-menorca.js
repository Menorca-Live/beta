// Ficha de Menorca. Los contenidos largos siguen en su archivo de siempre y aquí solo se enganchan:
//   data.js (zonas, cámaras, miradores, playas, pueblos y fotos) · lugares.js (My Maps) · servicios-datos.js (OpenStreetMap)
//   planes.js (actividades, plan B, ideas y trucos) · guia.js (mercados, fiestas, teléfonos…)
// Qué es cada campo: ver fichas.js
crearFicha({
  id: 'menorca', nombre: 'Menorca', etiqueta: 'menorca',
  limites: [[39.75, 3.75], [40.15, 4.4]],
  vista: [[39.80, 3.80], [40.09, 4.32]],
  dibujo: [[39.79, 3.78], [40.10, 4.34]],                 // recuadro de «Mi Menorca en vídeo»
  limitesServicios: [[39.78, 3.76], [40.12, 4.36]],       // lo que se pide a OpenStreetMap
  centro: [39.95, 4.08], radio: 30, tz: 'Europe/Madrid',
  silueta: 'isla',                                        // <symbol id="isla"> de index.html
  mar: true,
  costas: { N: [40.09, 4.10], S: [39.86, 4.05], E: [39.90, 4.34], W: [39.99, 3.77] },
  rejilla: { lat0: 39.55, lon0: 3.45, dLat: .2, dLon: .26, filas: 5, columnas: 6 },

  subzonas: window.ZONAS, costaZona: { N: 'norte', S: 'sur', E: 'este', W: 'oeste' }, interior: 'centro',
  pueblos: window.PUEBLOS, rapidos: ['Ciutadella', 'Es Mercadal', 'Maó'],
  miradores: window.MIRADORES, playas: window.PLAYAS, camaras: window.WEBCAMS, fotos: window.FOTOS,
  oscuros: ['Cap de Cavalleria', 'Far de Favàritx', 'Punta Nati'],
  // Estos dos archivos se cargan después: se leen en el momento de usarlos
  get lugares() { return window.LUGARES; },
  get servicios() { return window.SERVICIOS; },

  guia: ['mercados', 'productos', 'fiestas', 'practicas', 'socorrismo', 'telefonos', 'colaborar'],

  copia: 'tiempo.json',
  avisos: { archivo: 'avisos.json', fuente: 'AEMET', feed: 'https://feeds.meteoalarm.org/api/v1/warnings/feeds-spain', zona: /Menorca/i },
  agenda: {
    archivo: 'agenda.json', web: 'https://ocioenmenorca.com/agenda-cultural-ocio-menorca/', origen: 'https://ocioenmenorca.com', fuente: 'ocioenmenorca.com',
    // Cómo se reconoce el pueblo de cada acto (scripts/agenda.mjs)
    pueblos: [
      ['Maó', /\bma[oó]\b|mah[oó]n|llucma[cç]anes/i, [39.8885, 4.2650]],
      ['Ciutadella', /ciutadella|cala en bosch|cala'n bosch|son xoriguer/i, [40.0012, 3.8410]],
      ['Alaior', /alaior|son bou|cala en porter|cala'n porter/i, [39.9300, 4.1400]],
      ['Es Castell', /es castell|villacarlos/i, [39.8770, 4.2900]],
      ['Sant Lluís', /sant llu[ií]s|san luis|binib[eè]quer|punta prima/i, [39.8500, 4.2580]],
      ['Es Mercadal', /mercadal|monte toro|monte? toro/i, [39.9900, 4.0930]],
      ['Fornells', /fornells/i, [40.0560, 4.1320]],
      ['Ferreries', /ferreries|ferrer[ií]as/i, [39.9830, 4.0110]],
      ['Es Migjorn Gran', /migjorn/i, [39.9450, 4.0500]],
      ['Sant Climent', /sant climent/i, [39.8700, 4.2200]],
      ["Arenal d'en Castell", /arenal d.en castell/i, [40.0170, 4.1800]],
    ],
  },

  enlaces: {
    windy: 'https://www.windy.com/39.950/4.050?39.95,4.05,10',
    meteoblue: 'https://www.meteoblue.com/es/tiempo/semana/39.950N4.050E',
    avisos: 'https://www.aemet.es/es/eltiempo/prediccion/avisos',
    medusas: lang => `https://jellyfinder.eu/${['es', 'en', 'de', 'fr', 'it'].includes(lang) ? lang : 'es'}?zone=menorca`,
  },
  // Enlaces de arriba en las listas de Servicios. Mou-t Menorca es el portal de movilidad del Consell Insular
  enlacesServicios: lang => {
    const mou = id => `https://mou-tmenorca.com/Contingut.aspx?IdPub=${id}&idioma=${{ ca: 1, es: 2, en: 3, it: 4, fr: 5, de: 6 }[lang] || 2}`;
    const aena = `https://www.aena.es/${{ en: 'en', ca: 'ca', de: 'de', fr: 'fr' }[lang] || 'es'}/menorca.html`;
    return {
      farmacia: [['Farmacias de guardia', 'https://www.cofib.es/es/llistat_guardies.aspx']],
      aero: [['Vuelos (Aena)', aena], ['Bus al aeropuerto', mou(8411)]],
      bus: [['Horarios: toda la isla', mou(8388)], ['Horarios: playas', mou(8394)], ['Horarios: aeropuerto', mou(8411)]],
    };
  },
  notasServicios: {
    gc: 'En Ciutadella también hay cuartel, pero no tenemos su posición exacta: llama al 062.',
    bus: 'Muchas líneas de playa solo funcionan en temporada.',
  },
  nombresServicios: ['Aeropuerto de Menorca', 'Estación de autobuses de Maó', 'Estación de autobuses de Ciutadella'],   // los que tienen traducción

  // Frases que nombran la isla o sus sitios (en español; la traducción está en i18n.js)
  textos: {
    todo: 'Toda la isla',
    calma: 'Día tranquilo: toda la isla vale',
    fuera: 'Estás fuera de Menorca: elige un pueblo de salida',
    viajeLluvia: 'Lluvia probable: casco antiguo de Ciutadella, puerto de Maó, Monte Toro y la Cova d’en Xoroi.',
    viajeCalma: 'Mar en calma: toda la isla vale',
    viajeCalmaIdea: 'Aprovecha para las calas del norte, que con viento son difíciles.',
  },
});
