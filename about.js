// Acerca de: versión, novedades, privacidad y créditos.
// AL PUBLICAR UNA VERSIÓN NUEVA: sube VERSION y añade una entrada arriba en NOVEDADES.
{
const A = window.APP, t = A.t, LANG = window.LANG;
const VERSION = '1.13.0', FECHA = '2026-12-13';
const tx = v => typeof v === 'string' ? v : (v[LANG] || v[LANG === 'ca' ? 'es' : 'en'] || v.es);
const NOVEDADES = [
  { v: '1.13.0', f: '2026-12-13', es: ['Diseño nuevo, más claro y ligero: mapa a pantalla completa, botones de cristal y una ficha con la nota del próximo amanecer o atardecer del mejor mirador.', 'Servicios en el panel de capas: farmacias (con las de guardia), supermercados, hospitales, centros médicos, policía, Guardia Civil, aeropuerto y puertos, autobuses (con sus horarios), lavanderías y tiendas. Cada uno con su lista de más cerca a más lejos.', 'Botón para encender o apagar todas las capas. Con un servicio encendido, el resto del mapa se atenúa.', 'Al tocar un punto del mapa vuelve a salir su foto.', 'Avísame para salir a tiempo al amanecer o al atardecer: si ya vas tarde, te propone otro mirador.', 'Arreglos: la leyenda del viento ya no queda tapada y las cifras de visitas se leen bien.'],
    en: ['New design, lighter and clearer: full-screen map, glass buttons and a card with the next sunrise or sunset score at the best viewpoint.', 'Services in the layers panel: pharmacies (including those on duty), supermarkets, hospitals, medical centres, police, Guardia Civil, airport and ports, buses (with timetables), laundrettes and shops. Each with its list from nearest to farthest.', 'A button to turn all layers on or off. With a service on, the rest of the map fades.', 'Tapping a place on the map shows its photo again.', 'Remind me to leave in time for sunrise or sunset: if you are already late, it suggests another viewpoint.', 'Fixes: the wind legend is no longer hidden and visit counts are readable.'] },
  { v: '1.12.1', f: '2026-12-10', es: ['En Acerca de, las visitas de hoy y el total.'],
    en: ['About now shows today\'s visits and the total.'] },
  { v: '1.12.0', f: '2026-12-10', es: ['Galería: nueva pestaña «Recomendadas» con cuentas de Menorca que merece la pena seguir.', 'Guía práctica: ficha de socorrismo (temporada por municipio, banderas y consejos para bañarte seguro) y botón «Quiero colaborar».', 'La agenda se actualiza dos veces al día y enlaza a la agenda completa de Ocio en Menorca.', 'Nueva página Legal (aviso legal, términos de uso, propiedad intelectual y créditos) y política de privacidad más completa.', 'Estadísticas de visitas con GoatCounter, sin cookies y sin guardar tu IP.', 'Más seguridad: política de seguridad del contenido (CSP), librerías comprobadas y avisos y radar más robustos.', 'El botón «Añadir foto» ya sale traducido en todos los idiomas.'],
    en: ['Gallery: new "Recommended" tab with Menorca accounts worth following.', 'Practical guide: lifeguard info (season by town, flags and tips for swimming safely) and an "I want to collaborate" button.', 'Events update twice a day and link to the full Ocio en Menorca calendar.', 'New Legal page (legal notice, terms of use, intellectual property and credits) and a more complete privacy policy.', 'Visit statistics with GoatCounter, without cookies and without storing your IP.', 'More security: content security policy (CSP), verified libraries, and sturdier warnings and radar.', 'The "Add photo" button is now translated into every language.'] },
  { v: '1.11.0', f: '2026-12-09', es: ['En Android, comparte fotos desde la galería del móvil con Menorca live (Compartir → Menorca live) y se colocan en el mapa: solas si guardan la ubicación, o eligiendo el sitio.'],
    en: ['On Android, share photos from your phone gallery with Menorca live (Share → Menorca live) and they go on the map: automatically if they store the location, or by choosing the place.'] },
  { v: '1.10.1', f: '2026-12-09', es: ['Mi Menorca en vídeo: las fotos salen enteras, sin recortar, con marco blanco tipo Polaroid y el nombre del sitio en el margen de abajo.'],
    en: ['My Menorca video: photos are shown whole, uncropped, in a white Polaroid-style frame with the place name on the bottom margin.'] },
  { v: '1.10.0', f: '2026-12-09', es: ['Guía práctica en Planes: mercadillos por día y temporada, producto local y artesanía, fiestas de los pueblos con consejos para el jaleo, buenas prácticas y teléfonos útiles con botón de llamada.', 'Trucos del día según el tiempo (efecto espejo en las salinas de Fornells, días de temporal, calor, mar en calma…).', 'Ideas por niveles: lo típico, lo diferente y lo que no hace nadie, y planes low cost con precio orientativo.', 'Al compartir tu foto o la pegatina para vídeo, puedes cambiar el punto y el nombre que sale.', 'Buzón de sugerencias y aviso de errores en Acerca de.', 'Aviso de que la previsión y la nota del sol son orientativas.'],
    en: ['Practical guide in Plans: markets by day and season, local produce and crafts, village festivals with jaleo tips, good practices and useful numbers with a call button.', 'Tips of the day based on the weather (mirror effect at the Fornells salt flats, stormy days, heat, calm sea…).', 'Ideas by level: the classics, something different and off the beaten track, plus low-cost plans with an approximate price.', 'When sharing your photo or the video sticker, you can change the spot and the name shown.', 'Suggestions and bug reports in About.', 'Notice that the forecast and the sun score are a guide only.'] },
  { v: '1.9.1', f: '2026-12-09', es: ['Si una foto no guarda dónde se hizo, escribe el sitio (por ejemplo «Favàritx») y la app la coloca allí. Entiende nombres mal escritos, como «favarich».'],
    en: ['If a photo does not store where it was taken, type the place (for example "Favàritx") and the app puts it there. It understands misspelled names too.'] },
  { v: '1.9.0', f: '2026-12-09', es: ['Añade tus fotos de la galería de golpe: si la foto guarda dónde se hizo (GPS), se coloca sola en su sitio del mapa. Las que no lo traen, las colocas tocando el mapa.', 'Puedes quitar del mapa las fotos que has añadido tú.', 'Mi Menorca en vídeo (en Galería): con tus fotos del mapa crea un vídeo de 15 segundos para historias, con el logo, el mapa con todos los sitios, tus fotos y un collage final. También puedes crear solo el collage en imagen.'],
    en: ['Add photos from your gallery in one go: if a photo stores where it was taken (GPS), it goes straight to that spot on the map. For those without it, tap the map to place them.', 'You can remove the photos you added from the map.', 'My Menorca video (in Gallery): turn your map photos into a 15-second story video with the logo, the map with every spot, your photos and a final collage. You can also make just the collage image.'] },
  { v: '1.8.0', f: '2026-12-09', es: ['Comparte tu foto con la previsión: en cada mirador, elige una foto que hayas hecho allí y la app le pone encima la nota que había previsto para ese atardecer o amanecer, con @menorca.live y #menorcalive, lista para tu historia de Instagram.', 'Para los vídeos, la app crea una pegatina con la previsión para pegarla encima en Instagram.'],
    en: ['Share your photo with the forecast: at each viewpoint, pick a photo you took there and the app adds the score it had forecast for that sunset or sunrise, with @menorca.live and #menorcalive, ready for your Instagram story.', 'For videos, the app makes a forecast sticker to paste on top in Instagram.'] },
  { v: '1.7.0', f: '2026-12-09', es: ['Nota del atardecer y del amanecer más precisa: ahora también tiene en cuenta la visibilidad, la humedad y la media de las horas alrededor del sol, no solo las nubes.', 'Capa nueva en el mapa, «Previsión del sol»: cada mirador muestra la nota de su próximo amanecer y atardecer con su color.'],
    en: ['More accurate sunset and sunrise score: it now also takes visibility, humidity and the hours around the sun into account, not just the clouds.', 'New map layer, "Sun forecast": each viewpoint shows the score of its next sunrise and sunset, colour-coded.'] },
  { v: '1.6.2', f: '2026-12-09', es: ['Miradores del sol y puntos recomendados colocados con su ubicación exacta: ninguno sale en el mar.', 'Monte Toro en el aparcamiento de la cima y nuevo mirador de amanecer en Cales Fonts (Es Castell).', 'Las playas recomendadas salen en la arena.'],
    en: ['Sun viewpoints and recommended spots now sit at their exact location: none appear in the sea.', 'Monte Toro at the car park on the top, and a new sunrise viewpoint at Cales Fonts (Es Castell).', 'Recommended beaches now show on the sand.'] },
  { v: '1.6.1', f: '2026-12-09', es: ['Brújula del sol: al tocar un sitio del mapa ves por dónde sale y por dónde se pone el sol, con la hora. Un toque, atardecer; otro toque en el mismo punto, amanecer.', 'En el mapa salen las dos líneas: amarilla para el amanecer y naranja para el atardecer.', 'El panel de abajo se ve mejor: pestaña «Ver más» para abrirlo, y también se abre deslizando hacia arriba.', 'Miradores y playas colocados en su sitio exacto (algunos salían en el mar).', 'En el ordenador, las cámaras ya caben en la pantalla.'],
    en: ['Sun compass: tap a spot on the map to see where the sun rises and sets, with the time. One tap shows the sunset; tap the same spot again for the sunrise.', 'Both lines show on the map: yellow for sunrise, orange for sunset.', 'Easier bottom panel: a "More" tab opens it, and you can also swipe it up.', 'Viewpoints and beaches moved to their exact spots (some were in the sea).', 'On computers, webcams now fit on the screen.'] },
  { v: '1.6.0', f: '2026-12-08', es: ['Agenda en Planes: un mini calendario con lo que hay en Menorca los próximos días (conciertos, mercados, fiestas, actos para niños…), que se actualiza cada día.', 'Más ideas: mercados de Navidad y de verano, fiestas de los pueblos, teatro en Maó, el Centre Artesanal y más.'],
    en: ['What\'s on, in Plans: a mini calendar of what\'s happening in Menorca over the next few days (concerts, markets, festivals, kids\' events…), updated daily.', 'More ideas: Christmas and summer markets, village festivals, theatre in Maó, the Craft Centre and more.'] },
  { v: '1.5.0', f: '2026-12-08', es: ['Los vídeos de la galería se reproducen solos.', 'La previsión se guarda una hora en el móvil y, si Open-Meteo no responde, sale de una copia de respaldo (Open-Meteo o MET Noruega).', 'Ideas de qué hacer en Menorca, en la pestaña Planes.', 'Mapa más limpio: zonas en un solo botón y controles con iconos.', 'Iconos nuevos, todos del mismo estilo.', 'Sin pantalla de entrada: la app abre directamente en el mapa.', 'Abre más rápido: el reproductor de las cámaras solo se carga cuando lo usas, y la animación del viento es más ligera.'],
    en: ['Gallery videos play on their own.', 'The forecast is kept on your phone for an hour and, if Open-Meteo doesn\'t answer, comes from a backup copy (Open-Meteo or MET Norway).', 'Ideas for things to do in Menorca, in the Plans tab.', 'Cleaner map: areas in a single button and icon controls.', 'New icons, all in the same style.', 'No welcome screen: the app opens straight on the map.', 'Faster to open: the camera player only loads when you use it, and the wind animation is lighter.'] },
  { v: '1.4.1', f: '2026-12-08', es: ['Nuestra cuenta de Instagram es @menorca.live: enlaces corregidos.'],
    en: ['Our Instagram account is @menorca.live: links fixed.'] },
  { v: '1.4.0', f: '2026-12-08', es: ['Galería conectada a Instagram: Seleccionadas (nuestras publicaciones) y De la comunidad (fotos en las que nos etiquetáis y aceptamos).'],
    en: ['Gallery linked to Instagram: Selected (our posts) and From the community (photos you tag us in that we accept).'] },
  { v: '1.3.1', f: '2026-12-08', es: ['Nueva dirección: menorca-live.github.io (la antigua te trae aquí sola).', 'La app de Android se abre a pantalla completa, sin barra de dirección.'],
    en: ['New address: menorca-live.github.io (the old one redirects here).', 'The Android app opens full screen, with no address bar.'] },
  { v: '1.3.0', f: '2026-12-08', es: ['Panel de capas en el mapa: webcams, miradores, calas y playas, monumentos, talayots, faros, Camí de Cavalls y fotos.', 'Capa «Recomendado ahora»: playas resguardadas, el mejor atardecer o planes bajo techo si va a llover.', 'Planes: lo mejor para hoy arriba, y en cada actividad la mejor costa, las mejores horas y otros días.', 'Nueva animación de olas: las crestas avanzan hacia la isla.'],
    en: ['Map layers panel: webcams, viewpoints, coves and beaches, monuments, Talayotic sites, lighthouses, Camí de Cavalls and photos.', '"Recommended now" layer: sheltered beaches, the best sunset, or indoor plans if rain is coming.', 'Plans: today\'s best at the top, and for each activity the best coast, best hours and other days.', 'New wave animation: crests roll in towards the island.'] },
  { v: '1.2.0', f: '2026-12-08', es: ['Aviso cuando hay una versión nueva, y resumen de novedades al actualizar.', 'Datos de contacto del responsable en la privacidad.'],
    en: ['A notice when a new version is out, and a summary of what\'s new after updating.', 'Data controller contact details in the privacy section.'] },
  { v: '1.1.0', f: '2026-12-08', es: ['Pestaña Planes: snorkel, paddle surf, kayak, caballo, parapente y más, según la previsión de cada día.', 'Planes para cuando hace mal tiempo: museos, catas y excursiones al abrigo del viento.', 'Acerca de, novedades y privacidad.', 'El mapa de Windy solo se carga si lo pides.'],
    en: ['Plans tab: snorkelling, paddleboarding, kayaking, horse riding, paragliding and more, based on each day\'s forecast.', 'Bad-weather plans: museums, tastings and outings sheltered from the wind.', 'About, what\'s new and privacy.', 'The Windy map only loads when you ask for it.'] },
  { v: '1.0.0', f: '2026-12-08', es: ['Primera versión: webcams por zonas, nota del atardecer y el amanecer, viento y olas, avisos AEMET, radar de lluvia, planificador de viaje, galería #menorcalive y APK para Android.'],
    en: ['First release: webcams by area, sunset and sunrise rating, wind and waves, AEMET warnings, rain radar, trip planner, #menorcalive gallery and Android APK.'] },
];
const PRIV = {
  es: `<p><b>Responsable:</b> Rubén Díaz · <a href="mailto:menorcalive@gmail.com">menorcalive@gmail.com</a></p>
  <p>Menorca live no usa cookies, no tiene publicidad y no tiene cuentas de usuario. Por eso no te pedimos aceptar cookies.</p>
  <h4>Estadísticas de visitas</h4>
  <p>Contamos las visitas con GoatCounter, sin cookies y sin guardar tu IP: solo vemos cifras de conjunto (cuántas visitas, país, navegador y tamaño de pantalla).</p>
  <h4>Qué se guarda en tu móvil</h4>
  <ul><li>El idioma, tu pueblo de salida y las fechas de tu viaje, para recordarlos la próxima vez.</li><li>Las fotos que añades con «+ Foto» o compartes desde la galería del móvil (Compartir → Menorca live): se quedan en tu móvil, no se suben a ningún sitio.</li><li>Una copia de la previsión del tiempo durante una hora y la última nota prevista del sol, para abrir más rápido y para la foto con la previsión.</li></ul>
  <p>Se guarda en el almacenamiento del navegador (no son cookies) y lo puedes borrar desde los ajustes del navegador o de la app.</p>
  <h4>Tu ubicación</h4>
  <p>Solo se usa si tocas «Mi ubicación», para calcular cuánto tardas. Las coordenadas se envían al servicio de rutas (OSRM) para hacer el cálculo y no se guardan en ningún servidor nuestro.</p>
  <h4>Servicios externos</h4>
  <p>Para funcionar, la app carga datos de otros servicios. Al hacerlo, tu navegador les envía tu dirección IP, como en cualquier web:</p>
  <ul><li>Tiempo y mar: Open-Meteo. Avisos: AEMET vía Meteoalarm. Radar: RainViewer.</li><li>Mapa: Esri y OpenStreetMap. Fotos de los lugares del mapa: Google (My Maps). Rutas: OSRM.</li><li>Otras zonas: lo que escribes en el buscador va a Open-Meteo; el centro de la zona, a Wikidata, Wikipedia y OpenStreetMap (Nominatim y Overpass). No va tu nombre ni tu ubicación. Las zonas se guardan solo en tu móvil.</li><li>Webcams: Avista Baleares y Visiona · ConectaBalear.</li><li>Tipografías: Google Fonts. Librerías: cdnjs (Cloudflare).</li><li>Galería: copiamos de Instagram nuestras publicaciones y las fotos en las que nos etiquetan y aceptamos. Para verlas, la app no se conecta a Instagram.</li><li>Estadísticas de visitas: GoatCounter.</li><li>La web está alojada en GitHub Pages.</li><li>El mapa de Windy solo se carga si lo pides, y Windy puede usar sus propias cookies.</li></ul>
  <h4>Avisos de cielos espectaculares</h4>
  <p>Si los activas, el navegador te pide permiso para las notificaciones. Las calcula tu propio móvil; no guardamos ningún dato tuyo.</p>
  <h4>Correos y fotos de la comunidad</h4>
  <p>Los correos que nos envías se guardan como máximo 12 meses después de la última respuesta. Las fotos en las que nos etiquetas salen con tu nombre y las quitamos si nos lo pides. Puedes pedir ver, corregir o borrar tus datos por correo, y reclamar ante la AEPD.</p>`,
  en: `<p><b>Data controller:</b> Rubén Díaz · <a href="mailto:menorcalive@gmail.com">menorcalive@gmail.com</a></p>
  <p>Menorca live uses no cookies, has no ads and no user accounts. That's why you're not asked to accept cookies.</p>
  <h4>Visit statistics</h4>
  <p>We count visits with GoatCounter, without cookies and without storing your IP: we only see overall figures (number of visits, country, browser and screen size).</p>
  <h4>What is stored on your phone</h4>
  <ul><li>Your language, home town and trip dates, so they're remembered next time.</li><li>Photos you add with "+ Photo" or share from your phone gallery (Share → Menorca live): they stay on your phone and are not uploaded.</li><li>A copy of the weather forecast for one hour and the last predicted sun score, so the app opens faster and for the forecast photo.</li></ul>
  <p>This uses the browser's storage (not cookies), and you can clear it in your browser or app settings.</p>
  <h4>Your location</h4>
  <p>Only used if you tap "My location", to work out travel time. The coordinates are sent to the routing service (OSRM) for the calculation and are not stored on any server of ours.</p>
  <h4>External services</h4>
  <p>The app loads data from other services. As with any website, your browser sends them your IP address:</p>
  <ul><li>Weather and sea: Open-Meteo. Warnings: AEMET via Meteoalarm. Radar: RainViewer.</li><li>Map: Esri and OpenStreetMap. Photos of map places: Google (My Maps). Routes: OSRM.</li><li>Other areas: what you type in the search goes to Open-Meteo; the centre of the area goes to Wikidata, Wikipedia and OpenStreetMap (Nominatim and Overpass). Neither your name nor your location is sent. Areas are stored only on your phone.</li><li>Webcams: Avista Baleares and Visiona · ConectaBalear.</li><li>Fonts: Google Fonts. Libraries: cdnjs (Cloudflare).</li><li>Gallery: we copy our own posts from Instagram, plus photos we're tagged in and accept. Viewing them doesn't connect you to Instagram.</li><li>Visit statistics: GoatCounter.</li><li>The site is hosted on GitHub Pages.</li><li>The Windy map only loads if you ask, and Windy may use its own cookies.</li></ul>
  <h4>Spectacular sky alerts</h4>
  <p>If you turn them on, your browser asks for notification permission. They are worked out on your own phone; we store no data about you.</p>
  <h4>Emails and community photos</h4>
  <p>Emails you send us are kept at most 12 months after our last reply. Photos you tag us in show your name, and we remove them if you ask. You can ask by email to see, correct or delete your data, and complain to the Spanish Data Protection Agency (AEPD).</p>`,
};
const fecha = f => new Date(f + 'T12:00').toLocaleDateString(LANG, { day: 'numeric', month: 'long', year: 'numeric' });

// Buzón: abre el correo con el asunto y una plantilla. Solo incluye la versión de la app, ningún dato del móvil.
function correo(tipo) {
  const asunto = tipo === 'err' ? t('Error en Menorca live') : t('Sugerencia para Menorca live');
  const cuerpo = tipo === 'err' ? `${t('¿Qué ha pasado?')}\n\n${t('¿En qué pestaña o sitio?')}\n\n(Menorca live ${VERSION})` : `${t('Mi idea:')}\n\n(Menorca live ${VERSION})`;
  return `mailto:menorcalive@gmail.com?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
}
// «Quiero colaborar»: entrada para empresas, fotógrafos, servicios y experiencias (mientras no haya partners en la app)
window.correoColaborar = () => `mailto:menorcalive@gmail.com?subject=${encodeURIComponent(t('Quiero colaborar con Menorca live'))}&body=${encodeURIComponent(`${t('Quién soy (empresa, fotógrafo, servicio…):')}\n\n${t('Cómo me gustaría colaborar:')}\n\n${t('Web o Instagram:')}\n\n(Menorca live ${VERSION})`)}`;
function abrir() {
  const html = `<div class="about">
    <div class="ver"><svg viewBox="0 0 1000 680"><use href="#${FICHA.silueta || 'isla'}"/></svg><div><b>Menorca live</b>${t('Versión')} ${VERSION} · ${fecha(FECHA)}</div></div>
    <p class="visitas" id="visitas" hidden></p>
    <p>${t('Webcams en directo, nota del atardecer y viento para saber dónde ir hoy en Menorca.')}</p>
    <h3>${t('Novedades')}</h3>
    ${NOVEDADES.map(n => `<h4>${n.v} · ${fecha(n.f)}</h4><ul>${tx(n).map(x => `<li>${x}</li>`).join('')}</ul>`).join('')}
    <h3>${t('Privacidad y cookies')}</h3>
    ${tx(PRIV)}
    <p><a href="privacidad.html" target="_blank" rel="noopener">${t('Política de privacidad')} ↗</a> · <a href="legal.html" target="_blank" rel="noopener">${t('Aviso legal, términos y créditos')} ↗</a></p>
    <h3>${t('Contacto')}</h3>
    <p>Rubén Díaz · <a href="mailto:menorcalive@gmail.com">menorcalive@gmail.com</a><br>Instagram: <a href="https://www.instagram.com/menorca.live/" target="_blank" rel="noopener">@menorca.live</a></p>
    <div class="plBotones"><a class="btn alt" href="${correo('sug')}">${ICO('mail')} ${t('Enviar una sugerencia')}</a><a class="btn alt" href="${correo('err')}">${ICO('bug')} ${t('Avisar de un error')}</a></div>
    <div class="plBotones"><a class="btn alt" href="${correoColaborar()}">${ICO('handshake')} ${t('Quiero colaborar')}</a></div>
    <div class="plBotones"><button class="btn alt" data-guia="telefonos">${ICO('phone')} ${t('Teléfonos útiles')}</button></div>
    ${/Android/i.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches && !document.referrer.startsWith('android-app://') ? `<p><a class="btn" href="https://github.com/Menorca-Live/menorca-live.github.io/releases/latest/download/menorca-live.apk">${t('Descargar la app para Android')}</a></p>` : ''}
    <p style="opacity:.7;font-size:13px">${t('Los datos del tiempo son previsiones: antes de meterte en el mar o en la montaña, mira los avisos oficiales.')}</p>
  </div>`;
  A.abrirModal(t('Acerca de'), html);
  window.ESTADISTICAS?.visitas().then(v => {
    const p = document.getElementById('visitas'); if (!v || !p) return;
    p.innerHTML = `${ICO('users')} ${t('Visitas hoy')}: <b>${A.esc(v.hoy)}</b> · ${t('en total')}: <b>${A.esc(v.total)}</b>`;
    p.hidden = false;
  });
}
document.getElementById('info').onclick = abrir;
document.getElementById('info').setAttribute('aria-label', t('Acerca de'));
window.VERSION_APP = VERSION;

/* ---------- aviso de versión nueva ----------
   1) Con la app abierta: cada 30 min (y al volver a la app) mira el VERSION de about.js en el servidor;
      si es distinto, sale "Hay una versión nueva · Actualizar".
   2) Al abrir una versión nueva por primera vez: "Actualizado a la x.y.z · Ver novedades". */
function banner(html, accion) {
  let b = document.getElementById('nueva');
  if (!b) { b = document.createElement('div'); b.id = 'nueva'; document.body.append(b); }
  b.innerHTML = `<button class="nvOk">${html}</button><button class="nvX" aria-label="×">×</button>`;
  b.querySelector('.nvOk').onclick = () => { b.remove(); accion(); };
  b.querySelector('.nvX').onclick = () => b.remove();
}
const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
let avisada = null;
async function mirarVersion() {
  if (!location.protocol.startsWith('http')) return;
  try {
    const txt = await fetch('about.js?v=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : '');
    const m = txt.match(/VERSION = '([\d.]+)'/); if (!m || cmp(m[1], VERSION) <= 0 || avisada === m[1]) return;
    avisada = m[1];
    banner(`${ICO('sparkles')} ${t('Hay una versión nueva')} (${m[1]}) · <b>${t('Actualizar')}</b>`, async () => {
      try { const r = await navigator.serviceWorker?.getRegistration(); await r?.update(); } catch {}
      location.reload();
    });
  } catch {}
}
setTimeout(mirarVersion, 8000);
setInterval(mirarVersion, 30 * 60 * 1000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') mirarVersion(); });
try {
  const vista = localStorage.getItem('version-vista');
  if (vista && cmp(VERSION, vista) > 0) setTimeout(() => banner(`${ICO('party-popper')} ${t('Actualizado a la versión')} ${VERSION} · <b>${t('Ver novedades')}</b>`, abrir), 2500);
  localStorage.setItem('version-vista', VERSION);
} catch {}
window.mirarVersion = mirarVersion;
}
