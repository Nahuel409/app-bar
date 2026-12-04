// Dibuja la carta a partir de carta.js, y maneja búsqueda, categorías y el modal "Ver plato".

const carta = document.getElementById('carta');
const cats = document.getElementById('cats');
const flIzq = document.getElementById('cats-izq');
const flDer = document.getElementById('cats-der');
const buscar = document.getElementById('buscar');
const sinRes = document.getElementById('sin-res');
const modal = document.getElementById('modal');
const zonaMedia = document.getElementById('m-zona');
const cerrar = document.getElementById('m-cerrar');
let ultimoBoton = null;

// $16000 -> "$16.000"
const precio = function (n) {
  return '$' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};
const limpio = function (s) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').toLowerCase();
};

// Datos del local (cabecera, título, pie): todo sale de NEGOCIO en carta.js
document.title = NEGOCIO.nombre + ' · Carta';
document.getElementById('favicon').href = NEGOCIO.logo;
const logo = document.getElementById('logo');
logo.src = NEGOCIO.logo;
logo.alt = NEGOCIO.nombre;
document.getElementById('negocio-nombre').textContent = NEGOCIO.nombre;
document.getElementById('negocio-ciudad').textContent = NEGOCIO.ciudad;
document.getElementById('negocio-dias').textContent = NEGOCIO.dias;
document.getElementById('negocio-dir').textContent = NEGOCIO.direccion;
if (MESA) {
  const liMesa = document.getElementById('negocio-mesa');
  liMesa.textContent = 'Mesa ' + MESA;
  liMesa.hidden = false;
}
document.getElementById('negocio-wsp').href = 'https://wa.me/' + NEGOCIO.whatsapp;

// Valoración con estrellas y estado "Abierto ahora" / "Cerrado" (datos en NEGOCIO, carta.js)
function minutos(hhmm) { const p = hhmm.split(':'); return Number(p[0]) * 60 + Number(p[1]); }
function estaAbierto() {
  const h = NEGOCIO.horarios;
  if (!h) return null;
  try {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Argentina/Buenos_Aires', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    const g = function (t) { return f.filter(function (x) { return x.type === t; })[0].value; };
    const hoy = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[g('weekday')];
    const ahora = Number(g('hour')) * 60 + Number(g('minute'));
    const desde = minutos(h.desde), hasta = minutos(h.hasta);
    const ayer = (hoy + 6) % 7;
    if (desde < hasta) return h.dias.indexOf(hoy) > -1 && ahora >= desde && ahora < hasta;
    return (h.dias.indexOf(hoy) > -1 && ahora >= desde) || (h.dias.indexOf(ayer) > -1 && ahora < hasta);
  } catch (e) { return null; }
}
function pintarEstado() {
  const val = typeof NEGOCIO.valoracion === 'number';
  document.getElementById('negocio-valoracion-caja').hidden = !val;
  if (val) document.getElementById('negocio-valoracion').textContent = NEGOCIO.valoracion.toFixed(1).replace('.', ',');
  const ab = estaAbierto();
  const el = document.getElementById('negocio-abierto');
  el.hidden = ab === null;
  el.classList.toggle('cerrado', ab === false);
  if (ab !== null) document.getElementById('negocio-abierto-txt').textContent = ab ? 'Abierto ahora' : 'Cerrado';
  document.getElementById('negocio-sep').hidden = !(val && ab !== null);
}
pintarEstado();
setInterval(pintarEstado, 60000);
document.getElementById('pie').textContent = NEGOCIO.nombre + ' · ' + NEGOCIO.direccion;

// Dibujo de categorías y platos
CARTA.forEach(function (cat) {
  const link = document.createElement('a');
  link.href = '#' + cat.id;
  link.dataset.id = cat.id;
  link.innerHTML = '<span class="ico">' + cat.icono + '</span><span>' + esc(cat.nombre) + '</span>';
  cats.appendChild(link);

  const sec = document.createElement('section');
  sec.className = 'cat';
  sec.id = cat.id;
  sec.innerHTML = '<h2>' + esc(cat.nombre) + '</h2><div class="grilla"></div>';
  const grilla = sec.querySelector('.grilla');

  cat.platos.forEach(function (p) {
    const card = document.createElement('article');
    card.className = 'plato';
    card.dataset.texto = limpio(p.nombre + ' ' + p.desc);
    // Foto: el ícono de la categoría queda de fondo; si hay imagen y carga bien, se pone encima
    card.innerHTML =
      '<div class="foto" data-id="' + esc(p.id) + '">' +
        '<span class="foto-ico" aria-hidden="true">' + cat.icono + '</span>' +
        (p.img ? '<img src="' + esc(p.img) + '" alt="" loading="lazy" data-quitar-si-falla>' : '') +
        (p.video ? '<span class="play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5L19 12L8 18.5Z"/></svg></span>' : '') +
      '</div>' +
      '<h3>' + esc(p.nombre) + '</h3><p>' + esc(p.desc) + '</p>' +
      '<div class="pie"><span class="precio">' + (p.variantes ? '<small>Desde</small> ' : '') + precio(p.precio) + '</span>' +
      '<button type="button" class="ver" data-id="' + esc(p.id) + '">Ver plato</button>' +
      '</div>';
    grilla.appendChild(card);
  });
  carta.appendChild(sec);
});

// Flechas de la barra de categorías: se muestran solo si hay más para desplazar
function actualizarFlechas() {
  const max = cats.scrollWidth - cats.clientWidth;
  flIzq.hidden = cats.scrollLeft <= 4;
  flDer.hidden = cats.scrollLeft >= max - 4;
}
cats.addEventListener('scroll', actualizarFlechas, { passive: true });
window.addEventListener('resize', actualizarFlechas);
window.addEventListener('load', actualizarFlechas);
flIzq.addEventListener('click', function () {
  cats.scrollBy({ left: -cats.clientWidth * 0.7, behavior: 'smooth' });
});
flDer.addEventListener('click', function () {
  cats.scrollBy({ left: cats.clientWidth * 0.7, behavior: 'smooth' });
});
actualizarFlechas();

// Pista extra: al cargar, la barra se "asoma" hacia la derecha y vuelve
function asomar() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (cats.scrollWidth <= cats.clientWidth + 4 || cats.scrollLeft > 4) return;
  cats.scrollTo({ left: 70, behavior: 'smooth' });
  setTimeout(function () { cats.scrollTo({ left: 0, behavior: 'smooth' }); }, 700);
}
setTimeout(asomar, 900);

// Búsqueda
buscar.addEventListener('input', function () {
  const q = limpio(buscar.value.trim());
  let hayResultados = false;
  document.querySelectorAll('.cat').forEach(function (sec) {
    let visibles = 0;
    sec.querySelectorAll('.plato').forEach(function (card) {
      const ok = !q || card.dataset.texto.indexOf(q) !== -1;
      card.hidden = !ok;
      if (ok) visibles++;
    });
    sec.hidden = visibles === 0;
    if (visibles) hayResultados = true;
  });
  sinRes.hidden = hayResultados;
});

// Categoría activa según el scroll
const links = cats.querySelectorAll('a');
const observador = new IntersectionObserver(function (entradas) {
  entradas.forEach(function (e) {
    if (!e.isIntersecting) return;
    links.forEach(function (l) {
      const activa = l.dataset.id === e.target.id;
      l.classList.toggle('activa', activa);
      if (activa) {
        cats.scrollTo({ left: l.offsetLeft - cats.clientWidth / 2 + l.clientWidth / 2, behavior: 'smooth' });
      }
    });
  });
}, { rootMargin: '-35% 0px -60% 0px' });
document.querySelectorAll('.cat').forEach(function (s) { observador.observe(s); });

// Cartel para los platos que todavía no tienen video
function crearProximamente() {
  zonaMedia.innerHTML =
    '<div class="proximamente">' +
      '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12.5"/><path d="M13 10.5L22 16L13 21.5Z"/></svg>' +
      '<strong>Video próximamente</strong>' +
      '<span>Estamos preparando el video de este plato. El plato ya está disponible para pedir.</span>' +
    '</div>';
}

// Control del video con gestos y con UN solo botón chico en la esquina inferior derecha, que al tocarlo despliega
// pausa, −, + y restablecer (se pliegan solos a los 5 segundos o al tocar el video), para no tapar la comida:
//   un toque ......... pausa / reanuda            doble toque (o doble clic) ... acerca / aleja
//   pellizco ......... zoom                       arrastrar con zoom ............ mover la imagen
//   rueda del mouse .. zoom                       teclado (con el video enfocado) Espacio/Enter pausa, + y − zoom, 0 restablece
function activarZoom(caja, video) {
  const MAX = 4;
  let s = 1, x = 0, y = 0;
  const punteros = new Map();
  let dist0 = 0, s0 = 1, x0 = 0, y0 = 0, px0 = 0, py0 = 0;
  let multitoque = false, ultimoToque = 0, esperaToque = null;
  const indicador = caja.querySelector('.z-indicador');
  const menu = caja.querySelector('.z-menu');
  const panel = caja.querySelector('.z-panel');
  let tPanel = null;

  function aplicar() {
    s = Math.max(1, Math.min(MAX, s));
    const mx = (s - 1) * caja.clientWidth / 2;
    const my = (s - 1) * caja.clientHeight / 2;
    x = s === 1 ? 0 : Math.max(-mx, Math.min(mx, x));
    y = s === 1 ? 0 : Math.max(-my, Math.min(my, y));
    video.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')';
    caja.classList.toggle('ampliado', s > 1);
  }
  function distancia() {
    const p = Array.from(punteros.values());
    return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
  }
  function reiniciarBase() {
    const p = Array.from(punteros.values())[0];
    if (p) { px0 = p.x; py0 = p.y; x0 = x; y0 = y; }
    if (punteros.size === 2) { dist0 = distancia(); s0 = s; }
  }
  // Pausa / reanuda y muestra un instante el ícono en el centro como confirmación
  function alternarPausa() {
    if (video.paused) { const r = video.play(); if (r && typeof r.catch === 'function') r.catch(function () {}); }
    else video.pause();
    indicador.classList.remove('ver', 'es-pausa', 'es-play');
    void indicador.offsetWidth; // reinicia la animación
    indicador.classList.add(video.paused ? 'es-pausa' : 'es-play', 'ver');
  }

  // Despliega o pliega los botones. Se pliegan solos a los 5 segundos
  function mostrarPanel(ver) {
    panel.hidden = !ver;
    menu.setAttribute('aria-expanded', ver ? 'true' : 'false');
    clearTimeout(tPanel);
    if (ver) tPanel = setTimeout(function () { mostrarPanel(false); }, 5000);
  }

  caja.addEventListener('pointerdown', function (e) {
    if (e.target.closest('.zoom-ctrl')) return; // los botones tienen su propio manejo
    mostrarPanel(false);
    caja.setPointerCapture(e.pointerId);
    punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (punteros.size >= 2) multitoque = true;
    reiniciarBase();
  });
  caja.addEventListener('pointermove', function (e) {
    if (!punteros.has(e.pointerId)) return;
    punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (punteros.size === 2) {
      s = s0 * distancia() / dist0;
    } else if (s > 1) {
      x = x0 + (e.clientX - px0);
      y = y0 + (e.clientY - py0);
    }
    aplicar();
  });
  function soltar(e) {
    if (!punteros.has(e.pointerId)) return;
    const movio = Math.hypot(e.clientX - px0, e.clientY - py0) > 8;
    punteros.delete(e.pointerId);
    reiniciarBase();
    if (punteros.size > 0) return;
    const eraToque = e.type === 'pointerup' && !multitoque && !movio;
    multitoque = false;
    if (!eraToque) return;
    const ahora = Date.now();
    if (esperaToque && ahora - ultimoToque < 300) {
      // segundo toque seguido: zoom (y se cancela la pausa del primero)
      clearTimeout(esperaToque);
      esperaToque = null;
      s = s > 1 ? 1 : 2.5;
      aplicar();
    } else {
      // primer toque: pausa, con una espera mínima por si viene un segundo toque
      ultimoToque = ahora;
      esperaToque = setTimeout(function () { esperaToque = null; alternarPausa(); }, 260);
    }
  }
  caja.addEventListener('pointerup', soltar);
  caja.addEventListener('pointercancel', soltar);
  caja.addEventListener('wheel', function (e) {
    e.preventDefault();
    s *= e.deltaY < 0 ? 1.15 : 1 / 1.15;
    aplicar();
  }, { passive: false });
  caja.addEventListener('keydown', function (e) {
    if (e.target !== caja) return; // si el foco está en un botón, no se pausa el video
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); alternarPausa(); }
    else if (e.key === '+' || e.key === '=') { s *= 1.4; aplicar(); }
    else if (e.key === '-' || e.key === '_') { s /= 1.4; aplicar(); }
    else if (e.key === '0') { s = 1; aplicar(); }
  });

  // Botones (escondidos detrás del botón de la esquina)
  const bPausa = caja.querySelector('.z-pausa');
  menu.addEventListener('click', function () { mostrarPanel(panel.hidden); });
  caja.querySelector('.z-mas').addEventListener('click', function () { s *= 1.4; aplicar(); mostrarPanel(true); });
  caja.querySelector('.z-menos').addEventListener('click', function () { s /= 1.4; aplicar(); mostrarPanel(true); });
  caja.querySelector('.z-reset').addEventListener('click', function () { s = 1; aplicar(); mostrarPanel(true); });
  bPausa.addEventListener('click', function () {
    if (video.paused) { const r = video.play(); if (r && typeof r.catch === 'function') r.catch(function () {}); } else video.pause();
    mostrarPanel(true);
  });
  video.addEventListener('pause', function () { bPausa.classList.add('en-pausa'); bPausa.setAttribute('aria-label', 'Reanudar'); });
  video.addEventListener('play', function () { bPausa.classList.remove('en-pausa'); bPausa.setAttribute('aria-label', 'Pausar'); });

  // Pista de uso: se muestra unos segundos la primera vez en cada visita
  const pista = caja.querySelector('.z-pista');
  let vista = false;
  try { vista = sessionStorage.getItem('pista-video') === '1'; } catch (err) {}
  if (pista && !vista) {
    pista.hidden = false;
    setTimeout(function () { pista.hidden = true; }, 3200);
    try { sessionStorage.setItem('pista-video', '1'); } catch (err) {}
  }
}

// Muestra el video del plato; si no tiene o el archivo no existe, "Video próximamente"
let videoMostrado = null; // video que se está mostrando (para no recargarlo si no cambió)
function mostrarMedia(plato, variante) {
  if (plato.categoria === 'promos') { mostrarImagenPromo(plato); videoMostrado = null; return; }
  // El video depende de la variante elegida (ej: pizza casera vs masa madre); si no tiene, usa el del plato
  const src = (variante && variante.video) || plato.video;
  const poster = (variante && variante.img) || plato.img;
  if (!src) { crearProximamente(); videoMostrado = null; return; }
  if (src === videoMostrado && zonaMedia.querySelector('video')) return;
  videoMostrado = src;
  zonaMedia.innerHTML =
    '<div class="zoom-caja" tabindex="0" role="group" aria-label="Video. Tocá para pausar o reanudar; pellizcá o hacé doble toque para ampliar">' +
      '<video muted loop playsinline autoplay preload="auto" aria-label="Video de ' + esc(plato.nombre) + '"></video>' +
      '<div class="z-indicador" aria-hidden="true"><svg viewBox="0 0 24 24"><path class="i-pausa" d="M8 5v14M16 5v14"/><path class="i-play" d="M8 5.5L19 12L8 18.5Z"/></svg></div>' +
      '<div class="z-pista" hidden>Tocá para pausar · pellizcá para ampliar</div>' +
      '<div class="zoom-ctrl">' +
        '<div class="z-panel" hidden>' +
          '<button type="button" class="z-pausa" aria-label="Pausar"><svg viewBox="0 0 24 24"><path class="i-pausa" d="M8 5v14M16 5v14"/><path class="i-play" d="M8 5.5L19 12L8 18.5Z"/></svg></button>' +
          '<button type="button" class="z-menos" aria-label="Alejar"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button>' +
          '<button type="button" class="z-mas" aria-label="Acercar"><svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg></button>' +
          '<button type="button" class="z-reset" aria-label="Restablecer zoom"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4.5h4.5"/></svg></button>' +
        '</div>' +
        '<button type="button" class="z-menu" aria-label="Controles del video" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg></button>' +
      '</div>' +
    '</div>';
  const caja = zonaMedia.querySelector('.zoom-caja');
  const video = caja.querySelector('video');
  if (poster) video.poster = poster;
  video.addEventListener('error', crearProximamente);
  // Cuando se conoce el tamaño real del video, la caja toma su proporción (así no sobran franjas arriba y abajo)
  video.addEventListener('loadedmetadata', function () {
    if (video.videoWidth && video.videoHeight) caja.style.aspectRatio = video.videoWidth + ' / ' + video.videoHeight;
  });
  video.src = src;
  activarZoom(caja, video);
  const r = video.play();
  if (r && typeof r.catch === 'function') r.catch(function () {});
}

// ---------- Opciones del plato (tamaño, elecciones, cambios y "Sin…") ----------
// Regla del local: NO se agregan ingredientes, solo se sacan o se cambian. El precio solo cambia por la variante.
const contOpc = document.getElementById('m-opciones');
const precioModal = document.getElementById('m-precio');
const errorPedido = document.getElementById('m-error');
const btnPedir = document.getElementById('m-pedir');
let platoActual = null;
let sel = null; // selección actual del cliente

function nuevaSeleccion() {
  return { variante: null, elegidas: {}, cambios: [], quitar: [] };
}

function chip(tipo, nombreInput, valor, texto, extra) {
  return '<label class="chip ' + (extra || '') + '"><input type="' + tipo + '" name="' + nombreInput + '" value="' + valor + '"><span>' + texto + '</span></label>';
}
function grupo(titulo, obligatorio, chips) {
  return '<div class="opc-grupo"' + (obligatorio ? ' data-obl="1"' : '') + '><div class="opc-titulo">' + esc(titulo) +
    (obligatorio ? ' <em>Obligatorio</em>' : '') + '</div><div class="chips">' + chips + '</div></div>';
}

function dibujarOpciones(plato) {
  let h = '';
  if (plato.variantes) {
    h += grupo(plato.varTitulo || 'Elegí una opción', true, plato.variantes.map(function (v, i) {
      return chip('radio', 'o-var', i, esc(v.nombre) + ' · <b>' + precio(v.precio) + '</b>');
    }).join(''));
  }
  plato.elegir.forEach(function (g, gi) {
    h += grupo(g.titulo, true, g.opciones.map(function (o, oi) {
      return chip('radio', 'o-el-' + gi, oi, esc(o));
    }).join(''));
  });
  if (plato.cambios.length) {
    h += grupo('Cambios', false, plato.cambios.map(function (c, i) {
      return chip('checkbox', 'o-cambio', i, 'Cambiar ' + esc(c.de) + ' por ' + esc(c.por));
    }).join(''));
  }
  if (plato.quitar.length) {
    h += grupo('¿Querés sacar algo?', false, plato.quitar.map(function (q, i) {
      return chip('checkbox', 'o-sin', i, 'Sin ' + esc(q), 'sin');
    }).join(''));
  }
  contOpc.innerHTML = h;
  contOpc.hidden = !h;
}

function actualizarPrecio() {
  const v = sel.variante === null ? null : platoActual.variantes[sel.variante];
  precioModal.textContent = v ? precio(v.precio) : (platoActual.variantes ? 'Desde ' : '') + precio(platoActual.precio);
}

// Un ingrediente no puede estar a la vez "cambiado" y "sacado": se bloquea el opuesto
function sincronizarOpciones() {
  platoActual.cambios.forEach(function (c, ci) {
    const cc = contOpc.querySelector('input[name="o-cambio"][value="' + ci + '"]');
    platoActual.quitar.forEach(function (q, qi) {
      if (q.toLowerCase() !== c.de.toLowerCase()) return;
      const cq = contOpc.querySelector('input[name="o-sin"][value="' + qi + '"]');
      cq.disabled = cc.checked;
      cc.disabled = cq.checked;
    });
  });
}

contOpc.addEventListener('change', function (e) {
  const t = e.target;
  t.closest('.opc-grupo').classList.remove('falta');
  if (!contOpc.querySelector('.opc-grupo.falta')) errorPedido.hidden = true;
  const i = Number(t.value);
  if (t.name === 'o-var') {
    sel.variante = i;
    mostrarMedia(platoActual, platoActual.variantes[i]); // cambia el video según la variante
  }
  else if (t.name.indexOf('o-el-') === 0) sel.elegidas[t.name.slice(5)] = i;
  else if (t.name === 'o-cambio' || t.name === 'o-sin') {
    const lista = t.name === 'o-cambio' ? sel.cambios : sel.quitar;
    const pos = lista.indexOf(i);
    if (t.checked && pos === -1) lista.push(i);
    if (!t.checked && pos !== -1) lista.splice(pos, 1);
    sincronizarOpciones();
  }
  actualizarPrecio();
});

// Devuelve lo que eligió el cliente, listo para el pedido (lo usan "Pedir ahora" y el carrito).
// "faltan" lista las elecciones obligatorias sin responder.
function obtenerSeleccion() {
  const p = platoActual;
  const v = sel.variante === null ? null : p.variantes[sel.variante];
  const faltan = [];
  if (p.variantes && !v) faltan.push(p.varTitulo || 'Elegí una opción');
  const elegidas = [];
  p.elegir.forEach(function (g, gi) {
    const o = sel.elegidas[gi];
    if (o === undefined) faltan.push(g.titulo);
    else elegidas.push({ titulo: g.titulo, opcion: g.opciones[o] });
  });
  return {
    id: p.id,
    nombre: p.nombre,
    categoria: p.categoriaNombre,
    varTitulo: p.varTitulo || 'Opción',
    variante: v ? v.nombre : null,
    precio: v ? v.precio : p.precio,
    elegidas: elegidas,
    cambios: sel.cambios.map(function (i) { return p.cambios[i].de + ' → ' + p.cambios[i].por; }),
    quitar: sel.quitar.map(function (i) { return p.quitar[i]; }),
    faltan: faltan
  };
}

// Marca lo que falta elegir y lleva al cliente hasta ahí
function mostrarFaltantes(faltan) {
  let primero = null;
  contOpc.querySelectorAll('.opc-grupo[data-obl]').forEach(function (g) {
    if (!g.querySelector('input:checked')) {
      g.classList.add('falta');
      if (!primero) primero = g;
    }
  });
  errorPedido.textContent = 'Te falta elegir: ' + faltan.join(', ') + '.';
  errorPedido.hidden = false;
  if (primero) primero.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// Devuelve la selección si está completa; si falta algo, lo marca y devuelve null
function seleccionCompleta() {
  if (!platoActual) return null;
  const s = obtenerSeleccion();
  if (s.faltan.length) { mostrarFaltantes(s.faltan); return null; }
  return s;
}

// Suma al carrito; si ya está el máximo de productos distintos, avisa y devuelve false
function agregarAlCarrito(s) {
  if (Carrito.agregar(s)) return true;
  errorPedido.textContent = 'Tu pedido ya tiene ' + Carrito.MAX_ITEMS + ' productos distintos, que es el máximo. Enviá este pedido y después hacé otro.';
  errorPedido.hidden = false;
  return false;
}

// Pedir ahora: lo agrega al carrito y abre el carrito (el único botón que envía a WhatsApp es el del carrito)
btnPedir.addEventListener('click', function () {
  const s = seleccionCompleta();
  if (!s || !agregarAlCarrito(s)) return;
  cerrarModal();
  abrirCarrito();
});

// Edición de un producto que ya está en el carrito (se abre el mismo modal con sus opciones cargadas)
let edicion = null; // { i: posición del ítem en el carrito } mientras se edita
const btnAgregar = document.getElementById('m-agregar');

function marcar(nombre, valor) {
  const el = contOpc.querySelector('input[name="' + nombre + '"][value="' + valor + '"]');
  if (el) el.checked = true;
}
function precargarSeleccion(item) {
  const p = platoActual;
  if (item.variante && p.variantes) {
    const i = p.variantes.findIndex(function (v) { return v.nombre === item.variante; });
    if (i > -1) { sel.variante = i; marcar('o-var', i); }
  }
  item.elegidas.forEach(function (e) {
    p.elegir.forEach(function (g, gi) {
      if (g.titulo !== e.titulo) return;
      const oi = g.opciones.indexOf(e.opcion);
      if (oi > -1) { sel.elegidas[gi] = oi; marcar('o-el-' + gi, oi); }
    });
  });
  item.cambios.forEach(function (c) {
    const i = p.cambios.findIndex(function (x) { return x.de + ' → ' + x.por === c; });
    if (i > -1) { sel.cambios.push(i); marcar('o-cambio', i); }
  });
  item.quitar.forEach(function (q) {
    const i = p.quitar.indexOf(q);
    if (i > -1) { sel.quitar.push(i); marcar('o-sin', i); }
  });
  sincronizarOpciones();
  actualizarPrecio();
}

// Agregar al pedido (o guardar cambios si se está editando)
btnAgregar.addEventListener('click', function () {
  const s = seleccionCompleta();
  if (!s) return;
  if (edicion) {
    Carrito.reemplazar(edicion.i, s);
    cerrarModal(); // al cerrar vuelve al carrito
    return;
  }
  if (!agregarAlCarrito(s)) return;
  cerrarModal();
  avisarAgregado(s.nombre);
});

// Carga el contenido del modal (con "item" y su posición, en modo edición)
function cargarPlato(plato, item, indice) {
  document.getElementById('m-nombre').textContent = plato.nombre;
  document.getElementById('m-desc').textContent = plato.desc;
  document.getElementById('m-cat').textContent = plato.categoriaNombre;
  platoActual = plato;
  sel = nuevaSeleccion();
  edicion = item ? { i: indice } : null;
  btnAgregar.textContent = item ? 'Guardar cambios' : 'Agregar al pedido';
  btnPedir.hidden = !!item;
  errorPedido.hidden = true;
  dibujarOpciones(plato);
  if (item) precargarSeleccion(item);
  actualizarPrecio();
  videoMostrado = null;
  mostrarMedia(plato, sel.variante === null ? null : plato.variantes[sel.variante]);
  document.querySelector('.hoja').scrollTop = 0;
  actualizarNavPromos(plato, item);
}

// Abre el modal de un plato. Con "item" (y su posición) abre en modo edición.
function abrirPlato(plato, boton, item, indice) {
  cargarPlato(plato, item, indice);
  ultimoBoton = boton;
  modal.classList.add('abierto');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  cerrar.focus();
}
// Lo llama el carrito (botón "Editar")
function editarPlato(item, indice) {
  const plato = PLATOS[item.id];
  if (plato) abrirPlato(plato, null, item, indice);
}

// Ver plato
carta.addEventListener('click', function (e) {
  const clic = e.target.closest('.ver, .foto');
  if (!clic) return;
  const plato = PLATOS[clic.dataset.id];
  if (plato) abrirPlato(plato, clic.closest('.plato').querySelector('.ver'));
});

function cerrarModal() {
  modal.classList.remove('abierto');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  if (ultimoBoton) ultimoBoton.focus();
  // Se vacía la zona de media una vez terminada la animación de cierre (también frena videos)
  setTimeout(function () {
    if (modal.classList.contains('abierto')) return;
    const v = zonaMedia.querySelector('video');
    if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
    zonaMedia.innerHTML = '';
    videoMostrado = null;
  }, 300);
  // Si se estaba editando un producto del carrito, se vuelve al carrito
  if (edicion) { edicion = null; abrirCarrito(); }
}
cerrar.addEventListener('click', cerrarModal);
modal.addEventListener('click', function (e) { if (e.target === modal) cerrarModal(); });
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && modal.classList.contains('abierto')) cerrarModal();
});

// ---------- Promos dentro del modal: imagen (sin video) y navegación entre promos ----------
function mostrarImagenPromo(plato) {
  zonaMedia.innerHTML =
    '<div class="promo-img"><span class="promo-img-ico" aria-hidden="true">' + ICONOS.promo + '</span>' +
    (plato.img ? '<img src="' + esc(plato.img) + '" alt="' + esc(plato.nombre) + '" data-quitar-si-falla>' : '') + '</div>';
}

const navPromo = document.getElementById('promo-nav');
const cajaMedia = document.querySelector('.media-caja');
let navPromoActiva = false;

// Muestra las flechas y el contador solo si el modal se abrió desde una promo (no al editar desde el carrito)
function actualizarNavPromos(plato, item) {
  navPromoActiva = !item && plato.categoria === 'promos' && PROMOS.length > 1;
  navPromo.hidden = !navPromoActiva;
  cajaMedia.classList.toggle('es-promo', navPromoActiva);
  if (navPromoActiva) document.getElementById('pn-cuenta').textContent = (PROMOS.indexOf(plato) + 1) + ' / ' + PROMOS.length;
}
function irAPromo(delta) {
  if (!navPromoActiva) return;
  const i = PROMOS.indexOf(platoActual);
  cargarPlato(PROMOS[(i + delta + PROMOS.length) % PROMOS.length]);
}
document.getElementById('pn-prev').addEventListener('click', function () { irAPromo(-1); });
document.getElementById('pn-next').addEventListener('click', function () { irAPromo(1); });
document.addEventListener('keydown', function (e) {
  if (!modal.classList.contains('abierto')) return;
  if (e.key === 'ArrowLeft') irAPromo(-1);
  if (e.key === 'ArrowRight') irAPromo(1);
});
// Deslizar con el dedo sobre la imagen
let toque = null;
cajaMedia.addEventListener('pointerdown', function (e) { toque = { x: e.clientX, y: e.clientY }; });
cajaMedia.addEventListener('pointerup', function (e) {
  if (!toque || !navPromoActiva) { toque = null; return; }
  const dx = e.clientX - toque.x, dy = e.clientY - toque.y;
  toque = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) irAPromo(dx < 0 ? 1 : -1);
});
cajaMedia.addEventListener('pointercancel', function () { toque = null; });

// Las imágenes que no existen se sacan (sin usar atributos "onerror" dentro del HTML, que la política de seguridad no permite)
document.addEventListener('error', function (e) {
  const t = e.target;
  if (t && t.tagName === 'IMG' && t.hasAttribute('data-quitar-si-falla')) t.remove();
}, true);
