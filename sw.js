// Guarda la "carcasa" de la app para que abra rápido; el tiempo y las cámaras siempre van en directo.
// La beta (/beta/) comparte dominio con la final: cada una usa sus propias cachés y solo borra las suyas.
const B = new URL(self.registration.scope).pathname.startsWith('/beta/') ? 'beta-' : '';
const C = B + 'menorca-v43', SHELL = ['./', 'index.html', 'entorno.js', 'cristal.css', 'cristal.js', 'servicios-datos.js', 'servicios.js', 'app.js', 'fichas.js', 'data.js', 'ficha-menorca.js', 'zona-generica.js', 'zona-osm.js', 'buscador.js', 'zonas/leon.json', 'i18n.js', 'iconos.js', 'astro.js', 'tiempo.js', 'plan.js', 'compartir.js', '/lugares.js', 'capas.js', 'collage.js', 'flujo.js', 'noche.js', 'galeria.js', 'viaje.js', 'planes.js', 'agenda.js', 'guia.js', 'about.js', 'estadisticas.js', 'icon.svg', 'manifest.json', 'media/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith(B + 'menorca-') && x !== C && x !== COMP).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// Fotos compartidas desde la galería del móvil (Compartir → Menorca live, solo Android).
// Se guardan un momento en una caché aparte y la app las coloca en el mapa al abrirse.
const COMP = B + 'menorca-compartidas';
async function recibirFotos(req) {
  let n = 0;
  try {
    const fd = await req.formData(), c = await caches.open(COMP);
    for (const k of (await c.keys())) await c.delete(k); // por si quedó alguna de antes
    for (const f of fd.getAll('fotos')) {
      if (!f || typeof f === 'string' || !/^image\//.test(f.type || 'image/')) continue;
      await c.put(`./compartida/${n++}`, new Response(f, { headers: { 'Content-Type': f.type || 'image/jpeg', 'X-Nombre': encodeURIComponent(f.name || 'foto.jpg') } }));
      if (n >= 20) break;
    }
  } catch {}
  return Response.redirect(`./?compartido=${n}`, 303);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  if (e.request.method === 'POST' && u.pathname.endsWith('/compartir-foto')) return e.respondWith(recibirFotos(e.request));
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
