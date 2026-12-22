{
// Installable app: register the offline service worker and show an Install button.
// Where the browser offers its own install prompt we use it; otherwise the button
// shows the steps for that browser (iPhone Safari, Android before Chrome is ready,
// Safari on Mac). Nothing shows inside the Claude page or once installed.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')){
  try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch {}
}
const btn = document.getElementById('install'), dlg = document.getElementById('howto'), steps = document.getElementById('howtoSteps');
const ua = navigator.userAgent;
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let framed = false; try { framed = window.top !== window; } catch { framed = true; }
const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const android = /Android/.test(ua);
const macSafari = /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua) && !ios;
const firefox = /Firefox|FxiOS/.test(ua);
let ask = null;

function howto(){
  let list;
  if (ios) list = ['Tap the <b>Share</b> button (the square with an arrow) in Safari or Chrome.', 'Scroll down and tap <b>Add to Home Screen</b>.', 'Tap <b>Add</b>.'];
  else if (android && firefox) list = ['Tap the <b>⋮</b> menu.', 'Tap <b>Install</b> or <b>Add to Home screen</b>.'];
  else if (android) list = ['Tap the <b>⋮</b> menu at the top right of Chrome and look for <b>Install app</b> or <b>Add to Home screen</b>.', 'If it isn\'t there, tap <b>Share…</b> in that menu, then <b>Add to Home screen</b> (you may need to scroll the share options).', 'Or keep reading for a minute and tap <b>Install app</b> here again: once Chrome allows it, this button installs directly.'];
  else if (macSafari) list = ['In the Safari menu bar, open <b>File</b>.', 'Choose <b>Add to Dock</b>.', 'Click <b>Add</b>.'];
  else list = ['Click the install icon at the right end of the address bar, or open the browser menu.', 'Choose <b>Install Vedic Chants</b>.'];
  steps.innerHTML = list.map(s => `<li>${s}</li>`).join('');
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
}

if (!standalone && !framed){
  // Show the button right away on phones and Safari; desktop Chrome/Edge show it when ready.
  if (ios || android || macSafari) btn.hidden = false;
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); ask = e; btn.hidden = false;
    // if the steps are open, swap them for a one-tap install
    if (dlg.open){ steps.innerHTML = '<li>Your browser is ready. Tap <b>Install now</b>.</li>'; dlg.querySelector('form button').textContent = 'Install now'; dlg.dataset.install = '1'; }
  });
  dlg.addEventListener('close', async () => {
    if (dlg.dataset.install && ask){ delete dlg.dataset.install; dlg.querySelector('form button').textContent = 'Got it'; ask.prompt(); try { await ask.userChoice; } catch {} ask = null; }
  });
  addEventListener('appinstalled', () => { btn.hidden = true; ask = null; });
  btn.addEventListener('click', async () => {
    if (!ask) return howto();
    ask.prompt(); try { await ask.userChoice; } catch {}
    ask = null;
  });
}
}
