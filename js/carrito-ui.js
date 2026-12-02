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
    const det = lineasDetalle(it).map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('');
    const pl = PLATOS[it.id];
    const editable = pl && (pl.variantes || pl.elegir.length || pl.cambios.length || pl.quitar.length);
    const menos = it.cantidad === 1
      ? '<button type="button" class="c-btn c-borrar" data-i="' + i + '" data-d="-1" aria-label="Quitar ' + esc(it.nombre) + '"><svg viewBox="0 0 24 24"><path d="M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg></button>'
      : '<button type="button" class="c-btn" data-i="' + i + '" data-d="-1" aria-label="Menos ' + esc(it.nombre) + '"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button>';
    return '<li class="c-item">' +
      '<div class="c-info"><strong>' + esc(it.nombre) + '</strong><span class="c-cat">' + esc(it.categoria) + '</span>' +
        (det ? '<ul class="c-det">' + det + '</ul>' : '') +
        (editable ? '<button type="button" class="c-editar" data-i="' + i + '">Editar</button>' : '') + '</div>' +
      '<div class="c-der"><span class="c-precio">' + precio(it.precio * it.cantidad) + '</span>' +
        '<div class="c-cant">' + menos + '<span class="c-n">' + it.cantidad + '</span>' +
        '<button type="button" class="c-btn" data-i="' + i + '" data-d="1"' + (it.cantidad >= Carrito.MAX ? ' disabled' : '') + ' aria-label="Más ' + esc(it.nombre) + '"><svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg></button>' +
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
function limpiarTexto(v) { return String(v).normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80); }

// Qué se puede escribir en cada dato del delivery. Lo que no corresponde se borra mientras se escribe,
// y al aceptar se vuelve a validar. Así no entran símbolos raros, saltos de línea ni el formato de WhatsApp (* _ ~ `).
let LET = '\\p{L}\\p{M}', NUM = '\\p{N}', UFLAG = 'u';
try { new RegExp('\\p{L}', 'u'); } catch (e) { LET = 'A-Za-zÀ-ÖØ-öø-ÿ'; NUM = '0-9'; UFLAG = ''; } // navegadores muy viejos
const REGLAS = {
  nombre: {
    filtro: new RegExp("[^" + LET + " .'’-]", 'g' + UFLAG),
    valido: new RegExp("^[" + LET + "][" + LET + " .'’-]{1,39}$", UFLAG),
    msg: 'Usá solo letras (2 a 40).'
  },
  apellido: {
    filtro: new RegExp("[^" + LET + " .'’-]", 'g' + UFLAG),
    valido: new RegExp("^[" + LET + "][" + LET + " .'’-]{1,39}$", UFLAG),
    msg: 'Usá solo letras (2 a 40).'
  },
  direccion: {
    filtro: new RegExp("[^" + LET + NUM + " .,'’°#/-]", 'g' + UFLAG),
    // Tiene que haber al menos una letra o un número (así "106 665" es válido, pero "- - -" no)
    valido: new RegExp("^(?=.*[" + LET + NUM + "])[" + LET + NUM + " .,'’°#/-]{3,80}$", UFLAG),
    msg: 'Usá letras y números (se aceptan también . , - / # °). Entre 3 y 80 caracteres.'
  }
};
CAMPOS_ENVIO.forEach(function (k) {
  const inp = document.getElementById('d-' + k);
  inp.addEventListener('input', function () {
    const limpioV = inp.value.replace(REGLAS[k].filtro, '');
    if (limpioV !== inp.value) inp.value = limpioV;
  });
});

// Costo de envío (solo si es delivery y no hay mesa) y total final.
// precioEnvio === null significa "A confirmar" (barrio "Otro"): no se suma al total.
function esDelivery() { return !MESA && !!entrega && entrega.tipo === 'delivery'; }
function envioAConfirmar() { return esDelivery() && entrega.precioEnvio === null; }
function costoEnvio() { return esDelivery() && entrega.precioEnvio !== null ? entrega.precioEnvio : 0; }
function totalFinal() { return Carrito.total() + costoEnvio(); }
function textoEnvio(p) { return p === null ? 'A confirmar' : precio(p); }
function pintarTotales() {
  document.getElementById('c-envio-linea').hidden = !esDelivery();
  document.getElementById('c-envio-precio').textContent = esDelivery() ? textoEnvio(entrega.precioEnvio) : '';
  document.getElementById('c-total-label').textContent = envioAConfirmar() ? 'Total (sin envío)' : 'Total';
  cTotal.textContent = precio(totalFinal());
  document.getElementById('c-monto').textContent = precio(totalFinal()); // monto a transferir
  document.getElementById('c-monto-nota').hidden = !envioAConfirmar();
}

function pintarEntrega() {
  const d = entrega && entrega.tipo === 'delivery';
  cEnvio.hidden = !d;
  if (d) cEnvioResumen.textContent = 'Delivery a ' + entrega.nombre + ' ' + entrega.apellido + ' · ' + entrega.direccion + ', ' + entrega.barrio + ', ' + entrega.ciudad + ' · Envío ' + textoEnvio(entrega.precioEnvio);
  pintarTotales();
}
function marcarRadiosEntrega() {
  cEntrega.querySelectorAll('input[name="o-entrega"]').forEach(function (i) { i.checked = !!entrega && i.value === entrega.tipo; });
}

// ---------- Ciudad y barrio (el barrio se busca escribiendo) ----------
const dCiudades = document.getElementById('d-ciudades');
const dBarrio = document.getElementById('d-barrio');
const dLista = document.getElementById('d-barrio-lista');
const dCosto = document.getElementById('d-costo');
let barrioSel = null;     // { nombre, precio }  (precio null = "A confirmar")
let opcionesBarrio = [];  // filas que se ven en la lista
let filaActiva = -1;

dCiudades.innerHTML = Object.keys(ENVIO).map(function (c) {
  return '<label class="chip"><input type="radio" name="d-ciudad" value="' + esc(c) + '"><span>' + esc(c) + '</span></label>';
}).join('');

function ciudadElegida() {
  const c = dForm.querySelector('input[name="d-ciudad"]:checked');
  return c ? c.value : '';
}
// La opción "Otro" la maneja esta página (con el precio de la línea "Otro" de la ciudad, o "A confirmar" si no hay): no se repite en la lista
function barriosDe(ciudad) {
  return (ENVIO[ciudad] || []).filter(function (b) { return limpio(b.barrio) !== 'otro'; });
}
function pintarCostoBarrio() {
  dCosto.hidden = !barrioSel;
  if (barrioSel) dCosto.textContent = 'Costo de envío: ' + textoEnvio(barrioSel.precio);
}
function cerrarLista() {
  dLista.hidden = true;
  dBarrio.setAttribute('aria-expanded', 'false');
  dBarrio.removeAttribute('aria-activedescendant');
  filaActiva = -1;
}
function abrirLista() {
  const ciudad = ciudadElegida();
  if (!ciudad || dBarrio.disabled) return;
  // Con un barrio ya elegido se muestra la lista completa; si no, se filtra por lo que se escribió
  const q = barrioSel ? '' : limpio(dBarrio.value.trim());
  const filas = barriosDe(ciudad).filter(function (b) { return !q || limpio(b.barrio).indexOf(q) !== -1; });
  opcionesBarrio = filas.map(function (b) { return { nombre: b.barrio, precio: b.precio, otro: false }; });
  // "Otro": si la ciudad tiene una línea { barrio: 'Otro', precio: ... } en ENVIO se cobra ese precio; si no, queda "A confirmar"
  const lineaOtro = (ENVIO[ciudad] || []).filter(function (b) { return limpio(b.barrio) === 'otro'; })[0];
  opcionesBarrio.push({ nombre: 'Otro (no está en la lista)', precio: lineaOtro ? lineaOtro.precio : null, otro: true });
  const otroPrecio = opcionesBarrio[opcionesBarrio.length - 1].precio;
  let html = '';
  if (!filas.length) html += '<li class="combo-vacio" role="presentation">No existe ese barrio en la lista. Elegí “Otro”' + (otroPrecio === null ? ': el costo del envío se confirma por WhatsApp.' : '.') + '</li>';
  html += opcionesBarrio.map(function (o, i) {
    return '<li role="option" id="d-op-' + i + '" data-i="' + i + '" class="combo-op' + (o.otro ? ' combo-otro' : '') + '" aria-selected="false">' +
      '<span>' + esc(o.nombre) + '</span><b>' + (o.precio === null ? 'A confirmar' : precio(o.precio)) + '</b></li>';
  }).join('');
  dLista.innerHTML = html;
  dLista.hidden = false;
  dLista.scrollTop = 0;
  dBarrio.setAttribute('aria-expanded', 'true');
  posicionarLista();
  filaActiva = -1;
}
// La lista se ubica con coordenadas de pantalla: así no la corta el borde del formulario.
// Se abre hacia abajo; si abajo hay poco lugar (por ejemplo con el teclado del celular), se abre hacia arriba.
function posicionarLista() {
  const r = dBarrio.getBoundingClientRect();
  const vv = window.visualViewport;
  const tope = vv ? vv.offsetTop : 0;
  const fondo = vv ? vv.offsetTop + vv.height : window.innerHeight;
  const abajo = fondo - r.bottom - 8;
  const arriba = r.top - tope - 8;
  const subir = abajo < 200 && arriba > abajo;
  dLista.style.left = r.left + 'px';
  dLista.style.width = r.width + 'px';
  dLista.style.maxHeight = Math.max(110, Math.min(260, subir ? arriba : abajo)) + 'px';
  if (subir) { dLista.style.top = 'auto'; dLista.style.bottom = (window.innerHeight - r.top + 4) + 'px'; }
  else { dLista.style.bottom = 'auto'; dLista.style.top = (r.bottom + 4) + 'px'; }
}
function reposicionar() { if (!dLista.hidden) posicionarLista(); }
window.addEventListener('resize', reposicionar);
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', reposicionar);
  window.visualViewport.addEventListener('scroll', reposicionar);
}
dModal.querySelector('.hoja').addEventListener('scroll', reposicionar, { passive: true });

function resaltar(i) {
  const filas = dLista.querySelectorAll('.combo-op');
  filas.forEach(function (f, n) {
    f.classList.toggle('activa', n === i);
    f.setAttribute('aria-selected', n === i ? 'true' : 'false');
  });
  filaActiva = i;
  if (filas[i]) {
    dBarrio.setAttribute('aria-activedescendant', filas[i].id);
    filas[i].scrollIntoView({ block: 'nearest' });
  }
}
function elegirBarrio(i) {
  const o = opcionesBarrio[i];
  if (!o) return;
  if (o.otro) {
    // Si escribió algo antes de elegir "Otro", ese texto viaja en el pedido para saber cuál es su barrio
    const escrito = barrioSel ? '' : limpiarTexto(dBarrio.value).slice(0, 60);
    barrioSel = { nombre: escrito ? 'Otro: ' + escrito : 'Otro', precio: o.precio };
    dBarrio.value = escrito ? 'Otro: ' + escrito : (o.precio === null ? 'Otro (a confirmar)' : 'Otro');
  } else {
    barrioSel = { nombre: o.nombre, precio: o.precio };
    dBarrio.value = o.nombre;
  }
  cerrarLista();
  pintarCostoBarrio();
  document.getElementById('d-campo-barrio').classList.remove('mal');
}

// Escribir filtra la lista; cualquier cambio de texto anula el barrio elegido antes
dBarrio.addEventListener('input', function () {
  const v = dBarrio.value.replace(REGLAS.direccion.filtro, '');
  if (v !== dBarrio.value) dBarrio.value = v;
  barrioSel = null;
  pintarCostoBarrio();
  abrirLista();
});
dBarrio.addEventListener('focus', abrirLista);
dBarrio.addEventListener('click', function () { if (dLista.hidden) abrirLista(); });
dBarrio.addEventListener('blur', function () { setTimeout(cerrarLista, 150); });
dBarrio.addEventListener('keydown', function (e) {
  if (dLista.hidden) {
    if (e.key === 'ArrowDown') { e.preventDefault(); abrirLista(); }
    return;
  }
  const n = opcionesBarrio.length;
  if (e.key === 'ArrowDown') { e.preventDefault(); resaltar((filaActiva + 1) % n); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); resaltar((filaActiva - 1 + n) % n); }
  else if (e.key === 'Enter') {
    e.preventDefault();
    if (filaActiva > -1) elegirBarrio(filaActiva);
    else if (n === 2 && !opcionesBarrio[0].otro) elegirBarrio(0); // una única coincidencia
  } else if (e.key === 'Escape') { e.stopPropagation(); cerrarLista(); }
});
dLista.addEventListener('mousedown', function (e) { e.preventDefault(); }); // para que el campo no pierda el foco al tocar una fila
dLista.addEventListener('click', function (e) {
  const li = e.target.closest('.combo-op');
  if (li) elegirBarrio(Number(li.dataset.i));
});

// Al cambiar de ciudad se borra el barrio y se habilita el buscador
dForm.addEventListener('change', function (e) {
  if (e.target.name !== 'd-ciudad') return;
  barrioSel = null;
  dBarrio.value = '';
  dBarrio.disabled = false;
  dBarrio.placeholder = 'Escribí para buscar tu barrio';
  pintarCostoBarrio();
  cerrarLista();
  document.getElementById('d-campo-ciudad').classList.remove('mal');
});

function abrirDelivery() {
  const d = entrega && entrega.tipo === 'delivery' && ENVIO[entrega.ciudad] ? entrega : null;
  CAMPOS_ENVIO.forEach(function (k) {
    const inp = document.getElementById('d-' + k);
    inp.value = d ? d[k] : '';
    inp.closest('.d-campo').classList.remove('mal');
  });
  dForm.querySelectorAll('input[name="d-ciudad"]').forEach(function (r) { r.checked = !!d && r.value === d.ciudad; });
  barrioSel = d ? { nombre: d.barrio, precio: d.precioEnvio } : null;
  dBarrio.disabled = !d;
  dBarrio.placeholder = d ? 'Escribí para buscar tu barrio' : 'Elegí primero la ciudad';
  dBarrio.value = d ? d.barrio : '';
  pintarCostoBarrio();
  cerrarLista();
  document.getElementById('d-campo-ciudad').classList.remove('mal');
  document.getElementById('d-campo-barrio').classList.remove('mal');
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
    const ok = REGLAS[k].valido.test(datos[k]);
    inp.closest('.d-campo').querySelector('.d-err').textContent = datos[k] ? REGLAS[k].msg : 'Completá este dato';
    inp.closest('.d-campo').classList.toggle('mal', !ok);
    if (!ok && !primero) primero = inp;
  });
  const ciudad = ciudadElegida();
  document.getElementById('d-campo-ciudad').classList.toggle('mal', !ciudad);
  if (!ciudad && !primero) primero = dForm.querySelector('input[name="d-ciudad"]');
  document.getElementById('d-campo-barrio').classList.toggle('mal', !barrioSel);
  if (!barrioSel && !primero) primero = dBarrio;
  if (primero) { primero.focus(); return; }
  entrega = {
    tipo: 'delivery', nombre: datos.nombre, apellido: datos.apellido, direccion: datos.direccion,
    ciudad: ciudad, barrio: barrioSel.nombre, precioEnvio: barrioSel.precio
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
