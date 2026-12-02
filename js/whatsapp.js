// Armado y envío del pedido por WhatsApp.
// Depende de: NEGOCIO (carta.js), MESA (mesa.js), lineasDetalle() (carrito.js) y precio() (funciones.js).
// Los ítems tienen la forma de Carrito (o de obtenerSeleccion() + "cantidad").
// El precio aparece solo en el total.

const PAGOS = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia / Mercado Pago (envío el comprobante en este chat)'
};

// Deja solo texto simple: sin saltos de línea ni los símbolos con los que WhatsApp da formato (* _ ~ `)
function plano(t) { return String(t).replace(/[\u0000-\u001f\u007f*_~`]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80); }

function armarMensaje(items, mesa, pago, entrega) {
  const L = [];
  L.push('*Pedido · ' + NEGOCIO.nombre + '*');

  // Entrega: la mesa solo aparece si el cliente entró desde un QR de mesa
  const delivery = !mesa && !!entrega && entrega.tipo === 'delivery';
  if (mesa) L.push('Mesa: ' + mesa);
  else if (entrega && entrega.tipo === 'retiro') L.push('Entrega: Retiro en el local');
  else if (delivery) {
    entrega = {
      tipo: 'delivery', nombre: plano(entrega.nombre), apellido: plano(entrega.apellido), direccion: plano(entrega.direccion),
      ciudad: plano(entrega.ciudad), barrio: plano(entrega.barrio),
      precioEnvio: entrega.precioEnvio === null ? null : (Number(entrega.precioEnvio) || 0)
    };
    L.push('Entrega: Delivery');
    L.push('   - Nombre: ' + entrega.nombre + ' ' + entrega.apellido);
    L.push('   - Dirección: ' + entrega.direccion);
    L.push('   - Ciudad: ' + entrega.ciudad);
    L.push('   - Barrio: ' + entrega.barrio);
  }
  if (pago && PAGOS[pago]) L.push('Pago: ' + PAGOS[pago]);
  L.push('');

  // Productos. Con delivery se muestra el precio de cada uno (para que se entienda el total); sin delivery, solo el total
  let total = 0;
  items.forEach(function (it) {
    const cant = it.cantidad || 1;
    const subtotal = it.precio * cant;
    total += subtotal;
    L.push(cant + 'x *' + it.nombre + '* (' + it.categoria + ')');
    lineasDetalle(it).forEach(function (d) { L.push('   - ' + d); });
    if (delivery) L.push('   Precio: ' + (cant > 1 ? cant + ' x ' + precio(it.precio) + ' = ' : '') + precio(subtotal));
    L.push('');
  });

  if (delivery) {
    // Costo de envío aparte y, al final, el total. Si el envío es "A confirmar" no se suma al total
    const aConfirmar = entrega.precioEnvio === null;
    L.push('──────────────');
    L.push('Envío: ' + (aConfirmar ? 'A confirmar' : precio(entrega.precioEnvio)));
    if (!aConfirmar) total += entrega.precioEnvio;
    L.push('*Total' + (aConfirmar ? ' (sin envío)' : '') + ': ' + precio(total) + '*');
  } else {
    L.push('*Total: ' + precio(total) + '*');
  }
  return L.join('\n');
}

function enviarWhatsApp(items, pago, entrega) {
  if (!/^\d{8,15}$/.test(NEGOCIO.whatsapp)) { window.alert('El número de WhatsApp del local no está bien configurado.'); return; }
  const url = 'https://wa.me/' + NEGOCIO.whatsapp + '?text=' + encodeURIComponent(armarMensaje(items, MESA, pago, entrega));
  // Los enlaces muy largos fallan en algunos celulares. El carrito ya limita los ítems, esto es una red de seguridad.
  if (url.length > 7500) {
    window.alert('El pedido es demasiado largo para enviarlo de una sola vez. Sacá algunos productos o hacelo en dos pedidos.');
    return;
  }
  // Se abre con un enlace "noopener noreferrer": la pestaña nueva no puede acceder a esta página
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
}
