// Pantalla del carrito: botón fijo con burbuja, panel "Tu pedido" y aviso de "agregado".
// Depende de: Carrito (carrito.js), precio() (funciones.js), enviarWhatsApp() (whatsapp.js), MESA (mesa.js).

const fab = document.getElementById('cart-fab');
const burbuja = document.getElementById('cart-burbuja');
const panel = document.getElementById('carrito');
const cLista = document.getElementById('c-lista');
const cVacio = document.getElementById('c-vacio');
const cPie = document.getElementById('c-pie');
const cTotal = document.getElementById('c-total');
const cMesa = document.getElementById('c-mesa');
const aviso = document.getElementById('toast');
let temporizadorAviso = null;
const cPago = document.getElementById('c-pago');
const cTransf = document.getElementById('c-transf');
const cErrorPago = document.getElementById('c-error-pago');
const avisoPago = document.getElementById('pago-aviso');
let formaPago = null; // 'efectivo' | 'transferencia'

// Retiro / delivery
const cEntrega = document.getElementById('c-entrega');
const cEnvio = document.getElementById('c-datos-envio');
const cEnvioResumen = document.getElementById('c-envio-resumen');
const dModal = document.getElementById('delivery');
const dForm = document.getElementById('d-form');
const CAMPOS_ENVIO = ['nombre', 'apellido', 'direccion'];
let entrega = null;        // { tipo: 'retiro' } | { tipo: 'delivery', nombre, apellido, direccion, barrio, ciudad }
let entregaPrevia = null;  // para volver atrás si se cancela el formulario

document.getElementById('c-alias').textContent = NEGOCIO.pago.alias;
document.getElementById('c-titular').textContent = NEGOCIO.pago.titular;

if (MESA) { cMesa.textContent = 'Mesa ' + MESA; cMesa.hidden = false; }

function pintarBoton() {
  const n = Carrito.cantidad();
  burbuja.textContent = n > 99 ? '99+' : String(n);
  burbuja.hidden = n === 0;
  fab.setAttribute('aria-label', n ? 'Ver mi pedido (' + n + ')' : 'Ver mi pedido');
}

function pintarPanel() {
  const items = Carrito.lista();
  cVacio.hidden = items.length > 0;
  cPago.hidden = items.length === 0;
  cEntrega.hidden = items.length === 0 || !!MESA; // con QR de mesa no se pregunta
  cPie.hidden = items.length === 0;
  cLista.innerHTML = items.map(function (it, i) {
    const det = lineasDetalle(it).map(function (d) { return '<li>' + d + '</li>'; }).join('');
    const pl = PLATOS[it.id];
    const editable = pl && (pl.variantes || pl.elegir.length || pl.cambios.length || pl.quitar.length);
    const menos = it.cantidad === 1
      ? '<button type="button" class="c-btn c-borrar" data-i="' + i + '" data-d="-1" aria-label="Quitar ' + it.nombre + '"><svg viewBox="0 0 24 24"><path d="M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg></button>'
      : '<button type="button" class="c-btn" data-i="' + i + '" data-d="-1" aria-label="Menos ' + it.nombre + '"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button>';
    return '<li class="c-item">' +
      '<div class="c-info"><strong>' + it.nombre + '</strong><span class="c-cat">' + it.categoria + '</span>' +
        (det ? '<ul class="c-det">' + det + '</ul>' : '') +
        (editable ? '<button type="button" class="c-editar" data-i="' + i + '">Editar</button>' : '') + '</div>' +
      '<div class="c-der"><span class="c-precio">' + precio(it.precio * it.cantidad) + '</span>' +
        '<div class="c-cant">' + menos + '<span class="c-n">' + it.cantidad + '</span>' +
        '<button type="button" class="c-btn" data-i="' + i + '" data-d="1"' + (it.cantidad >= Carrito.MAX ? ' disabled' : '') + ' aria-label="Más ' + it.nombre + '"><svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg></button>' +
        '</div></div></li>';
  }).join('');
  pintarTotales();
}

Carrito.alCambiar(function () { pintarBoton(); pintarPanel(); });
pintarBoton();
pintarPanel();

// Abrir / cerrar el panel
function abrirCarrito() {
  panel.classList.add('abierto');
  panel.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  document.getElementById('c-cerrar').focus();
}
function cerrarCarrito() {
  panel.classList.remove('abierto');
  panel.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  fab.focus();
}
fab.addEventListener('click', abrirCarrito);
document.getElementById('c-cerrar').addEventListener('click', cerrarCarrito);
panel.addEventListener('click', function (e) { if (e.target === panel) cerrarCarrito(); });
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  if (dModal.classList.contains('abierto')) cancelarDelivery();
  else if (panel.classList.contains('abierto')) cerrarCarrito();
});

// + y − (con 1 unidad el − elimina el producto)
cLista.addEventListener('click', function (e) {
  const ed = e.target.closest('.c-editar');
  if (ed) {
    const i = Number(ed.dataset.i);
    cerrarCarrito();
    editarPlato(Carrito.lista()[i], i);
    return;
  }
  const b = e.target.closest('.c-btn');
  if (!b) return;
  Carrito.cambiarCantidad(Number(b.dataset.i), Number(b.dataset.d));
});
// Forma de pago
cPago.addEventListener('change', function (e) {
  if (e.target.name !== 'o-pago') return;
  formaPago = e.target.value;
  cTransf.hidden = formaPago !== 'transferencia';
  cErrorPago.hidden = true;
  cPago.classList.remove('falta');
});

// Copiar alias / monto (el monto se copia sin puntos ni símbolo, para pegarlo directo en la app del banco)
function copiarTexto(texto, boton) {
  function listo() {
    const antes = boton.textContent;
    boton.textContent = '¡Copiado!';
    setTimeout(function () { boton.textContent = antes; }, 1500);
  }
  function respaldo() {
    const t = document.createElement('textarea');
    t.value = texto;
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.appendChild(t);
    t.select();
    try { document.execCommand('copy'); listo(); } catch (e) {}
    t.remove();
  }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(listo, respaldo);
  else respaldo();
}
document.getElementById('c-copiar-alias').addEventListener('click', function (e) { copiarTexto(NEGOCIO.pago.alias, e.currentTarget); });
document.getElementById('c-copiar-monto').addEventListener('click', function (e) { copiarTexto(String(totalFinal()), e.currentTarget); });

// ---------- Retiro / delivery ----------
function limpiarTexto(v) { return String(v).replace(/\s+/g, ' ').trim().slice(0, 80); }

// Costo de envío (solo si es delivery y no hay mesa) y total final
function costoEnvio() {
  return !MESA && entrega && entrega.tipo === 'delivery' ? entrega.precioEnvio : 0;
}
function totalFinal() { return Carrito.total() + costoEnvio(); }
function pintarTotales() {
  const hayEnvio = !MESA && entrega && entrega.tipo === 'delivery';
  document.getElementById('c-envio-linea').hidden = !hayEnvio;
  document.getElementById('c-envio-precio').textContent = precio(costoEnvio());
  cTotal.textContent = precio(totalFinal());
  document.getElementById('c-monto').textContent = precio(totalFinal()); // monto a transferir
}

function pintarEntrega() {
  const d = entrega && entrega.tipo === 'delivery';
  cEnvio.hidden = !d;
  if (d) cEnvioResumen.textContent = 'Delivery a ' + entrega.nombre + ' ' + entrega.apellido + ' · ' + entrega.direccion + ', ' + entrega.barrio + ', ' + entrega.ciudad + ' · Envío ' + precio(entrega.precioEnvio);
  pintarTotales();
}
function marcarRadiosEntrega() {
  cEntrega.querySelectorAll('input[name="o-entrega"]').forEach(function (i) { i.checked = !!entrega && i.value === entrega.tipo; });
}

// Ciudad -> lista de barrios (ENVIO en carta.js)
const dCiudades = document.getElementById('d-ciudades');
const dBarrio = document.getElementById('d-barrio');
const dCosto = document.getElementById('d-costo');
dCiudades.innerHTML = Object.keys(ENVIO).map(function (c) {
  return '<label class="chip"><input type="radio" name="d-ciudad" value="' + c + '"><span>' + c + '</span></label>';
}).join('');
function ciudadElegida() {
  const c = dForm.querySelector('input[name="d-ciudad"]:checked');
  return c ? c.value : '';
}
function actualizarCostoBarrio() {
  const ciudad = ciudadElegida();
  const i = dBarrio.value;
  const b = ciudad && i !== '' && ENVIO[ciudad] ? ENVIO[ciudad][Number(i)] : null;
  dCosto.hidden = !b;
  if (b) dCosto.textContent = 'Costo de envío: ' + precio(b.precio);
}
function llenarBarrios(ciudad, elegido) {
  const lista = (ciudad && ENVIO[ciudad]) || [];
  dBarrio.innerHTML = '<option value="">' + (ciudad ? 'Elegí tu barrio' : 'Elegí primero la ciudad') + '</option>' +
    lista.map(function (b, i) { return '<option value="' + i + '">' + b.barrio + ' · ' + precio(b.precio) + '</option>'; }).join('');
  dBarrio.disabled = !ciudad;
  dBarrio.value = elegido === undefined ? '' : String(elegido);
  actualizarCostoBarrio();
}
dForm.addEventListener('change', function (e) {
  if (e.target.name === 'd-ciudad') {
    llenarBarrios(e.target.value);
    document.getElementById('d-campo-ciudad').classList.remove('mal');
  } else if (e.target.id === 'd-barrio') {
    actualizarCostoBarrio();
    dBarrio.closest('.d-campo').classList.remove('mal');
  }
});

function abrirDelivery() {
  const d = entrega && entrega.tipo === 'delivery' && ENVIO[entrega.ciudad] ? entrega : null;
  CAMPOS_ENVIO.forEach(function (k) {
    const inp = document.getElementById('d-' + k);
    inp.value = d ? d[k] : '';
    inp.closest('.d-campo').classList.remove('mal');
  });
  dForm.querySelectorAll('input[name="d-ciudad"]').forEach(function (r) { r.checked = !!d && r.value === d.ciudad; });
  const idx = d ? ENVIO[d.ciudad].findIndex(function (b) { return b.barrio === d.barrio; }) : -1;
  llenarBarrios(d ? d.ciudad : '', idx > -1 ? idx : undefined);
  document.getElementById('d-campo-ciudad').classList.remove('mal');
  dBarrio.closest('.d-campo').classList.remove('mal');
  dModal.classList.add('abierto');
  dModal.setAttribute('aria-hidden', 'false');
  document.getElementById('d-nombre').focus();
}
function cerrarDelivery() {
  dModal.classList.remove('abierto');
  dModal.setAttribute('aria-hidden', 'true');
}
function cancelarDelivery() {
  cerrarDelivery();
  entrega = entregaPrevia;     // vuelve a lo que había antes de tocar "Delivery"
  marcarRadiosEntrega();
  pintarEntrega();
}

cEntrega.addEventListener('change', function (e) {
  if (e.target.name !== 'o-entrega') return;
  cEntrega.classList.remove('falta');
  cErrorPago.hidden = true;
  if (e.target.value === 'retiro') { entrega = { tipo: 'retiro' }; pintarEntrega(); return; }
  entregaPrevia = entrega;     // delivery: se completa el formulario y recién ahí queda elegido
  abrirDelivery();
});
document.getElementById('c-envio-editar').addEventListener('click', function () {
  entregaPrevia = entrega;
  abrirDelivery();
});
document.getElementById('d-cancelar').addEventListener('click', cancelarDelivery);
dModal.addEventListener('click', function (e) { if (e.target === dModal) cancelarDelivery(); });

// Aceptar: todos los datos son obligatorios
dForm.addEventListener('submit', function (e) {
  e.preventDefault();
  let primero = null;
  const datos = {};
  CAMPOS_ENVIO.forEach(function (k) {
    const inp = document.getElementById('d-' + k);
    datos[k] = limpiarTexto(inp.value);
    const ok = datos[k].length >= 2;
    inp.closest('.d-campo').classList.toggle('mal', !ok);
    if (!ok && !primero) primero = inp;
  });
  const ciudad = ciudadElegida();
  document.getElementById('d-campo-ciudad').classList.toggle('mal', !ciudad);
  if (!ciudad && !primero) primero = dForm.querySelector('input[name="d-ciudad"]');
  const bi = dBarrio.value;
  const barrio = ciudad && bi !== '' && ENVIO[ciudad] ? ENVIO[ciudad][Number(bi)] : null;
  dBarrio.closest('.d-campo').classList.toggle('mal', !barrio);
  if (!barrio && !primero) primero = dBarrio;
  if (primero) { primero.focus(); return; }
  entrega = {
    tipo: 'delivery', nombre: datos.nombre, apellido: datos.apellido, direccion: datos.direccion,
    ciudad: ciudad, barrio: barrio.barrio, precioEnvio: barrio.precio
  };
  cerrarDelivery();
  pintarEntrega();
});

// Enviar: exige elegir cómo recibe el pedido (si no hay mesa) y la forma de pago
document.getElementById('c-enviar').addEventListener('click', function () {
  if (!Carrito.lista().length) return;
  if (!MESA && !entrega) {
    cErrorPago.textContent = 'Elegí si retirás en el local o pedís delivery.';
    cErrorPago.hidden = false;
    cEntrega.classList.add('falta');
    cEntrega.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  if (!formaPago) {
    cErrorPago.textContent = 'Elegí cómo vas a pagar para enviar el pedido.';
    cErrorPago.hidden = false;
    cPago.classList.add('falta');
    cPago.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  enviarWhatsApp(Carrito.lista(), formaPago, MESA ? null : entrega);
  if (formaPago === 'transferencia') {
    avisoPago.classList.add('abierto');
    avisoPago.setAttribute('aria-hidden', 'false');
  }
});
document.getElementById('pago-aviso-ok').addEventListener('click', function () {
  avisoPago.classList.remove('abierto');
  avisoPago.setAttribute('aria-hidden', 'true');
});
document.getElementById('c-vaciar').addEventListener('click', function () {
  if (!window.confirm('¿Querés vaciar todo el pedido?')) return;
  Carrito.vaciar();
  formaPago = null;
  cTransf.hidden = true;
  cPago.querySelectorAll('input').forEach(function (i) { i.checked = false; });
  entrega = null;
  cEntrega.querySelectorAll('input').forEach(function (i) { i.checked = false; });
  pintarEntrega();
});

// Aviso flotante (también lo usan las promos)
function mostrarToast(texto) {
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(function () { aviso.hidden = true; }, 2600);
}
// "Agregado al pedido" + la burbuja del botón rebota
function avisarAgregado(nombre) {
  mostrarToast('✓ ' + nombre + ' agregado al pedido');
  fab.classList.remove('rebote');
  void fab.offsetWidth; // reinicia la animación
  fab.classList.add('rebote');
}
