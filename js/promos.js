// Galería de promos: se dibuja a partir de PROMOS (carta.js). Las promos son SOLO imágenes (sin video).
// - Tocar la promo abre el modal (ahí se puede deslizar a la anterior / siguiente sin cerrar).
// - El botón rojo agrega la promo al carrito y abre el carrito; si la promo pide elegir algo
//   (ej: sabor de empanadas) abre el modal para que lo elija.
// - En la pantalla de inicio la galería avanza sola cada 3 segundos (no dentro del modal).
// Depende de: PROMOS y PLATOS (carta.js), Carrito, abrirCarrito(), mostrarToast() (carrito-ui.js), abrirPlato() y precio() (funciones.js).
(function () {
  const sec = document.getElementById('promos');
  const riel = document.getElementById('promos-riel');
  const puntos = document.getElementById('promos-puntos');
  const flIzq = document.getElementById('promos-izq');
  const flDer = document.getElementById('promos-der');
  const buscar = document.getElementById('buscar');
  if (!PROMOS.length) return;

  const INTERVALO_MS = 3000;     // cada cuánto avanza sola
  const PAUSA_TRAS_TOCAR_MS = 8000; // si el cliente toca la galería, espera este tiempo antes de seguir sola

  function necesitaElegir(p) { return !!p.variantes || p.elegir.length > 0; }

  riel.innerHTML = PROMOS.map(function (p) {
    return '<article class="promo" data-id="' + esc(p.id) + '" tabindex="0" role="button" aria-label="Ver promo ' + esc(p.nombre) + '">' +
      '<span class="promo-ico" aria-hidden="true">' + ICONOS.promo + '</span>' +
      (p.img ? '<img src="' + esc(p.img) + '" alt="" loading="lazy" data-quitar-si-falla>' : '') +
      '<div class="promo-txt"><h3>' + esc(p.nombre) + '</h3><p>' + esc(p.desc) + '</p>' +
      '<div class="promo-pie"><strong class="promo-precio">' + (p.variantes ? 'Desde ' : '') + precio(p.precio) + '</strong>' +
      '<button type="button" class="promo-btn" data-id="' + esc(p.id) + '">' + (necesitaElegir(p) ? 'Elegir y pedir' : 'Pedir ahora') + '</button></div></div>' +
      '</article>';
  }).join('');

  puntos.innerHTML = PROMOS.map(function (p, i) {
    return '<button type="button" class="punto" data-i="' + i + '" aria-label="Ir a la promo ' + (i + 1) + '"></button>';
  }).join('');
  const hayVarias = PROMOS.length > 1;
  puntos.hidden = !hayVarias;
  sec.hidden = false;

  // Promo sin opciones obligatorias: va directo al carrito y se abre el carrito
  function agregarDirecto(p) {
    const ok = Carrito.agregar({
      id: p.id, nombre: p.nombre, categoria: p.categoriaNombre, varTitulo: 'Opción', variante: null,
      precio: p.precio, cantidad: 1, elegidas: [], cambios: [], quitar: []
    });
    if (ok) abrirCarrito();
    else mostrarToast('Tu pedido ya tiene ' + Carrito.MAX_ITEMS + ' productos distintos, que es el máximo.');
  }

  riel.addEventListener('click', function (e) {
    const b = e.target.closest('.promo-btn');
    if (b) {
      const p = PLATOS[b.dataset.id];
      if (!p) return;
      if (necesitaElegir(p)) abrirPlato(p, b); else agregarDirecto(p);
      return;
    }
    const tarjeta = e.target.closest('.promo');
    if (tarjeta && PLATOS[tarjeta.dataset.id]) abrirPlato(PLATOS[tarjeta.dataset.id], tarjeta);
  });
  riel.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const tarjeta = e.target.closest('.promo');
    if (!tarjeta || e.target.closest('.promo-btn')) return;
    e.preventDefault();
    abrirPlato(PLATOS[tarjeta.dataset.id], tarjeta);
  });

  // Puntos y flechas según la posición del deslizador
  function actualizar() {
    const ancho = riel.clientWidth || 1;
    const i = Math.round(riel.scrollLeft / ancho);
    puntos.querySelectorAll('.punto').forEach(function (d, n) { d.classList.toggle('activo', n === i); });
    flIzq.hidden = !hayVarias || riel.scrollLeft <= 4;
    flDer.hidden = !hayVarias || riel.scrollLeft >= riel.scrollWidth - ancho - 4;
  }
  let pendiente = false;
  riel.addEventListener('scroll', function () {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(function () { pendiente = false; actualizar(); });
  }, { passive: true });
  window.addEventListener('resize', actualizar);
  window.addEventListener('load', actualizar);
  flIzq.addEventListener('click', function () { riel.scrollBy({ left: -riel.clientWidth, behavior: 'smooth' }); });
  flDer.addEventListener('click', function () { riel.scrollBy({ left: riel.clientWidth, behavior: 'smooth' }); });
  puntos.addEventListener('click', function (e) {
    const d = e.target.closest('.punto');
    if (d) riel.scrollTo({ left: Number(d.dataset.i) * riel.clientWidth, behavior: 'smooth' });
  });
  actualizar();

  // Mientras se busca un producto, la galería se oculta para no ocupar lugar
  buscar.addEventListener('input', function () { sec.hidden = buscar.value.trim() !== ''; });

  // ---------- Avance automático (solo en la pantalla de inicio) ----------
  let ultimaAccion = 0;   // última vez que el cliente tocó la galería
  let encima = false;     // el mouse está arriba de la galería
  let visible = true;     // la galería se ve en pantalla
  const sinMovimiento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  ['pointerdown', 'touchstart', 'wheel', 'keydown', 'focusin'].forEach(function (ev) {
    sec.addEventListener(ev, function () { ultimaAccion = Date.now(); }, { passive: true });
  });
  sec.addEventListener('mouseenter', function () { encima = true; });
  sec.addEventListener('mouseleave', function () { encima = false; ultimaAccion = Date.now(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(sec);
  }

  function avanzar() {
    if (document.hidden || !visible || encima || sec.hidden) return;
    if (document.querySelector('.modal.abierto')) return; // con el modal, el carrito o el formulario abiertos no se mueve
    if (Date.now() - ultimaAccion < PAUSA_TRAS_TOCAR_MS) return;
    const ancho = riel.clientWidth || 1;
    const i = Math.round(riel.scrollLeft / ancho);
    riel.scrollTo({ left: ((i + 1) % PROMOS.length) * ancho, behavior: 'smooth' });
  }
  if (hayVarias && !sinMovimiento) setInterval(avanzar, INTERVALO_MS);
})();
