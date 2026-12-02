// Protección contra "clickjacking": si alguien intenta mostrar esta página dentro de otra (iframe),
// se oculta y se intenta abrirla en la ventana principal.
// (GitHub Pages no permite configurar el encabezado X-Frame-Options, por eso se hace acá.)
(function () {
  try {
    if (window.top !== window.self) {
      document.documentElement.style.display = 'none';
      window.top.location = window.self.location;
    }
  } catch (e) {
    document.documentElement.style.display = 'none';
  }
})();
