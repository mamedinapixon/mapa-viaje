(() => {
  const MAPLIBRE = "https://unpkg.com/maplibre-gl@6.23.1/dist/maplibre-gl.mjs";
  const ESTILO = "https://tiles.openfreemap.org/styles/positron"; // datos de OpenStreetMap, sin clave

  const { DIAS, LUGARES, PAISES, DATOS, origen } = window.VIAJE;
  const $ = (id) => document.getElementById(id);
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const chico = matchMedia("(max-width: 760px)");
  const ULTIMO = DIAS.length - 1;

  /* ---------- Fechas ---------- */
  // "?fecha=2027-01-15" en la dirección permite ver la página como si fuera ese día.
  // "?ahora=2026-12-26T00:30Z" fija también la hora, para probar los vuelos.
  const parametros = new URLSearchParams(location.search);
  const horaPrueba = parametros.get("ahora");
  const fechaPrueba = horaPrueba ? null : parametros.get("fecha");
  const ahora = () => (horaPrueba ? new Date(horaPrueba) : fechaPrueba ? utc(fechaPrueba) : new Date()).getTime();
  const fechaEn = (tz) => fechaPrueba || new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(ahora());
  const utc = (f) => new Date(f + "T12:00:00Z");
  const largo = (f) => utc(f).toLocaleDateString("es-AR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
  const corto = (f) => f.slice(8) + "/" + f.slice(5, 7);

  // Usa la hora local del lugar donde están. -1: todavía no salieron. DIAS.length: ya terminó.
  function calcularHoy() {
    const t = enVuelo();
    if (t) return t.dia;
    if (fechaEn(LUGARES[DIAS[ULTIMO].lugar].tz) > DIAS[ULTIMO].fecha) return DIAS.length;
    for (let i = ULTIMO; i >= 0; i--) if (fechaEn(LUGARES[DIAS[i].lugar].tz) >= DIAS[i].fecha) return i;
    return -1;
  }
  // Pasa "2026-12-25T18:05" en la hora local de una zona a un instante real.
  function instante(local, tz) {
    const base = Date.parse(local + "Z");
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(base).map((x) => [x.type, x.value]));
    return 2 * base - Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}Z`);
  }
  // Tramo que están volando ahora según el horario (no es la posición real del avión).
  const enVuelo = () => TRAMOS.find((t) => t.vuelo && ahora() >= t.sale && ahora() < t.llega);
  const enRango = (i) => Math.max(0, Math.min(ULTIMO, i));

  /* ---------- Tramos ---------- */
  const rad = Math.PI / 180;
  const vec = ([lon, lat]) => [Math.cos(lat * rad) * Math.cos(lon * rad), Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad)];

  // Círculo máximo con una curva leve hacia un lado, para que ida y vuelta no se pisen.
  function arco(a, b) {
    const A = vec(a), B = vec(b);
    const w = Math.acos(Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]));
    const n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]];
    const ln = Math.hypot(...n) || 1;
    const N = 80, puntos = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, c = Math.sin(t * Math.PI) * w * 0.1;
      const p = [0, 1, 2].map((k) => (Math.sin((1 - t) * w) * A[k] + Math.sin(t * w) * B[k]) / Math.sin(w) + (n[k] / ln) * c);
      puntos.push([Math.atan2(p[1], p[0]) / rad, Math.atan2(p[2], Math.hypot(p[0], p[1])) / rad]);
    }
    return { puntos, km: w * 6371 };
  }

  const TRAMOS = [];
  let desde = origen;
  DIAS.forEach((d, dia) => {
    const agregar = ([hasta, medio, vuelo], tipo) => {
      const horas = vuelo && { vuelo, sale: instante(vuelo.sale, LUGARES[desde].tz), llega: instante(vuelo.llega, LUGARES[hasta].tz) };
      TRAMOS.push({ i: TRAMOS.length, dia, tipo, desde, hasta, medio, ...horas, ...arco(LUGARES[desde].pos, LUGARES[hasta].pos) });
      desde = hasta;
    };
    (d.llegada || []).forEach((t) => agregar(t, "llegada"));
    if (d.salida) agregar(d.salida, "salida");
  });
  const KM = TRAMOS.reduce((s, t) => s + t.km, 0);
  const llegadasDe = (dia) => TRAMOS.filter((t) => t.dia === dia && t.tipo === "llegada");
  const salidaDe = (dia) => TRAMOS.find((t) => t.dia === dia && t.tipo === "salida");
  const hechosEn = (dia) => TRAMOS.filter((t) => t.dia < dia || (t.dia === dia && t.tipo === "llegada")).length;

  /* ---------- Panel ---------- */
  let hoy = calcularHoy();
  let dia = enRango(hoy);
  const MEDIO = { avion: "en avión", bus: "en colectivo", tren: "en tren", tierra: "por tierra" };
  const nombre = (id) => LUGARES[id].nombre;
  const bandera = (id) => PAISES[LUGARES[id].pais].bandera;

  function armarLista() {
    let pais = null;
    DIAS.forEach((d, i) => {
      const p = LUGARES[d.lugar].pais;
      if (p !== pais) {
        const li = document.createElement("li");
        li.className = "pais";
        li.textContent = `${PAISES[p].bandera} ${PAISES[p].nombre}`;
        $("lista").append(li);
        pais = p;
      }
      const li = document.createElement("li"), b = document.createElement("button");
      b.type = "button";
      b.className = "dia";
      b.dataset.dia = i;
      const fecha = document.createElement("time"), lugar = document.createElement("span"), det = document.createElement("small");
      fecha.dateTime = d.fecha;
      fecha.textContent = corto(d.fecha);
      lugar.textContent = nombre(d.lugar);
      det.textContent = d.texto + (d.confirmar ? " Por confirmar." : "");
      b.append(fecha, lugar, det);
      b.onclick = () => { frenar(); cerrarLista(); mostrar(i); enfocar(i); };
      li.append(b);
      $("lista").append(li);
    });
  }

  // Vuelos que salen o llegan el día elegido. Los que ya terminaron no se muestran.
  function pintarVuelos() {
    const caja = $("vuelos");
    caja.textContent = "";
    const crear = (tag, texto = "", clase = "") => Object.assign(document.createElement(tag), { textContent: texto, className: clase });
    for (const t of TRAMOS) {
      const v = t.vuelo, f = DIAS[dia].fecha;
      if (!v || ahora() >= t.llega || (t.dia !== dia && v.llega.slice(0, 10) !== f)) continue;
      const punta = (lugar, codigo, cuando) => {
        const s = crear("span");
        s.append(crear("b", cuando.slice(11)), `${nombre(lugar)} (${codigo})`, crear("br"), crear("small", corto(cuando.slice(0, 10))));
        return s;
      };
      const div = crear("div", "", "vuelo"), tramo = crear("div", "", "tramo"), a = crear("a", "Ver estado del vuelo");
      tramo.append(punta(t.desde, v.de, v.sale), crear("span", "→"), punta(t.hasta, v.a, v.llega));
      a.href = `https://www.airnavradar.com/data/flights/${encodeURIComponent(v.vuelo)}`;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      div.append(crear("strong", `Vuelo ${v.vuelo}, ${v.aerolinea}`), tramo, crear("small", "Horario programado, en hora local de cada ciudad."), crear("br"), a);
      caja.append(div);
    }
  }

  /* ---------- Hora ---------- */
  const TZ_AR = "America/Argentina/Buenos_Aires";
  const horaEn = (tz) => new Intl.DateTimeFormat("es-AR", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(ahora());
  function diferencia(tz) {
    const local = new Date(ahora()).toISOString().slice(0, 16); // la misma hora de reloj en las dos zonas
    const h = (instante(local, TZ_AR) - instante(local, tz)) / 36e5;
    if (!h) return "La misma hora que en Argentina";
    const n = Math.abs(h);
    return `${n.toLocaleString("es-AR")} ${n === 1 ? "hora" : "horas"} ${h > 0 ? "más" : "menos"} que en Argentina`;
  }
  // Destino si están volando; si no, el lugar del día elegido
  const lugarElegido = () => (dia === hoy && enVuelo()?.hasta) || DIAS[dia].lugar;
  function pintarHora() {
    const id = lugarElegido(), { tz } = LUGARES[id], det = document.createElement("small");
    det.textContent = diferencia(tz);
    $("hora").textContent = LUGARES[id].pais === "ar" ? `🇦🇷 ${horaEn(TZ_AR)}` : `${bandera(id)} ${horaEn(tz)} · 🇦🇷 ${horaEn(TZ_AR)}`;
    $("hora").append(det);
  }

  /* ---------- Personaje ---------- */
  let hablando = false, charla = 0; // cambia para cortar lo que está diciendo
  const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

  function dichos() {
    const id = lugarElegido(), l = LUGARES[id], p = PAISES[l.pais], d = DATOS[id];
    const crear = (tag, texto = "") => Object.assign(document.createElement(tag), { textContent: texto });
    const donde = `${l.nombre}, ${p.nombre}\u00a0${p.bandera}\u2060`;
    const saludo = dia === hoy ? (enVuelo() ? `¡Están volando a ${donde}!` : `¡Están en ${donde}!`)
      : dia < hoy ? `El ${corto(DIAS[dia].fecha)} estuvieron en ${donde}` : `El ${corto(DIAS[dia].fecha)} van a estar en ${donde}`;
    const relojes = crear("div");
    relojes.className = "relojes";
    for (const [flag, nom, tz] of [["🇦🇷", "Argentina", TZ_AR], [p.bandera, l.nombre, l.tz]]) {
      const s = crear("span", `${flag} ${nom}`);
      s.append(crear("b", horaEn(tz)));
      relojes.append(s);
    }
    const lineas = [crear("p", saludo), relojes, crear("p", `${diferencia(l.tz)}.`)];
    if (d) {
      const c = crear("p");
      c.append(crear("strong", "¿Sabías que…? "), d.curiosidad);
      lineas.push(crear("p", d.info), c);
    }
    return lineas;
  }

  async function hablar() {
    const mia = ++charla, caja = $("dichos"), cara = $("personaje");
    const lineas = dichos();
    caja.textContent = "";
    cara.dataset.boca = 0;
    if (quieto) return caja.append(...lineas);
    hablando = true;
    await pausa(650);
    for (const linea of lineas) {
      if (mia !== charla) return;
      caja.append(linea);
      caja.scrollTop = caja.scrollHeight;
      const fin = performance.now() + Math.max(900, linea.textContent.length * 38);
      while (performance.now() < fin) {
        const antes = +cara.dataset.boca;
        cara.dataset.boca = (antes + 1 + Math.floor(Math.random() * 2)) % 3; // siempre cambia de posición
        await pausa(85 + Math.random() * 60);
        if (mia !== charla) return;
      }
      cara.dataset.boca = 0;
      await pausa(300);
      if (mia !== charla) return;
    }
    hablando = false;
  }
  // Muestra de una vez lo que falta decir.
  function completar() {
    if (!hablando) return;
    hablando = false;
    charla++;
    $("personaje").dataset.boca = 0;
    $("dichos").replaceChildren(...dichos());
  }

  function pintarPanel(kmHechos) {
    pintarHora();
    pintarVuelos();
    const d = DIAS[dia], cuando = $("cuando");
    cuando.textContent = "";
    if (dia === hoy) {
      const b = document.createElement("b");
      b.textContent = "Hoy";
      cuando.append(b);
    }
    cuando.append(`${largo(d.fecha)}, día ${dia + 1} de ${DIAS.length}`);
    const volando = dia === hoy && enVuelo();
    $("lugar").textContent = volando ? `Volando a ${nombre(volando.hasta)} ${bandera(volando.hasta)}` : `${nombre(d.lugar)} ${bandera(d.lugar)}`;
    $("texto").textContent = d.texto + (d.confirmar ? " (por confirmar)" : "");

    const prox = salidaDe(dia) || TRAMOS.find((t) => t.dia > dia);
    let aviso = "";
    if (hoy === -1 && dia === 0) {
      const faltan = Math.round((utc(d.fecha) - utc(fechaEn(LUGARES[origen].tz))) / 864e5);
      aviso = faltan === 1 ? "Falta 1 día para salir" : `Faltan ${faltan} días para salir`;
    } else if (dia === hoy && enVuelo()) {
      const t = enVuelo();
      aviso = `En vuelo hacia ${nombre(t.hasta)}, según el horario`;
    } else if (prox) {
      aviso = prox.dia === dia ? `Después salen hacia ${nombre(prox.hasta)} ${MEDIO[prox.medio]}` : `Próximo destino: ${nombre(prox.hasta)}, ${corto(DIAS[prox.dia].fecha)}`;
    } else if (hoy > ULTIMO) aviso = "¡Viaje completado!";
    $("proximo").textContent = aviso;

    const visitados = new Set([origen, ...DIAS.slice(0, dia + 1).map((x) => x.lugar)].map((l) => LUGARES[l].pais));
    TRAMOS.slice(0, hechosEn(dia)).forEach((t) => visitados.add(LUGARES[t.hasta].pais));
    const n = (x) => Math.round(x).toLocaleString("es-AR");
    $("cifras").textContent = `${n(kmHechos)} de ${n(KM)} km aprox. · ${visitados.size} de ${Object.keys(PAISES).length} países`;

    $("dia").value = dia;
    $("dia").style.setProperty("--p", (dia / ULTIMO) * 100 + "%");
    $("dia").setAttribute("aria-valuetext", `${largo(d.fecha)}, ${nombre(d.lugar)}`);
    $("hoy").hidden = dia === enRango(hoy);
    $("hoy").textContent = hoy < 0 ? "Al inicio" : hoy > ULTIMO ? "Al final" : "Ir a hoy";
    $("marcaHoy").hidden = hoy !== enRango(hoy);
    $("marcaHoy").style.left = `calc(10px + (100% - 20px) * ${enRango(hoy) / ULTIMO})`;

    document.querySelectorAll(".dia").forEach((b) => {
      const i = +b.dataset.dia;
      b.classList.toggle("pasado", i < dia);
      b.classList.toggle("actual", i === dia);
      if (i !== dia) return b.removeAttribute("aria-current");
      b.setAttribute("aria-current", "date");
      const l = $("lista");
      if (l.offsetParent) l.scrollTo({ top: b.offsetTop - l.offsetTop - l.clientHeight / 3, behavior: quieto ? "auto" : "smooth" });
    });
  }

  const cerrarLista = () => abrirLista(false);
  function abrirLista(si) {
    $("panel").classList.toggle("abierto", si);
    $("verLista").setAttribute("aria-expanded", si);
    $("verLista").textContent = si ? "Cerrar itinerario" : "Ver itinerario";
    if (si) document.querySelector(".dia[aria-current]")?.scrollIntoView({ block: "center" });
  }

  /* ---------- Mapa ---------- */
  let gl, map, marcador, vehiculo, vuelta = 0; // "vuelta" cambia para cancelar la animación en curso
  const ICONOS = {
    avion: "M12 1.5c-.9 0-1.5 1-1.5 2.4v5L2 14v2.2l8.500-2.600v4.900L8 20.300V22l4-1.100L16 22v-1.700l-2.500-1.800v-4.900L22 16.200V14l-8.500-5.100v-5C13.500 2.500 12.900 1.500 12 1.500z",
    otro: "M8.500 2h7A2.500 2.500 0 0 1 18 4.500v15a2.500 2.500 0 0 1-2.500 2.500h-7A2.500 2.500 0 0 1 6 19.500v-15A2.500 2.500 0 0 1 8.500 2zM8 6v3h8V6zM8 17v2h8v-2z",
  };
  const linea = (puntos, props = {}) => ({ type: "Feature", properties: props, geometry: { type: "LineString", coordinates: puntos } });
  const coleccion = (features) => ({ type: "FeatureCollection", features });

  function rumbo([lon1, lat1], [lon2, lat2]) {
    const d = (lon2 - lon1) * rad, a = lat1 * rad, b = lat2 * rad;
    return Math.atan2(Math.sin(d) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(d)) / rad;
  }

  function puntoEn(t, f) {
    const x = f * (t.puntos.length - 1), i = Math.min(Math.floor(x), t.puntos.length - 2), r = x - i;
    const a = t.puntos[i], b = t.puntos[i + 1];
    return { i, pos: [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r], rumbo: rumbo(a, b) };
  }

  function moverVehiculo(t, f) {
    const p = puntoEn(t, f), el = vehiculo.getElement(), icono = ICONOS[t.medio] || ICONOS.otro;
    if (el.dataset.medio !== t.medio) {
      el.dataset.medio = t.medio;
      el.innerHTML = `<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="${icono}"/></svg>`;
    }
    vehiculo.setLngLat(p.pos).setRotation(p.rumbo);
    el.hidden = false;
    return p;
  }

  // Pinta los primeros n tramos como recorridos y el resto como pendientes.
  function pintarRuta(n) {
    if (!map) return;
    map.setFilter("hecha", ["<", ["get", "i"], n]);
    map.setFilter("hecha-borde", ["<", ["get", "i"], n]);
    map.setFilter("pendiente", [">=", ["get", "i"], n]);
    map.getSource("avance").setData(coleccion([]));
    const vistos = new Set([origen, ...TRAMOS.slice(0, n).map((t) => t.hasta)]);
    map.getSource("ciudades").setData(ciudades(vistos));
  }

  const ciudades = (vistos) => coleccion(Object.entries(LUGARES).map(([id, l]) => ({
    type: "Feature",
    properties: { id, nombre: l.nombre, visto: vistos.has(id) },
    geometry: { type: "Point", coordinates: l.pos },
  })));

  function ubicar(lugar, cartel) {
    if (!map) return;
    marcador.setLngLat(LUGARES[lugar].pos);
    marcador.getElement().hidden = false;
    map.setFilter("ciudades-nombre", ["!=", ["get", "id"], lugar]); // ya lo dice el cartel
    marcador.getElement().querySelector(".cartel").textContent = cartel;
    acomodarCartel();
  }

  // Corre el cartel para que no se corte contra el borde de la pantalla.
  function acomodarCartel() {
    const c = marcador.getElement().querySelector(".cartel"), x = map.project(marcador.getLngLat()).x;
    const medio = c.offsetWidth / 2 + 8, ancho = map.getContainer().clientWidth;
    const corre = Math.max(0, medio - x) - Math.max(0, x + medio - ancho);
    const tope = c.offsetWidth / 2 - 14;
    c.style.setProperty("--corre", Math.max(-tope, Math.min(tope, corre)) + "px");
  }

  const kmHasta = (n) => TRAMOS.slice(0, n).reduce((s, t) => s + t.km, 0);

  // Muestra un día quieto; si ese día viajan, el vehículo recorre el tramo en bucle.
  function mostrar(i) {
    dia = i;
    const mia = ++vuelta, d = DIAS[i];
    pintarPanel(kmHasta(hechosEn(i)));
    if (!map) return;
    pintarRuta(hechosEn(i));
    ubicar(d.lugar, i === hoy ? `Están acá: ${nombre(d.lugar)}` : `${corto(d.fecha)} ${nombre(d.lugar)}`);
    vehiculo.getElement().hidden = true;
    if (i === hoy && enVuelo()) return ubicarVuelo(enVuelo());
    const s = salidaDe(i), viajes = s ? [s] : llegadasDe(i);
    if (viajes.length && !quieto) bucle(viajes, mia);
  }

  // Avión quieto en el punto del tramo que corresponde a la hora actual.
  function ubicarVuelo(t) {
    pintarRuta(t.i);
    const p = moverVehiculo(t, (ahora() - t.sale) / (t.llega - t.sale));
    map.getSource("avance").setData(linea([...t.puntos.slice(0, p.i + 1), p.pos]));
    ubicar(t.desde, `En vuelo a ${nombre(t.hasta)} (estimado)`);
    map.setFilter("ciudades-nombre", null);
    marcador.setLngLat(p.pos);
    acomodarCartel();
  }

  async function bucle(viajes, mia) {
    while (mia === vuelta) {
      for (const t of viajes) {
        if (!(await animar(mia, 4500, (f) => moverVehiculo(t, f)))) return;
        vehiculo.getElement().hidden = true;
        if (!(await animar(mia, 500, () => {}))) return;
      }
    }
  }

  // Devuelve false si otra acción canceló la animación.
  function animar(mia, ms, cuadro) {
    return new Promise((listo) => {
      let t0;
      const paso = (t) => {
        if (mia !== vuelta) return listo(false);
        t0 ??= t;
        const x = Math.min(1, (t - t0) / ms);
        cuadro(x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2);
        x < 1 ? requestAnimationFrame(paso) : listo(true);
      };
      requestAnimationFrame(paso);
    });
  }

  async function recorrer(t, mia, ms) {
    pintarRuta(t.i);
    const ok = await animar(mia, ms, (f) => {
      const p = moverVehiculo(t, f);
      map.getSource("avance").setData(linea([...t.puntos.slice(0, p.i + 1), p.pos]));
    });
    if (ok) pintarRuta(t.i + 1);
    return ok;
  }

  /* ---------- Cámara ---------- */
  // Espacio que tapan el panel y los controles.
  function margen(extra = 50) {
    if (chico.matches) return { top: 60 + extra / 2, bottom: $("panel").offsetHeight + 10 + extra / 2, left: extra / 2, right: extra / 2 };
    return { top: 20 + extra, bottom: 95 + extra, left: $("panel").offsetWidth + 16 + extra, right: extra };
  }
  // fitBounds no centra bien sobre el globo cuando los márgenes son desparejos, así que
  // se calcula acá: se proyectan los puntos vistos desde el centro y se ajusta el zoom al hueco libre.
  function encuadrar(puntos, { padding = margen(), ...opciones } = {}) {
    const V = puntos.map(vec);
    let c = [0, 1, 2].map((k) => V.reduce((s, v) => s + v[k], 0)), medioX, medioY;
    for (let vuelta = 0; vuelta < 6; vuelta++) {
      const l = Math.hypot(...c);
      c = c.map((x) => x / l);
      const h = Math.hypot(c[0], c[1]);
      const este = [-c[1] / h, c[0] / h, 0];
      const norte = [-c[2] * este[1], c[2] * este[0], h];
      const lado = (eje) => {
        const x = V.map((v) => v[0] * eje[0] + v[1] * eje[1] + v[2] * eje[2]);
        const min = x.reduce((m, y) => Math.min(m, y)), max = x.reduce((m, y) => Math.max(m, y));
        return [(min + max) / 2, (max - min) / 2];
      };
      const [cx, mx] = lado(este), [cy, my] = lado(norte);
      [medioX, medioY] = [mx, my];
      c = c.map((x, k) => x + este[k] * cx + norte[k] * cy);
    }
    const lat = Math.atan2(c[2], Math.hypot(c[0], c[1])), lon = Math.atan2(c[1], c[0]) / rad;
    const { clientWidth: w, clientHeight: h } = map.getContainer();
    const radio = Math.min((w - padding.left - padding.right) / 2 / Math.max(medioX, 1e-4), (h - padding.top - padding.bottom) / 2 / Math.max(medioY, 1e-4));
    const zoom = Math.min(6, Math.log2((radio * 2 * Math.PI * Math.cos(lat)) / 512));
    map.easeTo({ center: [lon, lat / rad], zoom, padding, duration: quieto ? 0 : 1600, ...opciones });
  }
  const TODO = TRAMOS.flatMap((t) => t.puntos);
  const verTodo = (opciones) => map && encuadrar(TODO, { padding: margen(20), ...opciones });
  function enfocar(i) {
    if (!map) return;
    const viajes = [...llegadasDe(i), salidaDe(i)].filter(Boolean);
    encuadrar([LUGARES[DIAS[i].lugar].pos, ...viajes.flatMap((t) => t.puntos)]);
  }

  /* ---------- Reproducción ---------- */
  function frenar() {
    vuelta++;
    $("play").classList.remove("andando");
    $("play").setAttribute("aria-label", "Reproducir el recorrido");
  }

  async function reproducir() {
    if (!map) return;
    const inicio = dia >= ULTIMO ? 0 : dia;
    frenar();
    cerrarLista();
    const mia = ++vuelta;
    $("play").classList.add("andando");
    $("play").setAttribute("aria-label", "Pausar");
    for (let i = inicio; i <= ULTIMO; i++) {
      // Al retomar desde un día ya mostrado, sus llegadas no se repiten.
      const llegadas = i === inicio && i > 0 ? [] : llegadasDe(i);
      dia = i;
      pintarPanel(kmHasta(hechosEn(i)));
      marcador.getElement().hidden = llegadas.length > 0;
      for (const t of llegadas) if (!(await viajar(t, mia))) return;
      vehiculo.getElement().hidden = true;
      ubicar(DIAS[i].lugar, `${corto(DIAS[i].fecha)} ${nombre(DIAS[i].lugar)}`);
      if (!(await animar(mia, 750, () => {}))) return;
      const s = salidaDe(i);
      if (s) {
        marcador.getElement().hidden = true;
        if (!(await viajar(s, mia))) return;
      }
    }
    frenar();
    mostrar(ULTIMO);
    verTodo();
  }
  function viajar(t, mia) {
    const ms = quieto ? 1 : 1300 + Math.min(2200, t.km / 3);
    encuadrar(t.puntos, { duration: quieto ? 0 : Math.min(ms, 1500) });
    return recorrer(t, mia, ms);
  }

  // Al cargar: dibuja lo ya recorrido y termina en el lugar de hoy, con todo el viaje a la vista.
  async function presentar() {
    verTodo({ duration: 0 });
    const n = hechosEn(dia);
    if (quieto || hoy < 0) return mostrar(dia);
    const mia = ++vuelta, total = Math.min(6500, 1500 + n * 450), km = kmHasta(n) || 1;
    marcador.getElement().hidden = true;
    for (const t of TRAMOS.slice(0, n)) if (!(await recorrer(t, mia, Math.max(120, (total * t.km) / km)))) return;
    mostrar(dia);
  }

  async function iniciarMapa() {
    gl = await import(MAPLIBRE);
    const m = new gl.Map({
      container: "mapa", style: ESTILO, center: [-8, 12], zoom: 1.5, maxZoom: 14,
      attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false,
    });
    m.touchZoomRotate.disableRotation();
    await new Promise((ok, mal) => {
      const limite = setTimeout(() => mal(new Error("El mapa tardó demasiado")), 25000);
      m.once("style.load", () => { clearTimeout(limite); ok(); });
    });
    m.setProjection({ type: "globe" });
    // En el celular los créditos tapan el cartel: se pliegan solos en su botón (i).
    if (chico.matches) m.once("idle", () => setTimeout(() => {
      const creditos = document.querySelector(".maplibregl-ctrl-attrib");
      creditos?.classList.remove("maplibregl-compact-show");
      creditos?.removeAttribute("open");
    }, 5000));

    // Colores propios y nombres en español sobre el estilo base
    m.setPaintProperty("background", "background-color", "#f6f1e4");
    m.setPaintProperty("water", "fill-color", "#a9cfdc");
    for (const c of m.getStyle().layers) {
      if (c["source-layer"] === "water_name") m.setLayoutProperty(c.id, "text-field", ["coalesce", ["get", "name:es"], ["get", "name"]]);
      if (c["source-layer"] !== "place") continue;
      if (c.id.startsWith("label_country")) {
        m.setLayoutProperty(c.id, "text-field", ["coalesce", ["get", "name:es"], ["get", "name"]]);
        m.setPaintProperty(c.id, "text-color", "#6b7480");
      } else m.setLayerZoomRange(c.id, Math.max(7, c.minzoom || 0), 24);
    }

    m.addSource("tramos", { type: "geojson", data: coleccion(TRAMOS.map((t) => linea(t.puntos, { i: t.i }))) });
    m.addSource("avance", { type: "geojson", data: coleccion([]) });
    m.addSource("ciudades", { type: "geojson", data: ciudades(new Set([origen])) });
    const redondo = { "line-cap": "round", "line-join": "round" };
    const ancho = (k) => ["interpolate", ["linear"], ["zoom"], 1, 2 * k, 5, 3.5 * k];
    m.addLayer({ id: "pendiente", type: "line", source: "tramos", paint: { "line-color": "#14233b", "line-opacity": 0.6, "line-width": ancho(0.75), "line-dasharray": [2, 2] } });
    m.addLayer({ id: "hecha-borde", type: "line", source: "tramos", filter: ["<", ["get", "i"], 0], layout: redondo, paint: { "line-color": "#fff", "line-width": ancho(2) } });
    m.addLayer({ id: "hecha", type: "line", source: "tramos", filter: ["<", ["get", "i"], 0], layout: redondo, paint: { "line-color": "#d93a1c", "line-width": ancho(1.15) } });
    m.addLayer({ id: "avance", type: "line", source: "avance", layout: redondo, paint: { "line-color": "#d93a1c", "line-width": ancho(1.4) } });
    m.addLayer({
      id: "ciudades", type: "circle", source: "ciudades",
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 3, 5, 6],
        "circle-color": ["case", ["get", "visto"], "#d93a1c", "#fff"],
        "circle-stroke-color": ["case", ["get", "visto"], "#fff", "#14233b"],
        "circle-stroke-width": 1.5,
      },
    });
    m.addLayer({
      id: "ciudades-nombre", type: "symbol", source: "ciudades",
      layout: {
        "text-field": ["get", "nombre"], "text-font": ["Noto Sans Bold"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 1, 11, 5, 14],
        "text-variable-anchor": ["left", "right", "top", "bottom"], "text-radial-offset": 0.8, "text-justify": "auto",
      },
      paint: { "text-color": "#14233b", "text-halo-color": "#fff", "text-halo-width": 1.6 },
    });

    const aca = document.createElement("div");
    aca.className = "aca";
    aca.innerHTML = '<div class="punto"></div><div class="cartel"></div>';
    aca.hidden = true;
    marcador = new gl.Marker({ element: aca }).setLngLat(LUGARES[origen].pos).addTo(m);
    const veh = document.createElement("div");
    veh.className = "vehiculo";
    veh.hidden = true;
    vehiculo = new gl.Marker({ element: veh, rotationAlignment: "map" }).setLngLat(LUGARES[origen].pos).addTo(m);

    // Tocar una ciudad muestra el primer día que pasan por ahí (o el siguiente, si ya está elegida)
    m.on("click", "ciudades", (e) => {
      const id = e.features[0].properties.id;
      const pasa = (d) => d.lugar === id || (d.llegada || []).some((t) => t[0] === id);
      const cuales = DIAS.map((d, i) => (pasa(d) ? i : -1)).filter((i) => i >= 0);
      if (!cuales.length) return;
      frenar();
      mostrar(cuales.find((i) => i > dia) ?? cuales[0]);
    });
    m.on("mouseenter", "ciudades", () => (m.getCanvas().style.cursor = "pointer"));
    m.on("mouseleave", "ciudades", () => (m.getCanvas().style.cursor = ""));

    map = m;
    m.on("move", acomodarCartel);
    window.mapaViaje = m;
    presentar();
  }

  /* ---------- Arranque ---------- */
  $("dia").max = ULTIMO;
  armarLista();
  pintarPanel(kmHasta(hechosEn(dia)));
  $("play").onclick = () => ($("play").classList.contains("andando") ? (frenar(), mostrar(dia)) : reproducir());
  $("dia").oninput = (e) => { frenar(); mostrar(+e.target.value); };
  $("dia").onchange = () => enfocar(dia);
  $("hoy").onclick = () => { frenar(); mostrar(enRango(hoy)); verTodo(); };
  $("verTodo").onclick = () => verTodo();
  $("acercar").onclick = () => map?.flyTo({ center: LUGARES[DIAS[dia].lugar].pos, zoom: 9, padding: margen(0), duration: quieto ? 0 : 2500 });
  $("verLista").onclick = () => abrirLista(!$("panel").classList.contains("abierto"));

  // Solo si cambia el ancho: en el celular el alto varía al esconderse la barra del navegador.
  let espera, anchoAntes = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === anchoAntes) return;
    anchoAntes = innerWidth;
    clearTimeout(espera);
    espera = setTimeout(() => $("play").classList.contains("andando") || verTodo(), 250);
  });

  // Si la página queda abierta y cambia el día, se actualiza sola.
  let volaba = enVuelo();
  function revisarFecha() {
    const nuevo = calcularHoy(), vuela = enVuelo();
    const mirabaHoy = dia === enRango(hoy) && !$("play").classList.contains("andando");
    if (nuevo === hoy && vuela === volaba) {
      if (vuela && mirabaHoy && map && !marcador.getElement().hidden) ubicarVuelo(vuela);
      return;
    }
    volaba = vuela;
    hoy = nuevo;
    if (mirabaHoy) mostrar(enRango(hoy));
    else pintarPanel(kmHasta(hechosEn(dia)));
  }
  const actualizar = () => { revisarFecha(); pintarHora(); };
  setInterval(actualizar, 20000);
  document.addEventListener("visibilitychange", () => document.hidden || actualizar());

  $("abrirCharla").onclick = () => {
    if ($("play").classList.contains("andando")) { frenar(); mostrar(dia); }
    $("charla").showModal();
    hablar();
  };
  $("cerrarCharla").onclick = () => $("charla").close();
  $("charla").onclose = () => { charla++; $("personaje").dataset.boca = 0; };
  // Tocar el globo completa el texto; tocar afuera cierra.
  $("charla").onclick = (e) => {
    if (e.target.closest("#cerrarCharla")) return;
    if (e.target.closest("#globo")) completar();
    else if (!e.target.closest("#personaje")) $("charla").close();
  };
  // En el celular el botón flota justo arriba del panel, que cambia de alto.
  new ResizeObserver(() => document.body.style.setProperty("--altoPanel", $("panel").offsetHeight + "px")).observe($("panel"));

  // Visitas: una por dispositivo y por día, y solo en la página publicada. Si el servicio falla, no se muestra nada.
  async function contarVisita() {
    const clave = "periplo-visita", fecha = new Date().toLocaleDateString("sv");
    let vista;
    try { vista = localStorage.getItem(clave) === fecha; } catch { vista = true; }
    const sumar = location.hostname.endsWith("github.io") && !navigator.webdriver && !vista;
    const r = await fetch(`https://abacus.jasoncameron.dev/${sumar ? "hit" : "get"}/periplo2027/visitas`, { referrerPolicy: "no-referrer" });
    if (!r.ok) return;
    const { value } = await r.json();
    if (sumar) localStorage.setItem(clave, fecha);
    if (value > 0) $("visitas").textContent = value === 1 ? "1 visita" : `${value.toLocaleString("es-AR")} visitas`;
  }
  contarVisita().catch(() => {});

  iniciarMapa().catch((e) => {
    console.error(e);
    $("aviso").textContent = "No se pudo cargar el mapa. Revisá la conexión y volvé a abrir la página; el itinerario se puede ver igual.";
    $("aviso").hidden = false;
  });
})();
