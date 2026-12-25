// «Mi Menorca en vídeo»: con las fotos que has puesto en el mapa crea
//  - un vídeo de 15 s para historias (1080×1920): logo y mapa → tus fotos con su sitio en el mapa → collage final
//  - un collage en imagen con el mapa, todas las ubicaciones y las fotos.
// Todo se hace en el móvil (canvas + MediaRecorder); no se sube nada.
// El contorno de la isla se dibuja con el Camí de Cavalls (lugares.js), que da la vuelta a la costa.
{
const A = window.APP, t = A.t, LG = FICHA.lugares;
const W = 720, H = 1280, ESC = 1.5, FPS = 30, DUR = 15; // se dibuja a 720×1280 y se escala a 1080×1920
const TQ = '#3fd8cb', NAR = '#ff7a59';
const [[lat0, lon0], [lat1, lon1]] = FICHA.dibujo, BOX = { lat0, lat1, lon0, lon1 };
const ASP = ((BOX.lon1 - BOX.lon0) * Math.cos(FICHA.centro[0] * Math.PI / 180)) / (BOX.lat1 - BOX.lat0); // ancho / alto real
const ease = x => x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3);
const tramo = (x, a, b) => ease((x - a) / (b - a));

/* --- mapa --- */
const proy = (r, lat, lon) => [r.x + (lon - BOX.lon0) / (BOX.lon1 - BOX.lon0) * r.w, r.y + (BOX.lat1 - lat) / (BOX.lat1 - BOX.lat0) * r.h];
function mapa(g, r, fotos, o = {}) {
  const lineas = (LG && LG.cami) || [], hasta = o.dibujo ?? 1;
  g.save(); g.lineJoin = g.lineCap = 'round';
  // Costa: primero un halo y después la línea
  for (const [ancho, col] of [[r.w / 55, 'rgba(63,216,203,.16)'], [r.w / 220, TQ]]) {
    g.strokeStyle = col; g.lineWidth = ancho;
    lineas.forEach((e, i) => {
      const f = Math.min(1, Math.max(0, hasta * lineas.length - i)); if (f <= 0) return;
      const n = Math.max(2, Math.ceil(e.l.length * f)); g.beginPath();
      e.l.slice(0, n).forEach((p, k) => { const [x, y] = proy(r, p[0], p[1]); k ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
    });
  }
  // Pines de las fotos
  fotos.forEach((f, i) => {
    const s = o.pines == null ? 1 : tramo(o.pines * fotos.length - i, 0, 1); if (s <= 0) return;
    const [x, y] = proy(r, f.lat, f.lon), on = o.activa === i, rad = (on ? r.w / 38 : r.w / 70) * s;
    if (on) { g.fillStyle = 'rgba(255,122,89,.3)'; g.beginPath(); g.arc(x, y, rad * (1.8 + .4 * Math.sin((o.t || 0) * 6)), 0, 7); g.fill(); }
    g.fillStyle = on ? NAR : '#ffb199'; g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, r.w / 260);
    g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); g.stroke();
  });
  g.restore();
}
function marca(g, x, y, px, centro) {
  g.save(); g.textBaseline = 'top'; g.font = `800 ${px}px Syne, sans-serif`;
  const a = g.measureText('Menorca ').width, w = a + g.measureText('live').width, x0 = centro ? x - w / 2 : x;
  g.fillStyle = '#fff'; g.fillText('Menorca', x0, y); g.fillStyle = TQ; g.fillText('live', x0 + a, y); g.restore();
}
function fondo(g) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#062a36'); gr.addColorStop(1, '#03141b'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
function texto(g, s, x, y, px, peso = 700, col = '#fff', max = W - 80) {
  g.save(); g.textBaseline = 'top'; let p = px; do { g.font = `${peso} ${p}px Inter, sans-serif`; p -= 2; } while (g.measureText(s).width > max && p > 14);
  if (x === 'c') x = (W - g.measureText(s).width) / 2;
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8; g.fillStyle = col; g.fillText(s, x, y); g.restore();
}
const rMapa = (cx, y, w) => ({ x: cx - w / 2, y, w, h: w / ASP });

/* --- ubicación de cada foto: el sitio conocido más cercano (mirador, playa, faro, monumento) o el pueblo --- */
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 111 * Math.cos(a.lat * Math.PI / 180));
let SITIOS;
function sitios() {
  if (SITIOS) return SITIOS;
  const l = [], add = (arr, k) => (arr || []).forEach(p => p && p.lat != null && (p[k] || p.nombre) && l.push({ n: p[k] || p.nombre, lat: +p.lat, lon: +p.lon }));
  add(FICHA.miradores, 'nombre'); add(FICHA.playas, 'nombre');
  if (LG) { add(LG.playas, 'n'); add(LG.faros, 'n'); add(LG.monumentos, 'n'); }
  return SITIOS = l;
}
function ubicacion(f) {
  if (f.lat == null) return FICHA.nombre;
  const cerca = (l, max) => { let m = null, d = max; l.forEach(p => { const x = km(f, p); if (x < d) { d = x; m = p; } }); return m; };
  const s = cerca(sitios(), 1.2); if (s) return s.n;
  const p = cerca(FICHA.pueblos, 6); return p ? p.nombre : FICHA.nombre;
}
// Foto tipo Polaroid: marco blanco, la foto entera (sin recortar) y la ubicación en el margen de abajo.
// cx, cy: centro; maxW, maxH: tamaño máximo de la FOTO; devuelve el tamaño del marco.
function polaroid(g, img, cx, cy, maxW, maxH, lugar, o = {}) {
  const e = Math.min(maxW / img.width, maxH / img.height), w = img.width * e, h = img.height * e;
  const b = Math.max(6, Math.max(w, h) * .032), pie = Math.max(b * 3.4, 26), FW = w + b * 2, FH = h + b + pie;
  g.save(); g.translate(cx, cy); g.rotate(o.giro || 0); if (o.escala) g.scale(o.escala, o.escala);
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 24; g.shadowOffsetY = 8;
  g.fillStyle = '#fbfaf6'; g.fillRect(-FW / 2, -FH / 2, FW, FH);
  g.shadowColor = 'transparent';
  g.drawImage(img, -FW / 2 + b, -FH / 2 + b, w, h);
  // Ubicación en el margen blanco de abajo
  g.fillStyle = '#26343a'; g.textBaseline = 'middle'; g.textAlign = 'center';
  let px = Math.min(pie * .42, 40); do { g.font = `700 ${px}px Inter, sans-serif`; px -= 1; } while (g.measureText(lugar).width > FW - b * 2 && px > 9);
  g.fillText(lugar, 0, FH / 2 - pie / 2);
  if (o.tapa) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(-FW / 2 + b, -FH / 2 + b, w, h); g.fillStyle = '#fff'; g.font = '800 44px Syne, sans-serif'; g.fillText(o.tapa, 0, -FH / 2 + b + h / 2); }
  g.restore();
  return [FW, FH];
}

/* --- escenas --- */
// Collage final: logo, mapa con todas las ubicaciones y las fotos en cuadrícula
function collage(g, fotos, imgs, p = 1, tt = 0) {
  fondo(g);
  marca(g, W / 2, 50, 56, true);
  texto(g, t('Mis fotos de Menorca'), 'c', 122, 24, 500, 'rgba(255,255,255,.75)');
  mapa(g, rMapa(W / 2, 165, 600), fotos, { pines: p, t: tt });
  const n = Math.min(9, imgs.length), cols = n <= 4 ? 2 : 3, filas = Math.ceil(n / cols), gap = 12;
  const lado = Math.min((W - 60 - gap * (cols - 1)) / cols, (1150 - 600 - gap * (filas - 1)) / filas);
  const x0 = (W - (lado * cols + gap * (cols - 1))) / 2, y0 = 600;
  for (let i = 0; i < n; i++) {
    const s = tramo(p * (n + 2) - i, 0, 1.2); if (s <= 0) continue;
    const fila = Math.floor(i / cols), enFila = Math.min(cols, n - fila * cols); // la última fila, centrada
    const x = x0 + (cols - enFila) * (lado + gap) / 2 + (i % cols) * (lado + gap), y = y0 + fila * (lado + gap);
    g.save(); g.globalAlpha = Math.min(1, s * 1.5);
    polaroid(g, imgs[i], x + lado / 2, y + lado / 2, lado * .86, lado * .72, ubicacion(fotos[i]),
      { giro: (i % 2 ? 1 : -1) * .035, escala: .7 + .3 * s, tapa: i === n - 1 && imgs.length > n ? `+${imgs.length - n}` : '' });
    g.restore();
  }
  g.save(); g.globalAlpha = tramo(p, .5, 1); g.textBaseline = 'top'; g.font = '700 30px Inter, sans-serif';
  const a = '@menorca.live', b = '#menorcalive', wa = g.measureText(a + '   ').width, wt = wa + g.measureText(b).width;
  g.fillStyle = '#fff'; g.fillText(a, (W - wt) / 2, 1190); g.fillStyle = TQ; g.fillText(b, (W - wt) / 2 + wa, 1190); g.restore();
}
// Un fotograma del vídeo en el segundo s
function fotograma(g, s, fotos, imgs) {
  const n = imgs.length, T1 = 2, T2 = 11, dur = (T2 - T1) / n;
  if (s < T1) {
    fondo(g);
    g.globalAlpha = tramo(s, 0, .5); marca(g, W / 2, 200, 76, true); texto(g, t('Mis fotos de Menorca'), 'c', 300, 30, 500, 'rgba(255,255,255,.8)'); g.globalAlpha = 1;
    mapa(g, rMapa(W / 2, 430, 660), fotos, { dibujo: tramo(s, .1, 1.3), pines: tramo(s, 1.1, 1.9) });
    return;
  }
  if (s < T2) {
    const i = Math.min(n - 1, Math.floor((s - T1) / dur)), loc = (s - T1 - i * dur) / dur;
    // Cada foto entra como una Polaroid que cae sobre la anterior (sin recortar: horizontales y verticales enteras)
    fondo(g);
    marca(g, 36, 40, 34);
    const CY = 575, MW = W - 110, MH = 720;
    const dibuja = (k, entra) => {
      if (k < 0) return;
      const giro = (k % 2 ? 1 : -1) * .03, vive = (s - T1 - k * dur) / dur;
      g.save(); g.globalAlpha = Math.min(1, entra * 1.4);
      polaroid(g, imgs[k], W / 2, CY + (1 - entra) * 160, MW, MH, ubicacion(fotos[k]), { giro: giro * (0.4 + .6 * entra), escala: (1.12 - .12 * entra) * (1 + .025 * Math.min(1, vive)) });
      g.restore();
    };
    dibuja(i - 1, 1); dibuja(i, i === 0 ? tramo(s, T1, T1 + .45) : tramo(loc, 0, Math.min(.4, .35 / dur)));
    // Mini mapa con el sitio y contador
    const r = rMapa(W - 36 - 130, H - 60 - 260 / ASP, 260);
    g.fillStyle = 'rgba(3,20,27,.72)'; g.beginPath(); g.roundRect(r.x - 14, r.y - 14, r.w + 28, r.h + 28, 18); g.fill();
    mapa(g, r, fotos, { activa: i, t: s });
    texto(g, `${i + 1} / ${n}`, 36, H - 100, 26, 600, 'rgba(255,255,255,.85)');
    return;
  }
  collage(g, fotos, imgs, tramo(s, T2, T2 + 2.6), s);
}

/* --- generar --- */
const cargar = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
async function preparar() {
  const fotos = A.todasFotos().slice(-12); // las 12 más recientes
  const imgs = await Promise.all(fotos.map(f => cargar(f.src)));
  const ok = fotos.map((f, i) => [f, imgs[i]]).filter(x => x[1]);
  await document.fonts.ready;
  return { fotos: ok.map(x => x[0]), imgs: ok.map(x => x[1]), total: A.todasFotos().length };
}
const lienzo = () => { const cv = document.createElement('canvas'); cv.width = W * ESC; cv.height = H * ESC; const g = cv.getContext('2d'); g.scale(ESC, ESC); return [cv, g]; };
const TIPOS = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];

function resultado(blob, nombre, esVideo) {
  const file = new File([blob], nombre, { type: blob.type.split(';')[0] }), url = URL.createObjectURL(blob);
  const puede = navigator.canShare && navigator.canShare({ files: [file] });
  A.abrirModal(esVideo ? t('Tu vídeo de Menorca') : t('Tu collage de Menorca'), `${esVideo ? `<video src="${url}" autoplay muted loop playsinline controls class="cfRes"></video>` : `<img src="${url}" alt="" class="cfRes">`}
    ${puede ? `<button class="btn" id="clShare">${t('Compartir en Instagram (historia)')}</button>` : ''}
    <a class="btn${puede ? ' alt' : ''}" href="${url}" download="${nombre}">${esVideo ? t('Descargar vídeo') : t('Descargar imagen')}</a>`);
  const b = document.getElementById('clShare');
  if (b) b.onclick = async () => { try { await navigator.clipboard.writeText('@menorca.live #menorcalive'); A.toast(t('Copiado: @menorca.live #menorcalive'), 2500); } catch {} try { await navigator.share({ files: [file] }); } catch {} };
}
async function hacerCollage() {
  const d = await preparar(); if (!d.fotos.length) return sinFotos();
  const [cv, g] = lienzo(); collage(g, d.fotos, d.imgs, 1);
  resultado(await new Promise(r => cv.toBlob(r, 'image/jpeg', .92)), 'menorca-live-collage.jpg', false);
}
async function hacerVideo() {
  const tipo = window.MediaRecorder && TIPOS.find(x => MediaRecorder.isTypeSupported(x));
  if (!tipo || !HTMLCanvasElement.prototype.captureStream) { A.toast(t('Este navegador no puede crear vídeos; prueba con el collage'), 3500); return; }
  const d = await preparar(); if (!d.fotos.length) return sinFotos();
  A.abrirModal(t('Creando tu vídeo…'), `<div class="clProg"><canvas id="clVista"></canvas><div class="meter"><i id="clBar"></i></div><small>${t('Tarda 15 segundos. No cambies de app mientras se crea.')}</small></div>`);
  const [cv, g] = lienzo(), vista = document.getElementById('clVista'), gv = vista.getContext('2d');
  vista.width = 270; vista.height = 480;
  fotograma(g, 0, d.fotos, d.imgs);
  const rec = new MediaRecorder(cv.captureStream(FPS), { mimeType: tipo, videoBitsPerSecond: 8e6 }), partes = [];
  rec.ondataavailable = e => e.data.size && partes.push(e.data);
  const fin = new Promise(ok => rec.onstop = ok);
  rec.start(500);
  const t0 = performance.now();
  await new Promise(ok => {
    const paso = () => {
      const s = (performance.now() - t0) / 1000;
      fotograma(g, Math.min(s, DUR), d.fotos, d.imgs);
      if (vista.isConnected) { gv.drawImage(cv, 0, 0, vista.width, vista.height); document.getElementById('clBar').style.width = Math.min(100, s / DUR * 100) + '%'; }
      if (s >= DUR) return ok();
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  });
  rec.stop(); await fin;
  if (!vista.isConnected) return; // se cerró la ventana
  const ext = tipo.includes('mp4') ? 'mp4' : 'webm';
  resultado(new Blob(partes, { type: tipo }), `menorca-live-video.${ext}`, true);
}
function sinFotos() { A.toast(t('Primero añade fotos al mapa con el botón de la foto'), 3500); }

window.crearRecuerdo = () => {
  const n = A.todasFotos().length;
  A.abrirModal(t('Mi Menorca en vídeo'), `<div class="cfFoto">
    <p>${t('Con las fotos que has puesto en el mapa: el logo, el mapa con todos los sitios, tus fotos una a una y un collage final.')}</p>
    <b>${n} ${t('fotos en tu mapa')}${n > 12 ? ` · ${t('se usan las 12 más recientes')}` : ''}</b>
    <button class="btn" id="clVideo" ${n ? '' : 'disabled'}>${ICO('video')} ${t('Crear vídeo de 15 s')}</button>
    <button class="btn alt" id="clImg" ${n ? '' : 'disabled'}>${ICO('image')} ${t('Crear collage (imagen)')}</button>
    ${n ? '' : `<small>${t('Primero añade fotos al mapa con el botón de la foto')}</small>`}
  </div>`);
  document.getElementById('clVideo').onclick = hacerVideo;
  document.getElementById('clImg').onclick = hacerCollage;
};
document.querySelectorAll('.clBtn .clIco').forEach(e => e.innerHTML = ICO('clapperboard') || ICO('video'));
}

// Botón «Mi Menorca en vídeo» de la Galería (sin onclick en el HTML, por la CSP)
document.getElementById('clBtn')?.addEventListener('click', () => window.crearRecuerdo && crearRecuerdo());
