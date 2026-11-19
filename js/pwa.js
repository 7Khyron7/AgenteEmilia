// Instalación PWA y estado sin conexión (vive dentro del diálogo de Ajustes).
(() => {
  'use strict';
  let installPrompt = null;
  const status = document.getElementById('web-status'), help = document.getElementById('install-help'), button = document.getElementById('install-btn');
  if (!status || !button) return;
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const show = (t) => { status.textContent = t; };
  if (standalone()) button.textContent = 'Ayuda de instalación';
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; button.textContent = 'Instalar Agencia 005'; });
  window.addEventListener('appinstalled', () => { installPrompt = null; button.textContent = 'Ayuda de instalación'; help.open = false; });
  button.addEventListener('click', async () => {
    if (installPrompt) {
      const p = installPrompt; installPrompt = null;
      try { await p.prompt(); await p.userChoice; } catch (e) { help.open = true; }
      button.textContent = 'Instalar / agregar al inicio';
    } else { help.open = !help.open; }
  });
  function network() {
    if (!navigator.onLine) show('Sin conexión · usando los recursos guardados.');
    else if (navigator.serviceWorker?.controller) show('En línea · la aplicación ya funciona sin conexión.');
    else show('En línea · preparando recursos para jugar sin Internet.');
  }
  window.addEventListener('online', network); window.addEventListener('offline', network);
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('./sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(() => show(navigator.onLine ? 'Recursos guardados · puedes jugar sin conexión.' : 'Sin conexión · recursos guardados.'))
      .catch(() => show('Juego disponible en línea · no se pudo preparar el modo sin conexión.'));
  } else {
    show('Modo local · la instalación y el modo sin conexión requieren un sitio HTTPS.');
  }
})();
