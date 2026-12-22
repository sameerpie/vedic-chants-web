{
// Installable app: register the offline service worker and offer an Install button
// where the browser supports it. Both quietly do nothing inside the Claude page.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')){
  try { navigator.serviceWorker?.register('sw.js').catch(() => {}); } catch {}
}
const btn = document.getElementById('install');
let ask = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; btn.hidden = false; });
addEventListener('appinstalled', () => { btn.hidden = true; ask = null; });
btn.addEventListener('click', async () => {
  if (!ask) return;
  ask.prompt(); try { await ask.userChoice; } catch {}
  ask = null; btn.hidden = true;
});
}
