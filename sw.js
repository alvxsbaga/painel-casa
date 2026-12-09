/* Painel Casa: guarda o app no aparelho para funcionar sem internet. */
const VERSAO = 'f82e7d03';
const CACHE = 'painel-casa-' + VERSAO;
const ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './icone-180.png', './icone-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n.startsWith('painel-casa-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const pagina = req.mode === 'navigate' || /\/(index\.html)?$/.test(new URL(req.url).pathname);
  if (pagina) {
    // rede primeiro (para as atualizações chegarem), mas sem esperar mais de 3 s; sem internet, usa a cópia guardada
    const daRede = fetch(req).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put('./index.html', c)); }
      return r;
    });
    const guardada = () => caches.match('./index.html');
    const limite = new Promise(ok => setTimeout(ok, 3000)).then(guardada);
    e.respondWith(Promise.race([daRede.catch(guardada), limite]).then(r => r || daRede).catch(guardada));
    return;
  }
  e.respondWith(caches.match(req).then(m => m || fetch(req)));
});
