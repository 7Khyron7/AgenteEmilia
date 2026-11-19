(()=>{
'use strict';
let installPrompt=null;const status=document.getElementById('web-status'), help=document.getElementById('install-help'), button=document.getElementById('install-btn');
const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
function showStatus(text){status.textContent=text;}
if(standalone())button.textContent='Ayuda de instalación';
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;button.textContent='Instalar Agencia 005';});
window.addEventListener('appinstalled',()=>{installPrompt=null;button.textContent='Ayuda de instalación';help.open=false;});
button.addEventListener('click',async()=>{if(installPrompt){const prompt=installPrompt;installPrompt=null;try{await prompt.prompt();await prompt.userChoice;}catch(e){help.open=true;}button.textContent='Instalar / agregar al inicio';}else{help.open=!help.open;if(help.open)help.scrollIntoView({block:'nearest'});}});
function network(){if(!navigator.onLine)showStatus('Sin conexión · usando los recursos guardados, si están disponibles.');else if(navigator.serviceWorker?.controller)showStatus('En línea · aplicación disponible sin conexión.');else showStatus('En línea · preparando recursos para jugar sin Internet.');}
window.addEventListener('online',network);window.addEventListener('offline',network);
if('serviceWorker' in navigator&&window.isSecureContext){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{showStatus(navigator.onLine?'Recursos guardados · puedes jugar sin conexión.':'Sin conexión · recursos guardados.');}).catch(()=>showStatus('Juego disponible en línea · no se pudo preparar el modo sin conexión.'));}else{showStatus('Modo local · la instalación y el modo sin conexión requieren un sitio HTTPS.');}
})();
