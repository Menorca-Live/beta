// Planes: qué hacer cada día según la previsión (viento, olas, lluvia, temperatura del aire y del agua)
//
// CÓMO AÑADIR COSAS
// - Una actividad nueva: copia un bloque de ACTIVIDADES y cambia los números.
//     ideal / vale: límites para "Ideal" y para "Se puede". Si no cumple "vale", sale como "Hoy no".
//     viento (km/h, media de 10 a 18 h): [mínimo, máximo] · rachas (km/h, máximo) · ola (metros, máximo) · lluvia (% probabilidad máxima)
//     temp: [mín, máx] del aire · agua: temperatura mínima del mar
//     busca: lo que se busca en Google Maps para encontrar empresas · donde: 'costa' = la costa resguardada del viento
//     meses: [desde, hasta] en que suelen abrir las empresas (1 = enero)
// - Un plan para el mal tiempo: añade una línea a MAL_TIEMPO.
//     tipo 'techo' = bajo techo (vale con lluvia) · tipo 'abrigo' = al aire libre pero resguardado del viento
// - Los textos pueden ser solo en español ('Texto') o en varios idiomas ({ es: '…', en: '…' }).
{
const A = window.APP, $ = A.$, esc = A.esc, t = A.t, LANG = window.LANG, PLAYAS = FICHA.playas;
const MENORCA = FICHAS.menorca;   // estas listas son de su ficha; más abajo se usan las de la zona que se está viendo

MENORCA.actividades = [
  { id: 'snorkel', ico: 'rectangle-goggles', n: { es: 'Snorkel', en: 'Snorkelling', ca: 'Snorkel', de: 'Schnorcheln', it: 'Snorkeling', fr: 'Snorkeling' },
    d: { es: 'Agua clara en las calas resguardadas.', en: 'Clear water in the sheltered coves.', ca: 'Aigua clara a les cales arrecerades.', de: 'Klares Wasser in geschützten Buchten.', it: 'Acqua limpida nelle cale riparate.', fr: 'Eau claire dans les criques abritées.' },
    ideal: { viento: [0, 18], ola: .4, lluvia: 30, temp: [20, 40], agua: 21 }, vale: { viento: [0, 25], ola: .7, lluvia: 50, temp: [16, 40], agua: 17 },
    busca: 'snorkel', donde: 'costa', mar: true, meses: [5, 10] },
  { id: 'paddle', ico: 'waves', n: { es: 'Paddle surf', en: 'Paddleboarding', ca: 'Paddle surf', de: 'Stand-up-Paddling', it: 'Paddle surf', fr: 'Paddle' },
    d: { es: 'Necesita mar plano y poco viento.', en: 'Needs flat water and little wind.', ca: 'Necessita mar plana i poc vent.', de: 'Braucht flaches Wasser und wenig Wind.', it: 'Serve mare piatto e poco vento.', fr: 'Il faut une mer plate et peu de vent.' },
    ideal: { viento: [0, 12], ola: .3, lluvia: 30, temp: [18, 40] }, vale: { viento: [0, 18], ola: .5, lluvia: 50, temp: [14, 40] },
    busca: 'alquiler paddle surf', donde: 'costa', mar: true, tierra: true, meses: [5, 10] },
  { id: 'kayak', ico: 'kayak', n: { es: 'Kayak', en: 'Kayaking', ca: 'Caiac', de: 'Kajak', it: 'Kayak', fr: 'Kayak' },
    d: { es: 'Llega a calas que solo se ven desde el mar.', en: 'Reach coves you can only see from the sea.', ca: 'Arriba a cales que només es veuen des de la mar.', de: 'Buchten, die man nur vom Meer aus sieht.', it: 'Arriva a cale che si vedono solo dal mare.', fr: 'Des criques visibles seulement depuis la mer.' },
    ideal: { viento: [0, 15], ola: .5, lluvia: 30, temp: [16, 40] }, vale: { viento: [0, 22], ola: .8, lluvia: 50, temp: [12, 40] },
    busca: 'kayak', donde: 'costa', mar: true, tierra: true, meses: [4, 10] },
  { id: 'buceo', ico: 'fish', n: { es: 'Buceo', en: 'Scuba diving', ca: 'Busseig', de: 'Tauchen', it: 'Immersioni', fr: 'Plongée' },
    d: { es: 'Con neopreno vale casi todo el año si el mar deja.', en: 'With a wetsuit it works most of the year if the sea allows.', ca: 'Amb neoprè val gairebé tot l\'any si la mar ho permet.', de: 'Mit Neopren fast ganzjährig, wenn das Meer mitspielt.', it: 'Con la muta va bene quasi tutto l\'anno se il mare lo permette.', fr: 'Avec une combinaison, presque toute l\'année si la mer le permet.' },
    ideal: { viento: [0, 25], ola: .8, lluvia: 60 }, vale: { viento: [0, 32], ola: 1.2, lluvia: 80 },
    busca: 'centro de buceo', donde: 'costa', mar: true, meses: [4, 11] },
  { id: 'barco', ico: 'sailboat', n: { es: 'Excursión en barco', en: 'Boat trip', ca: 'Excursió en barca', de: 'Bootsausflug', it: 'Gita in barca', fr: 'Sortie en bateau' },
    d: { es: 'Vuelta a las calas o alquiler de barca sin titulación.', en: 'Cove tours or license-free boat hire.', ca: 'Volta a les cales o lloguer de barca sense títol.', de: 'Buchtentouren oder führerscheinfreie Boote.', it: 'Giro delle cale o barca senza patente.', fr: 'Tour des criques ou bateau sans permis.' },
    ideal: { viento: [0, 20], ola: .6, lluvia: 30, temp: [18, 40] }, vale: { viento: [0, 28], ola: 1, lluvia: 50, temp: [14, 40] },
    busca: 'excursiones en barco', donde: 'costa', mar: true, meses: [5, 10] },
  { id: 'vela', ico: 'wind', n: { es: 'Windsurf y vela', en: 'Windsurfing & sailing', ca: 'Windsurf i vela', de: 'Windsurfen & Segeln', it: 'Windsurf e vela', fr: 'Planche à voile et voile' },
    d: { es: 'La bahía de Fornells: agua tranquila y viento constante.', en: 'Fornells bay: calm water and steady wind.', ca: 'La badia de Fornells: aigua tranquil·la i vent constant.', de: 'Bucht von Fornells: ruhiges Wasser, konstanter Wind.', it: 'Baia di Fornells: acqua calma e vento costante.', fr: 'Baie de Fornells : eau calme et vent régulier.' },
    ideal: { viento: [15, 32], lluvia: 40, temp: [16, 40] }, vale: { viento: [10, 40], lluvia: 60, temp: [12, 40] },
    busca: 'windsurf Fornells', donde: { es: 'Bahía de Fornells', en: 'Fornells bay', ca: 'Badia de Fornells', de: 'Bucht von Fornells', it: 'Baia di Fornells', fr: 'Baie de Fornells' }, meses: [4, 10] },
  { id: 'caballo', ico: 'paw-print', n: { es: 'Ruta a caballo', en: 'Horse riding', ca: 'Ruta a cavall', de: 'Ausritt', it: 'Passeggiata a cavallo', fr: 'Balade à cheval' },
    d: { es: 'Por el Camí de Cavalls, con caballo menorquín.', en: 'Along the Camí de Cavalls on a Menorcan horse.', ca: 'Pel Camí de Cavalls, amb cavall menorquí.', de: 'Auf dem Camí de Cavalls mit Menorca-Pferden.', it: 'Sul Camí de Cavalls con cavallo minorchino.', fr: 'Sur le Camí de Cavalls, avec un cheval minorquin.' },
    ideal: { viento: [0, 35], lluvia: 30, temp: [10, 29] }, vale: { viento: [0, 45], lluvia: 50, temp: [6, 33] },
    busca: 'rutas a caballo', donde: { es: 'Sobre todo en la zona de Ciutadella', en: 'Mostly around Ciutadella', ca: 'Sobretot a la zona de Ciutadella', de: 'Vor allem bei Ciutadella', it: 'Soprattutto nella zona di Ciutadella', fr: 'Surtout autour de Ciutadella' } },
  { id: 'parapente', ico: 'wind-arrow-up', n: { es: 'Parapente', en: 'Paragliding', ca: 'Parapent', de: 'Gleitschirmfliegen', it: 'Parapendio', fr: 'Parapente' },
    d: { es: 'Vuelos biplaza con pilotos locales. Confírmalo antes: depende mucho del viento.', en: 'Tandem flights with local pilots. Check first: it depends a lot on the wind.', ca: 'Vols biplaça amb pilots locals. Confirma-ho abans: depèn molt del vent.', de: 'Tandemflüge mit lokalen Piloten. Vorher fragen: stark windabhängig.', it: 'Voli biposto con piloti locali. Chiedi prima: dipende molto dal vento.', fr: 'Vols biplace avec des pilotes locaux. Vérifie avant : ça dépend beaucoup du vent.' },
    ideal: { viento: [8, 20], rachas: 30, lluvia: 10, temp: [8, 34] }, vale: { viento: [5, 25], rachas: 38, lluvia: 25, temp: [5, 36] },
    busca: 'parapente', donde: { es: 'Despegues en el centro, como Monte Toro', en: 'Take-offs inland, such as Monte Toro', ca: 'Enlairaments al centre, com Monte Toro', de: 'Startplätze im Inland, z. B. Monte Toro', it: 'Decolli nell\'entroterra, come Monte Toro', fr: 'Décollages à l\'intérieur, comme le Monte Toro' } },
  { id: 'cami', ico: 'footprints', n: { es: 'Caminar el Camí de Cavalls', en: 'Hike the Camí de Cavalls', ca: 'Caminar el Camí de Cavalls', de: 'Wandern auf dem Camí de Cavalls', it: 'Camminare sul Camí de Cavalls', fr: 'Randonnée sur le Camí de Cavalls' },
    d: { es: 'Elige un tramo de la costa resguardada. Las etapas están en el mapa.', en: 'Pick a stretch on the sheltered coast. The stages are on the map.', ca: 'Tria un tram de la costa arrecerada. Les etapes són al mapa.', de: 'Wähle einen Abschnitt an der geschützten Küste. Die Etappen sind auf der Karte.', it: 'Scegli un tratto della costa riparata. Le tappe sono sulla mappa.', fr: 'Choisis un tronçon sur la côte abritée. Les étapes sont sur la carte.' },
    ideal: { viento: [0, 40], lluvia: 30, temp: [8, 27] }, vale: { viento: [0, 55], lluvia: 50, temp: [4, 31] },
    donde: 'costa' },
  { id: 'bici', ico: 'bike', n: { es: 'Bici', en: 'Cycling', ca: 'Bici', de: 'Radfahren', it: 'Bici', fr: 'Vélo' },
    d: { es: 'Carreteras tranquilas entre pueblos y caminos rurales.', en: 'Quiet roads between villages and country lanes.', ca: 'Carreteres tranquil·les entre pobles i camins rurals.', de: 'Ruhige Straßen und Feldwege.', it: 'Strade tranquille tra paesi e sentieri di campagna.', fr: 'Routes calmes entre villages et chemins ruraux.' },
    ideal: { viento: [0, 25], lluvia: 20, temp: [10, 28] }, vale: { viento: [0, 35], lluvia: 40, temp: [6, 32] },
    busca: 'alquiler bicicletas' },
  { id: 'talaiots', ico: 'stone', n: { es: 'Poblados talayóticos', en: 'Talayotic sites', ca: 'Poblats talaiòtics', de: 'Talayotische Stätten', it: 'Villaggi talaiotici', fr: 'Sites talayotiques' },
    d: { es: 'Navetas, taulas y talayots: con nubes la luz es mejor.', en: 'Navetas, taulas and talayots: clouds give better light.', ca: 'Navetes, taules i talaiots: amb núvols la llum és millor.', de: 'Navetas, Taulas und Talayots: Wolken geben besseres Licht.', it: 'Navetas, taulas e talaiots: con le nuvole la luce è migliore.', fr: 'Navetas, taulas et talayots : avec des nuages la lumière est meilleure.' },
    ideal: { viento: [0, 50], lluvia: 40, temp: [6, 30] }, vale: { viento: [0, 65], lluvia: 60, temp: [3, 34] },
    busca: 'yacimiento talayótico', boton: 'Ver dónde están' },
];

MENORCA.malTiempo = [
  { tipo: 'techo', n: 'Museu de Menorca', z: 'Maó', ll: [39.8911361, 4.2610233], d: { es: 'Prehistoria, romanos e historia de la isla en un antiguo convento.', en: 'Prehistory, Romans and island history in an old convent.' } },
  { tipo: 'techo', n: 'Museu Municipal de Ciutadella', z: 'Ciutadella', ll: [40.0048003, 3.8375358], d: { es: 'En el Bastió de sa Font, un baluarte de la muralla sobre el puerto.', en: 'In the Bastió de sa Font, a bastion of the old walls above the port.' } },
  { tipo: 'techo', n: 'Destilería Xoriguer', z: 'Maó', ll: [39.8914187, 4.2618891], d: { es: 'El gin de Menorca: alambiques y cata en el puerto.', en: 'Menorcan gin: stills and tasting on the harbour.' } },
  { tipo: 'techo', n: 'Quesería DO Mahón-Menorca', z: { es: 'Varias', en: 'Several' }, q: 'quesería visitas Menorca', d: { es: 'Visita a una granja y cata de queso de Mahón.', en: 'Farm visit and Mahón cheese tasting.' } },
  { tipo: 'techo', n: { es: 'Bodega de vino de Menorca', en: 'Menorcan winery' }, z: { es: 'Varias', en: 'Several' }, q: 'bodega visitas Menorca', d: { es: 'Visita y cata de vinos de la isla.', en: 'Tour and tasting of island wines.' } },
  { tipo: 'techo', n: 'Mercat des Claustre', z: 'Maó', ll: [39.8888488, 4.2665111], q: 'Claustre del Carme Maó', d: { es: 'Mercado en el claustro del Carmen, con vistas al puerto.', en: 'Market in the Carmen cloister, overlooking the port.' } },
  { tipo: 'techo', n: 'Fort Marlborough', z: 'Es Castell', ll: [39.8630335, 4.3014479], d: { es: 'Fuerte excavado en la roca, con galerías. En invierno abre menos días.', en: 'Fort carved into the rock, with tunnels. Fewer opening days in winter.' } },
  { tipo: 'abrigo', n: { es: 'Casco antiguo de Ciutadella', en: 'Ciutadella old town' }, z: 'Ciutadella', ll: [40.0017, 3.8389], q: 'Catedral de Ciutadella', d: { es: 'Catedral, palacios y los porches de Ses Voltes para resguardarte.', en: 'Cathedral, palaces and the Ses Voltes arcades for shelter.' } },
  { tipo: 'abrigo', n: 'Fortalesa de La Mola', z: 'Maó', ll: [39.8763, 4.3111], d: { es: 'Fortaleza del s. XIX con túneles, en la boca del puerto.', en: '19th-century fortress with tunnels at the harbour mouth.' } },
  { tipo: 'abrigo', n: "Barranc d'Algendar", z: 'Ferreries', ll: [39.9500, 3.9590], d: { es: 'Barranco verde y profundo, resguardado del viento.', en: 'Deep green gorge, sheltered from the wind.' } },
  { tipo: 'abrigo', n: "Lithica, Pedreres de s'Hostal", z: 'Ciutadella', ll: [40.0044, 3.8680], d: { es: 'Antiguas canteras con jardines, al abrigo del viento.', en: 'Old quarries turned into gardens, out of the wind.' } },
  { tipo: 'abrigo', n: 'Naveta des Tudons', z: 'Ciutadella', ll: [40.0032, 3.8916], d: { es: 'El monumento talayótico más famoso. Visita corta.', en: 'The best-known Talayotic monument. A short visit.' } },
  { tipo: 'abrigo', n: "Torre d'en Galmés", z: 'Alaior', ll: [39.9031, 4.1157], d: { es: 'Uno de los poblados talayóticos más grandes.', en: 'One of the largest Talayotic villages.' } },
  { tipo: 'abrigo', n: 'Monte Toro', z: 'Es Mercadal', ll: [39.9851, 4.1129], d: { es: 'El punto más alto: cuando escampa se ve toda la isla.', en: 'The highest point: when it clears you see the whole island.' } },
];

// Ideas de qué hacer en Menorca (texto propio, sin enlazar a otras webs)
//   con: 'sol' = mejor con buen tiempo · 'siempre' = cualquier día · 'noche' = de noche
//   ll: coordenadas para «Ver en el mapa» · meses: [desde, hasta] si solo es en temporada
MENORCA.ideas = [
  { nivel: 'tipico', ico: 'ship', con: 'siempre', n: { es: 'Barco por el puerto de Maó', en: 'Boat trip around Maó harbour' }, z: 'Maó', ll: [39.8895, 4.2690],
    d: { es: 'Uno de los puertos naturales más grandes del Mediterráneo: la Illa del Rei, el Lazareto y las fortalezas desde el agua. Dentro del puerto el mar está tranquilo aunque haga viento.', en: 'One of the largest natural harbours in the Mediterranean: Illa del Rei, the Lazaretto and the forts from the water. Inside the harbour the sea stays calm even when it\'s windy.' } },
  { nivel: 'tipico', ico: 'soup', con: 'siempre', n: { es: 'Caldereta de langosta en Fornells', en: 'Lobster stew in Fornells' }, z: 'Fornells', ll: [40.0560, 4.1320],
    d: { es: 'El plato más famoso de la isla, en el pueblo de pescadores de la bahía. Reserva, sobre todo en verano.', en: 'The island\'s most famous dish, in the fishing village on the bay. Book ahead, especially in summer.' } },
  { nivel: 'diferente', ico: 'bird', con: 'siempre', n: { es: "S'Albufera des Grau", en: "S'Albufera des Grau" }, z: 'Es Grau', ll: [39.9570, 4.2570],
    d: { es: 'El corazón de la Reserva de Biosfera: laguna, aves y senderos fáciles que llegan hasta el mar en Es Grau.', en: 'The heart of the Biosphere Reserve: a lagoon, birds and easy trails down to the sea at Es Grau.' } },
  { nivel: 'tipico', ico: 'house', con: 'sol', n: { es: 'Binibeca Vell', en: 'Binibeca Vell' }, z: 'Sant Lluís', ll: [39.8170, 4.2280],
    d: { es: 'Callejuelas blancas que parecen un pueblo de pescadores. Ve temprano o al final del día: es una urbanización con vecinos, respeta el silencio.', en: 'White alleys that look like a fishing village. Go early or late: people live here, so keep it quiet.' } },
  { nivel: 'tipico', ico: 'tree-palm', con: 'sol', meses: [5, 10], n: { es: 'Macarella y Macarelleta', en: 'Macarella and Macarelleta' }, z: 'Ciutadella', ll: [39.9373, 3.9372],
    d: { es: 'Las calas vírgenes más conocidas del sur. En verano el acceso en coche está limitado: ve temprano, en bus o caminando por el Camí de Cavalls desde Cala Galdana.', en: 'The best-known unspoilt coves in the south. In summer car access is limited: go early, by bus, or walk the Camí de Cavalls from Cala Galdana.' } },
  { nivel: 'diferente', ico: 'waves', con: 'sol', n: { es: 'Cala Pregonda', en: 'Cala Pregonda' }, z: 'Es Mercadal', ll: [40.0555, 4.0408],
    d: { es: 'Arena dorada y rocas rojizas en la costa norte. Elige un día sin tramontana: con viento del norte el mar entra fuerte.', en: 'Golden sand and reddish rocks on the north coast. Pick a day without tramuntana: with a north wind the sea gets rough.' } },
  { nivel: 'diferente', ico: 'castle', con: 'sol', n: { es: "Castell de Santa Àgueda", en: "Santa Àgueda castle" }, z: 'Ferreries', ll: [39.9830, 3.9680],
    d: { es: 'Subida por un camino empedrado hasta las ruinas de un castillo en lo alto de un monte, con vistas a las dos costas.', en: 'A cobbled path up to castle ruins on a hilltop, with views of both coasts.' } },
  { nivel: 'diferente', ico: 'mountain', con: 'siempre', n: { es: 'Cova des Coloms', en: 'Cova des Coloms' }, z: 'Es Migjorn Gran', ll: [39.9283, 4.0360],
    d: { es: 'Una cueva enorme en el barranco de Binigaus, a la que llaman «la catedral». Paseo por el barranco, también fresco en verano.', en: 'A huge cave in the Binigaus gorge, nicknamed "the cathedral". A walk through the gorge that stays cool in summer.' } },
  { nivel: 'tipico', ico: 'store', con: 'siempre', n: { es: 'Avarcas menorquinas', en: 'Menorcan avarcas' }, z: { es: 'Ciutadella y Ferreries', en: 'Ciutadella and Ferreries' }, ll: [40.0017, 3.8389],
    d: { es: 'La sandalia tradicional de la isla, hecha a mano. Buen plan para una tarde por el centro de Ciutadella.', en: 'The island\'s traditional handmade sandal. A nice plan for an afternoon in central Ciutadella.' } },
  { nivel: 'nadie', ico: 'telescope', con: 'noche', n: { es: 'Mirar las estrellas', en: 'Stargazing' }, z: { es: 'Lejos de los pueblos', en: 'Away from towns' },
    d: { es: 'Menorca tiene cielos muy oscuros. En la pestaña Sol tienes la luna y cuándo se ve la Vía Láctea.', en: 'Menorca has very dark skies. The Sun tab shows the moon and when the Milky Way is visible.' } },
  { nivel: 'tipico', ico: 'party-popper', con: 'siempre', meses: [6, 6], n: { es: 'Fiestas de Sant Joan', en: 'Sant Joan festival' }, z: 'Ciutadella', ll: [40.0017, 3.8389],
    d: { es: 'A finales de junio, caballos y jinetes llenan Ciutadella en la fiesta más famosa de la isla.', en: 'At the end of June, horses and riders fill Ciutadella for the island\'s most famous festival.' } },
  { nivel: 'tipico', ico: 'party-popper', con: 'noche', meses: [7, 9], n: { es: 'Fiestas de los pueblos', en: 'Village festivals' }, z: { es: 'Toda la isla', en: 'All over the island' },
    d: { es: 'De julio a septiembre cada pueblo tiene su fiesta con caballos, el jaleo en la plaza y verbena por la noche. En la Agenda de esta pestaña salen las fechas.', en: 'From July to September each town holds its festival: horses, the "jaleo" in the square and a dance at night. Dates show up in the Agenda on this tab.' } },
  { nivel: 'tipico', ico: 'store', con: 'noche', meses: [6, 9], n: { es: 'Mercados artesanales de verano', en: 'Summer craft markets' }, z: { es: 'Varios pueblos', en: 'Several towns' },
    d: { es: 'En verano casi cada noche hay mercadillo de artesanía en algún pueblo: bisutería, cerámica, quesos y productos de la isla. Un paseo tranquilo después de la playa.', en: 'In summer there is a craft market in some town almost every evening: jewellery, pottery, cheese and local produce. A relaxed stroll after the beach.' } },
  { nivel: 'diferente', ico: 'shopping-basket', con: 'siempre', meses: [12, 12], n: { es: 'Mercados de Navidad', en: 'Christmas markets' }, z: { es: 'Alaior, Es Castell, Ciutadella…', en: 'Alaior, Es Castell, Ciutadella…' },
    d: { es: 'En diciembre las plazas se llenan de casetas, música a la hora del vermut y visitas de Papá Noel. Buen plan de tarde aunque no haga tiempo de playa.', en: 'In December the town squares fill with stalls, music at aperitif time and visits from Father Christmas. A good afternoon plan when it\'s not beach weather.' } },
  { nivel: 'nadie', ico: 'church', con: 'noche', meses: [12, 12], n: { es: 'Navidad menorquina: belenes y Sibil·la', en: 'Menorcan Christmas: nativity scenes and the Sibyl' }, z: { es: 'Iglesias de la isla', en: 'Island churches' },
    d: { es: 'La noche del 24 se canta el Cant de la Sibil·la, una tradición medieval, en varias iglesias. Antes y después de Navidad, muchas parroquias montan belenes grandes que se pueden visitar.', en: 'On the night of the 24th the medieval Song of the Sibyl is sung in several churches. Around Christmas many parishes set up large nativity scenes you can visit.' } },
  { nivel: 'diferente', ico: 'drama', con: 'noche', n: { es: 'Teatro o concierto en Maó', en: 'A play or concert in Maó' }, z: 'Maó', ll: [39.8883, 4.2620],
    d: { es: 'El Teatre Principal de Maó es el teatro de ópera más antiguo de España y sigue con programación todo el año. El Orfeó Maonès y el Ateneu también organizan actos casi cada semana.', en: 'Maó\'s Teatre Principal is the oldest opera house in Spain and still runs a full programme all year. The Orfeó Maonès and the Ateneu also host events almost every week.' } },
  { nivel: 'nadie', ico: 'hammer', con: 'siempre', n: { es: 'Centre Artesanal de Menorca', en: 'Menorca Craft Centre' }, z: 'Es Mercadal', ll: [39.9905, 4.0905],
    d: { es: 'Muestra de la artesanía de la isla, con talleres para familias en vacaciones. Bajo techo, así que sirve también en días de lluvia.', en: 'A showcase of the island\'s crafts, with family workshops during the holidays. It\'s indoors, so it works on rainy days too.' } },
  { nivel: 'nadie', ico: 'sailboat', con: 'siempre', n: { es: 'Thalassa, el mar de Es Castell', en: 'Thalassa, Es Castell\'s sea heritage' }, z: 'Es Castell', ll: [39.8775, 4.2935],
    d: { es: 'Centro dedicado a la tradición marinera de la isla, en Es Castell. Algunos fines de semana hay conciertos pequeños. Después se puede cenar en el puerto.', en: 'A centre about the island\'s seafaring tradition, in Es Castell. Some weekends it hosts small concerts. Then have dinner by the harbour.' } },
  // Lo que no hace nadie
  { nivel: 'nadie', ico: 'kayak', con: 'sol', n: { es: 'El puerto de Maó en kayak al amanecer', en: 'Maó harbour by kayak at sunrise' }, z: 'Maó', q: 'Port de Maó',
    d: { es: 'A primera hora el puerto está quieto como un lago y casi no hay barcos. Remas entre calas pequeñas e islotes, y vuelves antes de que empiece el tráfico.', en: 'At first light the harbour is as still as a lake and there are hardly any boats. Paddle past little coves and islets and be back before the traffic starts.' } },
  { nivel: 'nadie', ico: 'stone', con: 'sol', n: { es: 'Barracas de piedra seca', en: 'Dry-stone shelters' }, z: { es: 'Campo de Ciutadella', en: 'Ciutadella countryside' }, q: 'barraques de bestiar Ciutadella',
    d: { es: 'Construcciones escalonadas de piedra que los payeses levantaban para el ganado. Están junto a los caminos rurales del oeste; mira desde el camino y respeta las fincas.', en: 'Stepped stone buildings that farmers built for livestock. You\'ll find them along the rural lanes in the west; look from the path and respect the farms.' } },
  { nivel: 'nadie', ico: 'shopping-basket', con: 'siempre', n: { es: 'Queso comprado en el lloc', en: 'Cheese bought at the farm' }, z: { es: 'Fincas de toda la isla', en: 'Farms all over the island' }, q: 'queso Mahón-Menorca venta directa',
    d: { es: 'Muchas fincas (llocs) venden su queso Mahón-Menorca directamente. Pregunta por el curado y el semicurado, y si se puede ver dónde lo hacen.', en: 'Many farms (llocs) sell their own Mahón-Menorca cheese directly. Ask for cured and semi-cured, and whether you can see where it\'s made.' } },
  { nivel: 'diferente', ico: 'sunrise', con: 'sol', n: { es: 'Amanecer en Favàritx', en: 'Sunrise at Favàritx' }, z: 'Maó', ll: [39.99739, 4.26634],
    d: { es: 'Un paisaje casi lunar de pizarra oscura alrededor del faro. Al amanecer, con la luz de lado, es cuando más impresiona.', en: 'An almost lunar landscape of dark slate around the lighthouse. At sunrise, with low side light, it\'s at its most striking.' } },
  // Low cost (precio orientativo por persona)
  { nivel: 'diferente', ico: 'sunset', con: 'sol', precio: { es: '≈ 8 € por persona', en: '≈ €8 per person' }, n: { es: 'Picnic al atardecer en el Pont d\'en Gil', en: 'Sunset picnic at Pont d\'en Gil' }, z: 'Ciutadella', ll: [40.0109191, 3.7942378],
    d: { es: 'Compra bocadillos, fruta y bebida en el súper y llévatelo a ver el sol caer detrás del arco. Uno de los mejores atardeceres de la isla por el precio de una merienda.', en: 'Grab sandwiches, fruit and drinks at the supermarket and watch the sun go down behind the arch. One of the island\'s best sunsets for the price of a snack.' } },
  { nivel: 'tipico', ico: 'footprints', con: 'sol', precio: { es: 'Gratis', en: 'Free' }, n: { es: 'Una etapa del Camí de Cavalls', en: 'A stage of the Camí de Cavalls' }, z: { es: 'Toda la costa', en: 'The whole coast' }, q: 'Camí de Cavalls',
    d: { es: 'El camino que da la vuelta a la isla, dividido en etapas. Elige una corta, lleva agua y bañador: casi todas pasan por calas.', en: 'The path that circles the island, split into stages. Pick a short one and bring water and swimwear: most pass by coves.' } },
  { nivel: 'tipico', ico: 'rectangle-goggles', con: 'sol', precio: { es: 'Gratis con tus gafas', en: 'Free with your own mask' }, n: { es: 'Snorkel por tu cuenta', en: 'Snorkelling on your own' }, z: { es: 'Costa resguardada del día', en: 'The sheltered coast of the day' }, q: 'calas snorkel Menorca',
    d: { es: 'Con unas gafas y un tubo basta. Elige la costa resguardada del viento (la tienes arriba en Planes) y ve por la mañana, cuando el agua está más clara.', en: 'A mask and snorkel is all you need. Pick the coast sheltered from the wind (shown above in Plans) and go in the morning, when the water is clearest.' } },
  { nivel: 'tipico', ico: 'store', con: 'noche', meses: [6, 9], precio: { es: 'Gratis (pasear)', en: 'Free (just browsing)' }, n: { es: 'Paseo por un mercadillo nocturno', en: 'Stroll round a night market' }, z: { es: 'Varios pueblos', en: 'Several towns' },
    d: { es: 'En verano hay mercadillo casi cada noche en algún pueblo. Mira cuál toca hoy en la Guía de Mercadillos.', en: 'In summer there\'s a market almost every evening in some town. Check which one is on today in the Markets guide.' } },
];

/* ---------- utilidades ---------- */
/* ---------- actividades de las demás zonas ----------
   Con mar, las de agua de Menorca (sus textos valen en cualquier costa). Las de tierra son estas. */
const TIERRA = [
  { id: 'senderismo', ico: 'footprints', n: { es: 'Senderismo', en: 'Hiking', ca: 'Senderisme', de: 'Wandern', it: 'Escursionismo', fr: 'Randonnée' },
    d: { es: 'Rutas por el campo y la montaña. En altura hace más frío y sopla más que en el pueblo.', en: 'Country and mountain trails. Higher up it is colder and windier than in town.', ca: 'Rutes pel camp i la muntanya. A dalt fa més fred i bufa més que al poble.', de: 'Wege durch Land und Berge. Oben ist es kälter und windiger als im Ort.', it: 'Sentieri tra campagna e montagna. In quota fa più freddo e tira più vento che in paese.', fr: 'Sentiers de campagne et de montagne. En altitude, il fait plus froid et plus venteux qu’au village.' },
    ideal: { viento: [0, 25], rachas: 45, lluvia: 25, temp: [7, 27] }, vale: { viento: [0, 38], rachas: 65, lluvia: 45, temp: [1, 32] }, busca: 'rutas de senderismo', boton: 'Buscar rutas' },
  { id: 'bici2', ico: 'bike', n: { es: 'Bici', en: 'Cycling', ca: 'Bici', de: 'Radfahren', it: 'Bici', fr: 'Vélo' },
    d: { es: 'Carreteras tranquilas entre pueblos y caminos rurales.', en: 'Quiet roads between villages and country lanes.', ca: 'Carreteres tranquil·les entre pobles i camins rurals.', de: 'Ruhige Straßen zwischen Dörfern und Feldwege.', it: 'Strade tranquille tra i paesi e sentieri di campagna.', fr: 'Routes calmes entre villages et chemins de campagne.' },
    ideal: { viento: [0, 25], lluvia: 20, temp: [10, 28] }, vale: { viento: [0, 35], lluvia: 40, temp: [4, 33] }, busca: 'alquiler bicicletas' },
  { id: 'casco', ico: 'landmark', n: { es: 'Paseo y monumentos', en: 'Stroll and sights', ca: 'Passeig i monuments', de: 'Bummeln und Sehenswürdigkeiten', it: 'Passeggiata e monumenti', fr: 'Balade et monuments' },
    d: { es: 'Los monumentos están en el mapa y más abajo, en Ideas.', en: 'The sights are on the map and below, under Ideas.', ca: 'Els monuments són al mapa i més avall, a Idees.', de: 'Die Sehenswürdigkeiten stehen auf der Karte und unten bei den Ideen.', it: 'I monumenti sono sulla mappa e più in basso, in Idee.', fr: 'Les monuments sont sur la carte et plus bas, dans Idées.' },
    ideal: { viento: [0, 40], lluvia: 35, temp: [4, 31] }, vale: { viento: [0, 60], lluvia: 65, temp: [-5, 37] }, busca: 'qué ver', boton: 'Buscar en Google Maps' },
  { id: 'museos', ico: 'palette', n: { es: 'Museos', en: 'Museums', ca: 'Museus', de: 'Museen', it: 'Musei', fr: 'Musées' },
    d: { es: 'Bajo techo: valen con cualquier tiempo. Mira el horario antes de ir.', en: 'Indoors: fine in any weather. Check opening times first.', ca: 'Sota sostre: valen amb qualsevol temps. Mira l’horari abans d’anar-hi.', de: 'Drinnen: geht bei jedem Wetter. Vorher Öffnungszeiten prüfen.', it: 'Al coperto: vanno bene con qualsiasi tempo. Controlla prima gli orari.', fr: 'À l’abri : parfait par tous les temps. Vérifie les horaires avant.' },
    ideal: {}, vale: {}, busca: 'museos', boton: 'Buscar en Google Maps' },
];
if (FICHA !== MENORCA) {
  FICHA.actividades = [...(FICHA.mar ? MENORCA.actividades.filter(a => ['snorkel', 'paddle', 'kayak', 'buceo', 'barco'].includes(a.id)) : []), ...TIERRA];
  FICHA.trucos = [
    { ico: 'triangle-alert', si: c => c.temp <= 5, es: 'Día frío: por la mañana puede haber hielo en carreteras y sendas a la sombra. Sal con el sol ya alto.', en: 'Cold day: there may be ice on shaded roads and paths in the morning. Set out once the sun is up.', ca: 'Dia fred: al matí hi pot haver gel a carreteres i camins ombrívols. Surt amb el sol ja alt.', de: 'Kalter Tag: Morgens kann es auf schattigen Straßen und Wegen glatt sein. Geh erst los, wenn die Sonne hoch steht.', it: 'Giornata fredda: al mattino può esserci ghiaccio su strade e sentieri in ombra. Parti con il sole già alto.', fr: 'Journée froide : le matin, il peut y avoir du verglas sur les routes et sentiers à l’ombre. Pars quand le soleil est haut.' },
    { ico: 'wind', si: c => c.rachas >= 55, es: 'Rachas fuertes: evita cumbres, crestas y bosques con ramas sueltas.', en: 'Strong gusts: avoid peaks, ridges and woods with loose branches.', ca: 'Ratxes fortes: evita cims, carenes i boscos amb branques soltes.', de: 'Starke Böen: Meide Gipfel, Grate und Wälder mit losen Ästen.', it: 'Raffiche forti: evita cime, creste e boschi con rami pericolanti.', fr: 'Fortes rafales : évite sommets, crêtes et forêts aux branches instables.' },
    { ico: 'sun', si: c => c.temp >= 32, es: 'Mucho calor: camina a primera hora, lleva más agua de la que crees y evita el sol entre las 12 y las 17 h.', en: 'Very hot: walk early, take more water than you think and avoid the sun between 12 and 5 pm.', ca: 'Molta calor: camina a primera hora, porta més aigua de la que et penses i evita el sol entre les 12 i les 17 h.', de: 'Sehr heiß: Geh früh los, nimm mehr Wasser mit als gedacht und meide die Sonne von 12 bis 17 Uhr.', it: 'Molto caldo: cammina presto, porta più acqua di quanto pensi ed evita il sole tra le 12 e le 17.', fr: 'Très chaud : marche tôt, emporte plus d’eau que prévu et évite le soleil entre 12 h et 17 h.' },
  ];
}
const { actividades: ACTIVIDADES, malTiempo: MAL_TIEMPO, ideas: IDEAS } = FICHA;
const FALL = { ca: 'es', de: 'en', it: 'en', fr: 'en', en: 'es' };
const tx = v => v == null ? '' : typeof v === 'string' ? v : (v[LANG] || v[FALL[LANG]] || v.es || v.en || '');
const gmaps = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const ABRE = { N: 0, E: 90, S: 180, W: 270 }, ZONA = FICHA.costaZona;
const COSTAS = FICHA.costas;
const dif = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const media = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
const hh = h => String(h).padStart(2, '0') + ':00';
const NIVEL = () => ['<em class="no">' + t('Hoy no') + '</em>', '<em class="meh">' + t('Se puede') + '</em>', '<em class="si">' + t('Ideal') + '</em>'];
let dia = 0, olasCosta = null, detId = null;

// Olas por costa (un punto de mar frente a cada costa)
async function cargarCostas() {
  if (olasCosta) return olasCosta;
  const ks = Object.keys(COSTAS); if (!FICHA.mar) return olasCosta = {};
  try {
    const j = await window.TIEMPO.pedir('costas', window.TIEMPO.DIR.costas);
    const arr = Array.isArray(j) ? j : [j];
    olasCosta = {}; ks.forEach((k, i) => { if (arr[i]?.hourly) olasCosta[k] = arr[i].hourly; });
  } catch { olasCosta = {}; }
  return olasCosta;
}

// Condiciones de un día (horas de 10 a 18)
function condiciones(i) {
  const w = A.wx; if (!w) return null;
  const dd = w.daily, f = dd.time[i]; if (!f) return null;
  const horas = (h, k) => h.time.map((x, j) => x.startsWith(f) && +x.slice(11, 13) >= 10 && +x.slice(11, 13) <= 18 ? h[k][j] : null).filter(x => x != null);
  const m = A.mar && A.mar.hourly;
  const olas = m ? horas(m, 'wave_height') : [], agua = m ? horas(m, 'sea_surface_temperature') : [];
  const c = {
    i, fecha: f, code: dd.weather_code[i], lluvia: dd.precipitation_probability_max[i] ?? 0,
    viento: Math.round(media(horas(w.hourly, 'wind_speed_10m')) ?? dd.wind_speed_10m_max[i]), rachas: Math.round(Math.max(...horas(w.hourly, 'wind_gusts_10m'), 0)),
    dir: dd.wind_direction_10m_dominant[i], temp: Math.round(dd.temperature_2m_max[i]),
    ola: olas.length ? Math.max(...olas) : null, agua: agua.length ? Math.round(media(agua)) : null,
  };
  c.llueve = c.lluvia >= 60 || (c.code >= 61 && c.code <= 67) || c.code >= 80;
  c.ventoso = c.viento >= 35 || c.rachas >= 60 || (c.ola ?? 0) >= 1.5;
  c.mejor = ['S', 'E', 'N', 'W'].filter(k => ZONA[k]).sort((a, b) => dif(c.dir, ABRE[b]) - dif(c.dir, ABRE[a]))[0];
  c.calma = c.viento < 12;
  // cada costa: olas propias y si el viento le da de cara o de tierra
  c.costas = Object.keys(ABRE).filter(k => ZONA[k]).map(k => {
    const oc = olasCosta && olasCosta[k];
    const o = oc ? horas(oc, 'wave_height') : [];
    const d = dif(c.dir, ABRE[k]);
    return { k, zona: ZONA[k], ola: o.length ? Math.max(...o) : c.ola, expo: c.calma ? 'calma' : d >= 110 ? 'resg' : d <= 60 ? 'cara' : 'lat' };
  });
  return c;
}
// Condiciones vistas desde una costa: en la costa resguardada el viento en el agua se nota menos
const enCosta = (c, co) => ({ ...c, ola: co.ola, viento: co.expo === 'resg' ? Math.round(c.viento * .6) : co.expo === 'lat' ? Math.round(c.viento * .85) : c.viento });

// ¿Se puede hacer? → [nivel 2 ideal | 1 se puede | 0 hoy no, motivo]
function valoraBase(a, c) {
  const falla = lim => {
    const r = [];
    if (lim.viento && c.viento > lim.viento[1]) r.push(t('Demasiado viento ({v} km/h)', { v: c.viento }));
    if (lim.viento && c.viento < lim.viento[0]) r.push(t('Falta viento ({v} km/h)', { v: c.viento }));
    if (lim.rachas && c.rachas > lim.rachas) r.push(t('Rachas de {v} km/h', { v: c.rachas }));
    if (lim.ola != null && c.ola != null && c.ola > lim.ola) r.push(t('Olas de {o} m', { o: c.ola.toFixed(1) }));
    if (lim.lluvia != null && c.lluvia > lim.lluvia) r.push(t('Lluvia probable ({p}%)', { p: c.lluvia }));
    if (lim.temp && c.temp < lim.temp[0]) r.push(t('Hace fresco ({g}°)', { g: c.temp }));
    if (lim.temp && c.temp > lim.temp[1]) r.push(t('Mucho calor ({g}°)', { g: c.temp }));
    if (lim.agua && c.agua != null && c.agua < lim.agua) r.push(t('Agua a {g}°: con neopreno', { g: c.agua }));
    return r;
  };
  const i = falla(a.ideal); if (!i.length) return [2, ''];
  const v = falla(a.vale); return v.length ? [0, v[0]] : [1, i[0]];
}
// Para las de mar: se valora cada costa y vale la mejor
function valora(a, c) {
  if (!a.mar) return { v: valoraBase(a, c), costas: null };
  const costas = c.costas.map(co => ({ ...co, v: valoraBase(a, enCosta(c, co)) }))
    .sort((x, y) => y.v[0] - x.v[0] || (x.ola ?? 9) - (y.ola ?? 9) || ({ resg: 0, calma: 0, lat: 1, cara: 2 }[x.expo] - { resg: 0, calma: 0, lat: 1, cara: 2 }[y.expo]));
  return { v: costas[0].v, costas };
}

// Mejores horas del día para una actividad (de 9 a 19 h)
function horasBuenas(a, c, costa) {
  const w = A.wx.hourly, oc = costa && olasCosta && olasCosta[costa.k];
  const fact = costa ? (costa.expo === 'resg' ? .6 : costa.expo === 'lat' ? .85 : 1) : 1;
  const ahora = +FICHA.local().slice(11, 13), hoy = c.i === 0;
  const res = [];
  for (let h = 9; h <= 19; h++) {
    if (hoy && h < ahora) continue;
    const key = `${c.fecha}T${hh(h)}`, j = w.time.indexOf(key); if (j < 0) continue;
    const ch = { ...c, viento: Math.round(w.wind_speed_10m[j] * fact), rachas: Math.round(w.wind_gusts_10m[j]), lluvia: w.precipitation_probability[j] ?? 0, temp: Math.round(w.temperature_2m[j]) };
    if (oc) { const k = oc.time.indexOf(key); if (k >= 0) ch.ola = oc.wave_height[k]; }
    res.push({ h, n: valoraBase(a, ch)[0], lluvia: ch.lluvia });
  }
  const tramos = nivel => { const out = []; let ini = null; res.forEach((r, x) => { const ok = r.n >= nivel; if (ok && ini == null) ini = r.h; if ((!ok || x === res.length - 1) && ini != null) { out.push([ini, ok ? r.h + 1 : r.h]); ini = null; } }); return out; };
  const lluviaDesde = res.find(r => r.lluvia >= 50);
  return { ideal: tramos(2), vale: tramos(1), lluviaDesde: lluviaDesde && lluviaDesde.h, vacio: !res.length };
}

function resumen(c) {
  const viento = `${A.viento(c.dir, c.viento)}`, mar = c.ola != null ? ` · ${t('olas')} ${c.ola.toFixed(1)} m` : '', agua = c.agua != null ? ` · ${t('agua')} ${c.agua}°` : '';
  const [ico, tit] = c.llueve ? ['cloud-rain', t('Día de lluvia: planes bajo techo')] : c.ventoso ? (FICHA.id !== 'menorca' && c.viento < 20 ? ['waves', t('Mar con olas: cuidado al bañarte')] : ['wind', t('Día de viento: busca abrigo')]) : FICHA.mar && c.calma && (c.ola ?? 0) < .5 ? ['waves', t('Mar en calma: día de agua')] : [c.code <= 1 ? 'sun' : c.code === 2 ? 'cloud-sun' : 'cloud', t('Buen día para salir')];
  return `<div class="plHoy"><span class="plIco">${ICO(ico)}</span><div><b>${tit}</b><span>${A.WMO(c.code)} · ${c.temp}° · ${viento}${mar}${agua} · ${t('lluvia')} ${c.lluvia}%</span></div></div>`;
}

const EXPO = { resg: 'Resguardada', calma: 'Calma', lat: 'Viento lateral', cara: 'Viento de cara' };
// Frase corta de por qué y dónde
function porque(a, c, r) {
  if (r.costas) { const b = r.costas[0]; return `${t('Costa ' + b.zona)}${b.ola != null ? ` · ${t('olas')} ${b.ola.toFixed(1)} m` : ''} · ${t(EXPO[b.expo])}`; }
  if (a.donde === 'costa') return r.v[1] || `${t('Costa ' + ZONA[c.mejor])} · ${t(c.calma ? 'Calma' : 'Resguardada')}`;
  return r.v[1] || tx(a.donde) || `${t('Viento')} ${c.viento} km/h · ${t('lluvia')} ${c.lluvia}%`;
}

const CON = { sol: 'Con buen tiempo', siempre: 'Cualquier día', noche: 'De noche' }, CON_ICO = { sol: 'sun', siempre: 'calendar', noche: 'moon' };
const NIVELES = { todas: 'Todas', tipico: 'Lo típico', diferente: 'Lo diferente', nadie: 'Lo que no hace nadie', low: 'Low cost' };
let filtroIdeas = 'todas';

/* ---------- trucos del día: consejos que dependen del tiempo (como mucho dos) ---------- */
MENORCA.trucos = [
  { ico: 'sparkles', si: c => c.viento < 15 && c.dir >= 135 && c.dir <= 225 && !c.llueve, q: 'Salines de Fornells',
    es: 'Poco viento del sur: buen día para ver el efecto espejo en las salinas de Fornells, mejor al amanecer o al atardecer.',
    en: 'Light southerly wind: a good day for the mirror effect at the Fornells salt flats, best at sunrise or sunset.' },
  { ico: 'waves', si: c => (c.ola ?? 0) >= 2 || c.rachas >= 70, costa: c => c.costas.find(x => x.expo === 'cara'),
    es: 'Día de temporal: el mar rompe fuerte en la {costa}. Se ve muy bien desde un mirador alto, siempre lejos del borde y de las rocas mojadas.',
    en: 'Stormy day: big waves on the {costa}. Watch from a high viewpoint, well away from the edge and wet rocks.' },
  { ico: 'video', si: c => c.llueve, ir: 'camaras',
    es: 'Si llueve, mira las webcams: muchas veces en una punta de la isla llueve y en la otra está despejado.',
    en: 'If it rains, check the webcams: often it rains at one end of the island and it\'s clear at the other.' },
  { ico: 'trees', si: c => c.temp >= 30, q: 'calas con pinar sombra Menorca',
    es: 'Mucho calor: busca calas con pinar para tener sombra natural, lleva más agua de la que crees y evita caminar entre las 12 y las 17 h.',
    en: 'Very hot: look for coves with pine woods for natural shade, take more water than you think and avoid walking between 12 and 5 pm.' },
  { ico: 'rectangle-goggles', si: c => c.calma && (c.ola ?? 0) < .4 && !c.llueve,
    es: 'Mar en calma: el agua estará muy transparente. Aprovecha la mañana para hacer snorkel, antes de que se levante la brisa.',
    en: 'Calm sea: the water will be very clear. Go snorkelling in the morning, before the breeze picks up.' },
];
function trucos(c) {
  const l = FICHA.trucos.filter(x => { try { return x.si(c); } catch { return false; } }).slice(0, 2);
  if (!l.length) return '';
  return `<div class="plTrucos">${l.map(x => {
    const co = x.costa && x.costa(c), txt = tx(x).replace('{costa}', co ? t('Costa ' + co.zona).toLowerCase() : t('costa expuesta'));
    const acc = x.ir ? `<button class="plTrucoBtn" data-truco-ir="${x.ir}">${t('Ver cámaras')} →</button>` : x.q ? `<a class="plTrucoBtn" href="${gmaps(x.q)}" target="_blank" rel="noopener">${t('Buscar en Google Maps')} ↗</a>` : '';
    return `<div class="plTruco"><span class="plIco">${ICO(x.ico)}</span><div><small>${t('Truco del día')}</small><p>${esc(txt)}</p>${acc}</div></div>`;
  }).join('')}</div>`;
}

const capaIdea = L.layerGroup();
function verIdea(p) {
  A.abrirModal(tx(p.n), `<div class="about plDet"><p>${esc(tx(p.d))}</p><p class="plMot">${ICO('map-pin')} ${esc(tx(p.z))} · ${ICO(CON_ICO[p.con])} ${t(CON[p.con])}${p.web ? ` · <a href="${A.web(p.web)}" target="_blank" rel="noopener">Wikipedia ↗</a>` : ''}${p.nivel ? ` · ${t(NIVELES[p.nivel])}` : ''}</p>
    ${p.precio ? `<p class="plMot">${ICO('piggy-bank')} ${esc(tx(p.precio))} · <small>${t('precio orientativo')}</small></p>` : ''}
    <div class="plBotones">${p.ll ? `<button class="btn" id="ideaMapa">${t('Ver en el mapa')}</button><a class="btn alt" href="https://www.google.com/maps/dir/?api=1&destination=${p.ll.join(',')}" target="_blank" rel="noopener">${t('Cómo llegar')} ↗</a>` : p.q ? `<a class="btn alt" href="${gmaps(p.q + ' ' + FICHA.nombre)}" target="_blank" rel="noopener">${t('Buscar en Google Maps')} ↗</a>` : ''}</div></div>`);
  const b = document.getElementById('ideaMapa');
  if (b) b.onclick = () => {
    $('#mClose').click(); A.ir('mapa'); capaIdea.clearLayers().addTo(A.map);
    L.marker(p.ll, { icon: L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 15], html: `<div class="reco">${ICO(p.ico)}</div>` }) }).bindPopup(`<b>${esc(tx(p.n))}</b>`).addTo(capaIdea).openPopup();
    setTimeout(() => A.map.setView(p.ll, 14), 80);
  };
}

function filaMal(p) {
  const n = tx(p.n);
  return `<a class="row plMal" href="${gmaps(p.q || n + ' ' + FICHA.nombre)}" target="_blank" rel="noopener"><span class="plIco">${ICO(p.tipo === 'techo' ? 'landmark' : 'trees')}</span><div><b>${esc(n)}</b><span>${esc(tx(p.d))}</span></div><div class="r">${esc(tx(p.z))}<br><small>${t('Horario')} ↗</small></div></a>`;
}

/* ---------- detalle de una actividad ---------- */
function detalle(id) {
  detId = id;
  const a = ACTIVIDADES.find(x => x.id === id), c = condiciones(dia), r = valora(a, c), [nivel, motivo] = r.v;
  const mejorCosta = r.costas && r.costas[0];
  const hs = horasBuenas(a, c, mejorCosta);
  const tramoTxt = l => l.map(([x, y]) => `${hh(x)}–${hh(y)}`).join(', ');
  let horas;
  if (hs.vacio) horas = t('Hoy ya ha pasado la mejor hora.');
  else if (hs.ideal.length) horas = `${ICO('check')} ${t('Ideal')}: <b>${tramoTxt(hs.ideal)}</b>`;
  else if (hs.vale.length) horas = `${ICO('circle-alert')} ${t('Se puede')}: <b>${tramoTxt(hs.vale)}</b>`;
  else horas = t('Ninguna hora buena este día.');
  if (hs.lluviaDesde != null) horas += `<br>${ICO('cloud-rain')} ${t('Lluvia probable desde las {h}: mejor antes.', { h: hh(hs.lluviaDesde) })}`;
  const mes = new Date(c.fecha + 'T12:00').getMonth() + 1, fuera = a.meses && (mes < a.meses[0] || mes > a.meses[1]);
  let donde = '';
  if (r.costas) {
    const b = mejorCosta, playas = PLAYAS.filter(p => p.zona === b.zona).sort((x, y) => dif(c.dir, FICHA.rumbo(y)) - dif(c.dir, FICHA.rumbo(x))).slice(0, 4).map(p => p.nombre);
    const aviso = a.tierra && b.expo === 'resg' && c.viento >= 15 ? `<p class="plAviso">${ICO('triangle-alert')} ${t('Viento de tierra: en la costa resguardada el agua está plana, pero el viento te aleja de la orilla. No te separes de la costa.')}</p>` : '';
    donde = `<h3>${ICO('map-pin')} ${t('Dónde')}</h3>
      <p>${nivel ? t('Mejor en la <b>costa {z}</b>.', { z: t(b.zona) }) : t('Hoy no hay ninguna costa buena.')}${playas.length && nivel ? ` ${t('Por ejemplo')}: ${esc(playas.join(', '))}.` : ''}</p>${aviso}
      <div class="plCostas">${r.costas.map(co => `<button class="plCosta" data-zona="${co.zona}"><b>${t('Costa ' + co.zona)}</b><span>${co.ola != null ? co.ola.toFixed(1) + ' m' : '–'} · ${t(EXPO[co.expo])}</span>${NIVEL()[co.v[0]]}</button>`).join('')}</div>`;
  } else if (a.donde === 'costa') donde = `<h3>${ICO('map-pin')} ${t('Dónde')}</h3><p>${c.calma ? t('Toda la isla: hoy no hay viento') : t('Mejor en la <b>costa {z}</b>.', { z: t(ZONA[c.mejor]) })}</p><button class="plCosta" data-zona="${ZONA[c.mejor]}"><b>${t('Costa ' + ZONA[c.mejor])} ↗</b><span>${t('Ver las etapas en el mapa')}</span></button>`;
  else if (a.donde) donde = `<h3>${ICO('map-pin')} ${t('Dónde')}</h3><p>${esc(tx(a.donde))}</p>`;
  const otros = A.wx.daily.time.map((f, i) => { if (i === dia) return ''; const cc = condiciones(i), n = valora(a, cc).v[0]; return `<button class="plOtro" data-pd2="${i}"><b>${A.nomDia(f, i)}</b>${NIVEL()[n]}</button>`; }).join('');
  const alternativa = nivel === 0 ? `<h3>${ICO('umbrella')} ${t('Plan B para hoy')}</h3><div class="list">${MAL_TIEMPO.filter(p => c.llueve ? p.tipo === 'techo' : true).slice(0, 3).map(filaMal).join('')}</div>` : '';
  const html = `<div class="about plDet">
    <div class="plCab"><span class="plIco">${ICO(a.ico)}</span><div><b>${esc(tx(a.n))}</b><span>${esc(tx(a.d))}</span></div>${NIVEL()[nivel]}</div>
    <p class="plMot">${A.nomDia(c.fecha, dia)} · ${esc(motivo || `${A.WMO(c.code)}, ${c.temp}°, ${t('Viento')} ${c.viento} km/h, ${t('lluvia')} ${c.lluvia}%`)}</p>
    ${donde}
    <h3>${ICO('clock')} ${t('Mejor hora')}</h3><p>${horas}</p>
    ${fuera ? `<p class="plAviso">${t('Fuera de temporada: llama antes, muchas empresas cierran.')}</p>` : ''}
    ${alternativa}
    <h3>${ICO('calendar')} ${t('Otros días')}</h3><div class="plOtros">${otros}</div>
    ${a.busca ? `<a class="btn alt" href="${gmaps(a.busca + ' ' + FICHA.nombre)}" target="_blank" rel="noopener">${t(a.boton || 'Buscar empresas')} ↗</a>` : ''}
  </div>`;
  A.abrirModal(tx(a.n), html);
}

/* ---------- pestaña ---------- */
window.pintarPlanes = async function () {
  const box = $('#planes');
  if (!A.wx) { box.innerHTML = `<p class="note">${t('Cargando…')}</p>`; return; }
  if (!olasCosta) { box.innerHTML = `<p class="note">${t('Cargando…')}</p>`; await cargarCostas(); }
  const dias = A.wx.daily.time;
  $('#plDias').innerHTML = dias.map((f, i) => { const c = condiciones(i); return `<button class="day ${i === dia ? 'on' : ''}" data-pd="${i}"><b>${A.nomDia(f, i)}</b><span class="sc">${ICO(c.llueve ? 'cloud-rain' : c.ventoso ? 'wind' : FICHA.mar && c.calma && (c.ola ?? 0) < .5 ? 'waves' : c.code <= 1 ? 'sun' : c.code === 2 ? 'cloud-sun' : 'cloud')}</span><small>${c.temp}°<br>${c.viento} km/h</small></button>`; }).join('');
  const c = condiciones(dia);
  const acts = ACTIVIDADES.map(a => ({ a, r: valora(a, c) }));
  // lo mejor: primero las ideales (las de mar delante: son las que más dependen del día), luego las posibles
  const top = acts.filter(x => x.r.v[0] > 0).sort((x, y) => y.r.v[0] - x.r.v[0] || (!!y.a.mar - !!x.a.mar)).slice(0, 3);
  const malDia = c.llueve || c.ventoso || !top.some(x => x.r.v[0] === 2);
  const mejor = `<div class="sec"><h3>${ICO('star')} ${dia === 0 ? t('Lo mejor para hoy') : t('Lo mejor para ese día')}</h3></div>
    ${c.llueve ? `<div class="list">${MAL_TIEMPO.filter(p => p.tipo === 'techo').slice(0, 3).map(filaMal).join('')}</div>` : ''}
    <div class="plTop">${top.map(({ a, r }) => `<button class="plBig n${r.v[0]}" data-act="${a.id}"><span class="plIco">${ICO(a.ico)}</span><div><b>${esc(tx(a.n))}</b><span>${esc(porque(a, c, r))}</span></div>${NIVEL()[r.v[0]]}</button>`).join('') || (c.llueve ? '' : `<p class="note">${t('Hoy el tiempo no acompaña para actividades al aire libre.')}</p>`)}</div>`;
  const todas = `<div class="sec"><h3>${t('Actividades')}</h3></div><p class="note" style="margin:-4px 0 10px">${t('Toca una para ver dónde y cuándo')}</p>
    <div class="plGrid">${acts.map(({ a, r }) => `<button class="plTile n${r.v[0]}" data-act="${a.id}"><span class="plIco">${ICO(a.ico)}</span><b>${esc(tx(a.n))}</b>${NIVEL()[r.v[0]]}</button>`).join('')}</div>`;
  const techo = MAL_TIEMPO.filter(p => p.tipo === 'techo'), abrigo = MAL_TIEMPO.filter(p => p.tipo === 'abrigo');
  const bloqueMal = !MAL_TIEMPO.length ? '' : `<div class="sec" id="plMal"><h3>${t('Si hace mal tiempo')}</h3><small>${t('Toca para ver horario')}</small></div>
    <h4 class="plSub">${ICO('landmark')} ${t('Bajo techo')}</h4><div class="list">${techo.map(filaMal).join('')}</div>
    ${abrigo.length ? `<h4 class="plSub">${ICO('trees')} ${t('Excursiones al abrigo del viento')}</h4><div class="list">${abrigo.map(filaMal).join('')}</div>` : ''}`;
  // Ideas: las que encajan con el tiempo del día primero; las de temporada solo en su temporada
  const mes = new Date(c.fecha + 'T12:00').getMonth() + 1, peso = { siempre: 1, noche: 2, sol: malDia ? 3 : 0 };
  const ideas = IDEAS.map((p, i) => ({ p, i })).filter(({ p }) => !p.meses || (mes >= p.meses[0] && mes <= p.meses[1]))
    .filter(({ p }) => filtroIdeas === 'todas' || (filtroIdeas === 'low' ? !!p.precio : p.nivel === filtroIdeas)).sort((x, y) => peso[x.p.con] - peso[y.p.con]);
  const filaIdea = ({ p, i }, n) => `<button class="row plIdea" data-idea="${i}"${n >= 4 ? ' hidden' : ''}><span class="plIco">${ICO(p.ico)}</span><div><b>${esc(tx(p.n))}</b><span>${esc(tx(p.z))} · ${p.precio ? esc(tx(p.precio)) : t(CON[p.con])}</span></div></button>`;
  const filtros = ['todas', 'tipico', 'diferente', 'nadie', 'low'].map(k => `<button class="plFiltro${k === filtroIdeas ? ' on' : ''}" data-fi="${k}">${k === 'low' ? ICO('piggy-bank') + ' ' : ''}${t(NIVELES[k])}</button>`).join('');
  const bloqueIdeas = !IDEAS.length ? '' : `<div class="sec" id="plIdeasSec"><h3>${ICO('lightbulb')} ${FICHA.id === 'menorca' ? t('Ideas para Menorca') : t('Ideas para {z}', { z: esc(FICHA.nombre) })}</h3></div>${FICHA.id === 'menorca' ? `<div class="plFiltros">${filtros}</div>` : ''}
    <div class="list" id="plIdeas">${ideas.map(filaIdea).join('') || `<p class="note">${t('Ninguna idea de este tipo en esta época.')}</p>`}</div>${ideas.length > 4 ? `<button class="btn alt" id="plMasIdeas">${t('Ver más ideas')} (${ideas.length - 4})</button>` : ''}`;
  box.innerHTML = resumen(c) + mejor + trucos(c) + '<div id="plAgenda"></div>' + '<div id="plGuia"></div>' + (malDia ? bloqueMal + todas : todas + bloqueMal) + bloqueIdeas +
    `<p class="note">${!FICHA.mar ? t('Las notas usan la media de viento de 10 a 18 h, la temperatura y la probabilidad de lluvia en el centro de la zona. En la montaña el tiempo cambia más.') : t('Las notas usan la media de viento de 10 a 18 h, las olas máximas de cada costa y la probabilidad de lluvia. Los horarios cambian según la temporada: compruébalos antes de ir.')}</p>`;
  window.pintarAgenda && pintarAgenda();
  window.pintarGuia && pintarGuia();
};

$('#plDias').addEventListener('click', e => { const b = e.target.closest('[data-pd]'); if (b) { dia = +b.dataset.pd; pintarPlanes(); } });
document.addEventListener('click', e => {
  const act = e.target.closest('[data-act]'); if (act) { detalle(act.dataset.act); return; }
  const idea = e.target.closest('[data-idea]'); if (idea) { verIdea(IDEAS[+idea.dataset.idea]); return; }
  const fi = e.target.closest('[data-fi]'); if (fi) { filtroIdeas = fi.dataset.fi; pintarPlanes().then(() => document.getElementById('plIdeasSec')?.scrollIntoView({ block: 'start' })); return; }
  const tr = e.target.closest('[data-truco-ir]'); if (tr) { A.ir(tr.dataset.trucoIr); return; }
  if (e.target.closest('#plMasIdeas')) { document.querySelectorAll('#plIdeas [hidden]').forEach(x => x.hidden = false); e.target.closest('#plMasIdeas').remove(); return; }
  const z = e.target.closest('.plCosta[data-zona]'); if (z) { $('#mClose').click(); A.elegirZona(z.dataset.zona); return; }
  const d2 = e.target.closest('[data-pd2]'); if (d2) { const id = document.querySelector('.plDet') && detId; dia = +d2.dataset.pd2; pintarPlanes(); if (id) detalle(id); }
});

/* ---------- capa del mapa: recomendado ahora ---------- */
const capaReco = L.layerGroup();
const icoReco = e => L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 15], html: `<div class="reco">${ICO(e)}</div>` });
async function pintarReco() {
  if (!A.wx || !window.CAPAS) return;
  await cargarCostas();
  capaReco.clearLayers();
  const c = condiciones(0); if (!c) return;
  const w = A.wx.hourly, h0 = +FICHA.local().slice(11, 13);
  const proxLluvia = Math.max(0, ...w.time.map((x, j) => x.startsWith(c.fecha) && +x.slice(11, 13) >= h0 && +x.slice(11, 13) <= h0 + 3 ? w.precipitation_probability[j] ?? 0 : 0));
  let nota;
  if (proxLluvia >= 60 || c.llueve && h0 < 18) {
    MAL_TIEMPO.filter(p => p.ll && p.tipo === 'techo').forEach(p => L.marker(p.ll, { icon: icoReco('landmark'), title: tx(p.n) }).bindPopup(`<div class="ficha"><small>${t('Recomendado ahora')} · ${t('Bajo techo')}</small><b>${esc(tx(p.n))}</b><span>${esc(tx(p.d))}</span><a href="${gmaps(p.q || tx(p.n) + ' ' + FICHA.nombre)}" target="_blank" rel="noopener">${t('Horario')} ↗</a></div>`, { maxWidth: 240 }).addTo(capaReco));
    nota = t('Va a llover: planes bajo techo');
  } else {
    const buenas = c.costas.filter(co => co.expo === 'resg' || co.expo === 'calma').map(co => co.zona);
    const otra = FICHA !== MENORCA, conOlas = otra && (c.ola ?? 0) >= 1;
    let playas = conOlas ? [] : PLAYAS.filter(p => c.calma ? true : dif(c.dir, FICHA.rumbo(p)) >= 110).filter(p => !buenas.length || buenas.includes(p.zona) || c.calma);
    if (otra) playas = playas.slice(0, 6);
    // Sin playas que recomendar: los tres sitios más conocidos
    const sitios = otra && !playas.length ? IDEAS.filter(p => p.ll).slice(0, 3) : [];
    sitios.forEach(p => L.marker(p.ll, { icon: icoReco('star'), title: p.n }).bindPopup(`<div class="ficha"><small>${t('Recomendado ahora')}</small><b>${esc(p.n)}</b><span>${esc(p.z)}</span></div>`, { maxWidth: 240 }).addTo(capaReco));
    playas.forEach(p => L.marker([p.lat, p.lon], { icon: icoReco('star'), title: p.nombre }).bindPopup(`<div class="ficha"><small>${t('Recomendado ahora')}</small><b>${esc(p.nombre)}</b><span>${c.calma ? t(FICHA.textos.calma) : t('Resguardada') + ' · ' + A.viento(c.dir, c.viento)}</span></div>`, { maxWidth: 240 }).addTo(capaReco));
    const sol = A.ranking && A.ranking('atardecer', 0)[0];
    if (sol && sol.n >= 50 && sol.ev > new Date()) L.marker([sol.m.lat, sol.m.lon], { icon: icoReco('sunset'), title: sol.m.nombre, zIndexOffset: 500 }).bindPopup(`<div class="ficha"><small>${t('Recomendado ahora')}</small><b>${esc(sol.m.nombre)}</b><span>${t('Atardecer')} ${A.hm(sol.ev)} · ${sol.n}/100</span></div>`, { maxWidth: 240 }).addTo(capaReco);
    const ws = FICHA === MENORCA && ACTIVIDADES.find(a => a.id === 'vela');
    if (ws && valora(ws, c).v[0] === 2) L.marker([40.0497535, 4.1280405], { icon: icoReco('wind'), title: 'Fornells' }).bindPopup(`<div class="ficha"><small>${t('Recomendado ahora')}</small><b>${esc(tx(ws.n))}</b><span>${esc(tx(ws.donde))} · ${c.viento} km/h</span></div>`, { maxWidth: 240 }).addTo(capaReco);
    nota = sitios.length ? t('Lo más conocido de la zona') : !FICHA.mar ? t('Dónde ver el atardecer de hoy') : c.calma ? t(FICHA.textos.calma) : t('Playas resguardadas del') + ' ' + A.VIENTOS[A.sector(c.dir)];
  }
  if (!pintarReco.hecho) { pintarReco.hecho = true; CAPAS.add({ id: 'reco', nombre: t('Recomendado ahora'), ico: 'star', col: '#ffc93c', capa: capaReco, arriba: true, nota }); }
  else CAPAS.nota('reco', nota);
}
document.addEventListener('tiempo-listo', () => { olasCosta = null; pintarReco(); if ($('#v-planes').classList.contains('on')) pintarPlanes(); });
if (A.wx) pintarReco();
}
