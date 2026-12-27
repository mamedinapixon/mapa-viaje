/*
  DATOS DEL VIAJE: este es el único archivo que hay que tocar si cambia el plan.

  LUGARES: cada ciudad con su país, coordenadas [longitud, latitud] y zona horaria.

  DIAS: un renglón por día, en orden.
    lugar      dónde están ese día (ahí se dibuja el marcador)
    llegada    tramos que hacen ese día hasta llegar a "lugar", en orden: [destino, medio]
    salida     tramo que empieza ese día después de estar en "lugar" (ej. viaje nocturno)
    confirmar  true si la fecha o la ciudad todavía no está definida

  Vuelos: cualquier tramo acepta un tercer dato con el vuelo (todo en hora local de cada ciudad):
    ["luanda", "avion", { vuelo: "DT748", aerolinea: "TAAG", de: "GRU", a: "NBJ",
                          sale: "2026-12-25T18:05", llega: "2026-12-26T06:40" }]
    No poner códigos de reserva: este archivo es público.

  Medios: "avion", "bus", "tren", "tierra" (por tierra, sin definir)
*/
window.VIAJE = {
  origen: "tucuman",

  PAISES: {
    ar: { nombre: "Argentina", bandera: "🇦🇷" },
    br: { nombre: "Brasil", bandera: "🇧🇷" },
    ao: { nombre: "Angola", bandera: "🇦🇴" },
    pt: { nombre: "Portugal", bandera: "🇵🇹" },
    es: { nombre: "España", bandera: "🇪🇸" },
    it: { nombre: "Italia", bandera: "🇮🇹" },
    eg: { nombre: "Egipto", bandera: "🇪🇬" },
    tr: { nombre: "Turquía", bandera: "🇹🇷" },
    gr: { nombre: "Grecia", bandera: "🇬🇷" },
    sk: { nombre: "Eslovaquia", bandera: "🇸🇰" },
    at: { nombre: "Austria", bandera: "🇦🇹" },
    de: { nombre: "Alemania", bandera: "🇩🇪" },
  },

  LUGARES: {
    tucuman:    { nombre: "Tucumán",       pais: "ar", pos: [-65.2226, -26.8241], tz: "America/Argentina/Tucuman" },
    salta:      { nombre: "Salta",         pais: "ar", pos: [-65.4117, -24.7859], tz: "America/Argentina/Salta" },
    iguazu:     { nombre: "Puerto Iguazú", pais: "ar", pos: [-54.5735, -25.5991], tz: "America/Argentina/Buenos_Aires" },
    foz:        { nombre: "Foz do Iguaçu", pais: "br", pos: [-54.5881, -25.5163], tz: "America/Sao_Paulo" },
    saopaulo:   { nombre: "São Paulo",     pais: "br", pos: [-46.6333, -23.5505], tz: "America/Sao_Paulo" },
    luanda:     { nombre: "Luanda",        pais: "ao", pos: [13.2344, -8.8383],   tz: "Africa/Luanda" },
    lisboa:     { nombre: "Lisboa",        pais: "pt", pos: [-9.1393, 38.7223],   tz: "Europe/Lisbon" },
    madrid:     { nombre: "Madrid",        pais: "es", pos: [-3.7038, 40.4168],   tz: "Europe/Madrid" },
    barcelona:  { nombre: "Barcelona",     pais: "es", pos: [2.1734, 41.3851],    tz: "Europe/Madrid" },
    milan:      { nombre: "Milán",         pais: "it", pos: [9.19, 45.4642],      tz: "Europe/Rome" },
    palermo:    { nombre: "Palermo",       pais: "it", pos: [13.3615, 38.1157],   tz: "Europe/Rome" },
    licata:     { nombre: "Licata",        pais: "it", pos: [13.9369, 37.1083],   tz: "Europe/Rome" },
    pisa:       { nombre: "Pisa",          pais: "it", pos: [10.4017, 43.7228],   tz: "Europe/Rome" },
    florencia:  { nombre: "Florencia",     pais: "it", pos: [11.2558, 43.7696],   tz: "Europe/Rome" },
    venecia:    { nombre: "Venecia",       pais: "it", pos: [12.3155, 45.4408],   tz: "Europe/Rome" },
    roma:       { nombre: "Roma",          pais: "it", pos: [12.4964, 41.9028],   tz: "Europe/Rome" },
    guiza:      { nombre: "El Cairo y Guiza", pais: "eg", pos: [31.1342, 29.9792], tz: "Africa/Cairo" },
    estambul:   { nombre: "Estambul",      pais: "tr", pos: [28.9784, 41.0082],   tz: "Europe/Istanbul" },
    capadocia:  { nombre: "Capadocia",     pais: "tr", pos: [35.4787, 38.7312],   tz: "Europe/Istanbul" },
    atenas:     { nombre: "Atenas",        pais: "gr", pos: [23.7275, 37.9838],   tz: "Europe/Athens" },
    bratislava: { nombre: "Bratislava",    pais: "sk", pos: [17.1077, 48.1486],   tz: "Europe/Bratislava" },
    viena:      { nombre: "Viena",         pais: "at", pos: [16.3738, 48.2082],   tz: "Europe/Vienna" },
    berlin:     { nombre: "Berlín",        pais: "de", pos: [13.405, 52.52],      tz: "Europe/Berlin" },
  },

  // Lo que cuenta el personaje sobre cada lugar
  DATOS: {
    salta: {
      info: "Le dicen \"La Linda\" y su centro conserva edificios de la época colonial.",
      curiosidad: "De acá sale el Tren a las Nubes, que llega a un viaducto a unos 4.200 metros de altura.",
    },
    iguazu: {
      info: "Es la puerta de entrada a las Cataratas del Iguazú, del lado argentino.",
      curiosidad: "Las cataratas tienen unos 275 saltos. El más grande es la Garganta del Diablo, de unos 80 metros.",
    },
    saopaulo: {
      info: "Es una de las ciudades más industrializadas de Sudamérica, con una importante actividad metalúrgica.",
      curiosidad: "Tiene una de las comunidades japonesas más grandes fuera de Japón.",
    },
    luanda: {
      info: "Es la capital de Angola, un gran productor de petróleo. Se habla portugués.",
      curiosidad: "La moneda se llama kwanza, como el río más importante del país.",
    },
    lisboa: {
      info: "Es la capital de Portugal, una ciudad de colinas y tranvías junto al río Tajo.",
      curiosidad: "Tiene la librería en actividad más antigua del mundo: Bertrand, abierta en 1732.",
    },
    madrid: {
      info: "Es la capital de España. En el Museo Reina Sofía está el Guernica de Picasso.",
      curiosidad: "Acá está Botín, el restaurante más antiguo del mundo según el Guinness: abrió en 1725.",
    },
    palermo: {
      info: "Es la capital de Sicilia, con una mezcla de arquitectura árabe y normanda.",
      curiosidad: "Su Teatro Massimo es el teatro de ópera más grande de Italia.",
    },
    florencia: {
      info: "Es la cuna del Renacimiento. Acá está el David de Miguel Ángel.",
      curiosidad: "La cúpula de su catedral tiene más de 4 millones de ladrillos.",
    },
    venecia: {
      info: "Está construida sobre más de cien islas pequeñas, unidas por canales y puentes.",
      curiosidad: "No circulan autos: hasta las ambulancias son lanchas.",
    },
    roma: {
      info: "Es la capital de Italia, con más de 2.700 años de historia. Adentro tiene otro país: el Vaticano.",
      curiosidad: "Las monedas que la gente tira en la Fontana di Trevi se juntan y se donan.",
    },
    guiza: {
      info: "Acá están las pirámides y la Esfinge, al lado de El Cairo, la capital de Egipto.",
      curiosidad: "La Gran Pirámide tiene unos 4.500 años y fue la construcción más alta del mundo durante más de 3.800.",
    },
    capadocia: {
      info: "Es famosa por sus chimeneas de hadas, unas rocas con formas increíbles, y por los globos al amanecer.",
      curiosidad: "Tiene ciudades subterráneas. En la de Derinkuyu podían refugiarse unas 20.000 personas.",
    },
    estambul: {
      info: "Es la ciudad más grande de Turquía. Antes se llamó Bizancio y Constantinopla.",
      curiosidad: "Está en dos continentes: una parte en Europa y otra en Asia, separadas por el Bósforo.",
    },
    atenas: {
      info: "Es la capital de Grecia y la cuna de la democracia. La domina la Acrópolis, con el Partenón.",
      curiosidad: "Acá se hicieron los primeros Juegos Olímpicos modernos, en 1896.",
    },
    bratislava: {
      info: "Es la capital de Eslovaquia, a orillas del Danubio.",
      curiosidad: "Limita con dos países, Austria y Hungría. Viena queda a unos 60 kilómetros.",
    },
    viena: {
      info: "Es la capital de Austria y de la música clásica: acá vivieron Mozart y Beethoven.",
      curiosidad: "Tiene el zoológico más antiguo del mundo todavía abierto, de 1752.",
    },
    berlin: {
      info: "Es la capital de Alemania. Un muro la dividió desde 1961 hasta 1989.",
      curiosidad: "Dicen que tiene más puentes que Venecia.",
    },
    barcelona: {
      info: "Es la capital de Cataluña, junto al Mediterráneo, y la ciudad de Gaudí.",
      curiosidad: "La Sagrada Familia se empezó a construir en 1882.",
    },
  },

  DIAS: [
    { fecha: "2026-12-21", lugar: "salta", llegada: [["salta", "tierra"]], texto: "Arranca el viaje: de Tucumán a Salta." },
    { fecha: "2026-12-22", lugar: "iguazu", llegada: [["iguazu", "avion"]], texto: "De Salta a Puerto Iguazú." },
    { fecha: "2026-12-23", lugar: "saopaulo", llegada: [["foz", "tierra"], ["saopaulo", "avion"]], texto: "Cruce a Foz do Iguaçu y viaje a São Paulo." },
    { fecha: "2026-12-24", lugar: "saopaulo", texto: "Nochebuena en São Paulo." },
    { fecha: "2026-12-25", lugar: "saopaulo", salida: ["luanda", "avion", { vuelo: "DT748", aerolinea: "TAAG", de: "GRU", a: "NBJ", sale: "2026-12-25T18:05", llega: "2026-12-26T06:40" }], texto: "Navidad y salida hacia África." },
    { fecha: "2026-12-26", lugar: "luanda", salida: ["lisboa", "avion"], texto: "Llegada a Luanda, recorrido por la ciudad y salida hacia Portugal." },
    { fecha: "2026-12-27", lugar: "lisboa", salida: ["madrid", "bus"], texto: "Recorrido por Lisboa y viaje nocturno en colectivo hacia Madrid." },
    { fecha: "2026-12-28", lugar: "madrid", texto: "Llegada a Madrid y visita al Museo Reina Sofía." },
    { fecha: "2026-12-29", lugar: "madrid", texto: "Día en Madrid." },
    { fecha: "2026-12-30", lugar: "palermo", llegada: [["milan", "avion"], ["palermo", "avion"]], texto: "Vuelo a Milán y conexión hacia Palermo, Sicilia." },
    { fecha: "2026-12-31", lugar: "palermo", texto: "Festejo de Año Nuevo en Sicilia." },
    { fecha: "2027-01-01", lugar: "palermo", llegada: [["licata", "tierra"], ["palermo", "tierra"]], texto: "Sicilia: Palermo y Licata, visita familiar." },
    { fecha: "2027-01-02", lugar: "florencia", llegada: [["pisa", "avion"], ["florencia", "tierra"]], texto: "De Palermo a Pisa y de ahí a Florencia." },
    { fecha: "2027-01-03", lugar: "florencia", texto: "Día en Florencia." },
    { fecha: "2027-01-04", lugar: "venecia", llegada: [["venecia", "tierra"]], texto: "De Florencia a Venecia." },
    { fecha: "2027-01-05", lugar: "venecia", salida: ["roma", "tren"], texto: "Venecia y viaje nocturno en tren hacia Roma." },
    { fecha: "2027-01-06", lugar: "roma", texto: "Llegada a Roma." },
    { fecha: "2027-01-07", lugar: "roma", texto: "Día en Roma." },
    { fecha: "2027-01-08", lugar: "roma", texto: "Día en Roma." },
    { fecha: "2027-01-09", lugar: "guiza", llegada: [["guiza", "avion"]], texto: "Salida de Roma y llegada a Guiza." },
    { fecha: "2027-01-10", lugar: "guiza", texto: "Pirámides y monumentos históricos." },
    { fecha: "2027-01-11", lugar: "guiza", texto: "Pirámides y monumentos históricos." },
    { fecha: "2027-01-12", lugar: "guiza", texto: "Pirámides y monumentos históricos." },
    { fecha: "2027-01-13", lugar: "capadocia", llegada: [["estambul", "avion"], ["capadocia", "avion"]], texto: "Llegada a Estambul y conexión hacia Kayseri, Capadocia." },
    { fecha: "2027-01-14", lugar: "capadocia", texto: "Capadocia.", confirmar: true },
    { fecha: "2027-01-15", lugar: "capadocia", texto: "Capadocia.", confirmar: true },
    { fecha: "2027-01-16", lugar: "estambul", llegada: [["estambul", "avion"]], texto: "De Capadocia a Estambul.", confirmar: true },
    { fecha: "2027-01-17", lugar: "estambul", texto: "Estambul.", confirmar: true },
    { fecha: "2027-01-18", lugar: "atenas", llegada: [["atenas", "avion"]], salida: ["bratislava", "avion"], texto: "De Estambul a Atenas y viaje hacia Bratislava.", confirmar: true },
    { fecha: "2027-01-19", lugar: "bratislava", texto: "Bratislava.", confirmar: true },
    { fecha: "2027-01-20", lugar: "bratislava", llegada: [["viena", "tierra"], ["bratislava", "tierra"]], texto: "Bratislava y Viena.", confirmar: true },
    { fecha: "2027-01-21", lugar: "berlin", llegada: [["berlin", "avion"]], texto: "De Bratislava a Berlín." },
    { fecha: "2027-01-22", lugar: "viena", llegada: [["viena", "avion"]], texto: "De Berlín a Viena.", confirmar: true },
    { fecha: "2027-01-23", lugar: "viena", texto: "Viena.", confirmar: true },
    { fecha: "2027-01-24", lugar: "bratislava", llegada: [["bratislava", "tierra"]], texto: "De Viena a Bratislava.", confirmar: true },
    { fecha: "2027-01-25", lugar: "barcelona", llegada: [["barcelona", "avion"]], texto: "De Bratislava a Barcelona." },
    { fecha: "2027-01-26", lugar: "barcelona", texto: "Barcelona.", confirmar: true },
    { fecha: "2027-01-27", lugar: "barcelona", texto: "Barcelona.", confirmar: true },
    { fecha: "2027-01-28", lugar: "madrid", llegada: [["madrid", "tierra"]], texto: "De Barcelona a Madrid.", confirmar: true },
    { fecha: "2027-01-29", lugar: "madrid", texto: "Madrid.", confirmar: true },
    { fecha: "2027-01-30", lugar: "lisboa", llegada: [["lisboa", "avion"]], salida: ["luanda", "avion"], texto: "Lisboa: empieza el viaje de regreso." },
    { fecha: "2027-01-31", lugar: "saopaulo", llegada: [["saopaulo", "avion"]], texto: "Escala en Luanda, llegada a São Paulo y posterior regreso a Argentina." },
  ],
};
