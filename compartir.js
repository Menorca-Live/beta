// Comparte tu foto con la previsión: eliges una foto tuya del sitio y la app le pone encima la nota que
// había previsto para ese atardecer/amanecer, con @menorca.live y #menorcalive, en formato historia (1080×1920).
// Para vídeos se crea una pegatina (PNG sin fondo) para pegarla encima del vídeo en Instagram.
{
const A = window.APP, t = A.t, esc = A.esc, hm = A.hm, AS = window.ASTRO, MIRA = FICHA.miradores;
const MENCION = '@menorca.live', TAG = '#menorcalive';

/* --- la nota prevista: se guarda la última previsión hecha ANTES del sol, para poder compartirla después --- */
const claveDia = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function horario(p) {
  const i = MIRA.findIndex(m => Math.abs(m.lat - p.lat) < 1e-4 && Math.abs(m.lon - p.lon) < 1e-4);
  return (i >= 0 && A.S.puntos && A.S.puntos[i] && A.S.puntos[i].hourly) || (A.wx && A.wx.hourly);
}
window.notaPrevista = (p, sol, modo) => {
  const k = `prev:${(+p.lat).toFixed(3)},${(+p.lon).toFixed(3)}:${modo}:${claveDia(sol)}`;
  let g = null; try { g = localStorage.getItem(k); } catch {}
  if (sol < new Date() && g != null) return +g;
  const n = A.notaEn(horario(p), sol);
  if (n != null && sol > new Date()) try { localStorage.setItem(k, n); } catch {}
  return n ?? (g != null ? +g : null);
};
// Limpieza: fuera las previsiones de hace más de 4 días
try { const lim = claveDia(new Date(Date.now() - 4 * 864e5)); Object.keys(localStorage).forEach(k => { if (k.startsWith('prev:') && k.slice(-10) < lim) localStorage.removeItem(k); }); } catch {}

// El sol de la foto: el de hoy si aún no ha pasado o pasó hace menos de 6 h; si no, el siguiente
function solDeLaFoto(p, modo) {
  const ahora = new Date(), hoy = AS.horasSol(ahora, p.lat, p.lon), s = modo === 'atardecer' ? hoy.atardecer : hoy.amanecer;
  if (s > ahora || ahora - s < 6 * 3600e3) return s;
  const m = new Date(); m.setDate(m.getDate() + 1); const h = AS.horasSol(m, p.lat, p.lon);
  return modo === 'atardecer' ? h.atardecer : h.amanecer;
}

/* --- dibujo --- */
const icono = (n, col) => new Promise(ok => {
  const img = new Image();
  img.onload = () => ok(img); img.onerror = () => ok(null);
  img.src = 'data:image/svg+xml,' + encodeURIComponent(ICO(n).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" `).replace('currentColor', col));
});
const leer = file => new Promise((ok, ko) => { const img = new Image(), u = URL.createObjectURL(file); img.onload = () => ok(img); img.onerror = ko; img.src = u; });
function redondo(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function ajustar(g, txt, max, px, peso, fam) { let s = px; do { g.font = `${peso} ${s}px ${fam}`; s -= 4; } while (g.measureText(txt).width > max && s > 30); }
const fechaTxt = d => d.toLocaleDateString(window.LANG, { weekday: 'short', day: 'numeric', month: 'short' });

// Bloque con la previsión. Lo usan la foto y la pegatina. x, y: esquina; w: ancho.
async function bloque(g, x, y, w, d) {
  const ic = await icono(d.modo === 'atardecer' ? 'sunset' : 'sunrise', '#fff');
  g.textBaseline = 'top'; g.fillStyle = '#fff';
  if (ic) g.drawImage(ic, x, y - 2, 52, 52);
  g.font = '500 42px Inter, sans-serif';
  g.fillText(`${d.modo === 'atardecer' ? t('Atardecer') : t('Amanecer')} · ${fechaTxt(d.sol)} · ${hm(d.sol)}`, x + 66, y + 4);
  ajustar(g, d.nombre, w, 86, 800, 'Syne, sans-serif'); g.fillText(d.nombre, x, y + 72);
  // Pastilla con la nota
  const txt = d.n == null ? t('Sin previsión') : `${t('Previsión')} ${d.n}/100 · ${A.etiqueta(d.n)}`;
  g.font = '700 46px Inter, sans-serif'; const pw = Math.min(w, g.measureText(txt).width + 56);
  g.fillStyle = d.n == null ? '#5b6f75' : A.colNota(d.n); redondo(g, x, y + 190, pw, 84, 42); g.fill();
  g.fillStyle = '#fff'; g.fillText(txt, x + 28, y + 208);
  // Marca, mención y hashtag
  g.font = '800 44px Syne, sans-serif'; g.fillText(FICHA.nombre, x, y + 312, 420);
  const wM = Math.min(420, g.measureText(FICHA.nombre + ' ').width); g.fillStyle = '#3fd8cb'; g.fillText('live', x + wM, y + 312);
  g.font = '700 42px Inter, sans-serif'; g.fillStyle = '#fff'; g.fillText(MENCION, x, y + 378);
  const wm = g.measureText(MENCION + '   ').width; g.fillStyle = '#3fd8cb'; g.fillText(TAG, x + wm, y + 378);
  return y + 430;
}

async function foto(file, d) {
  const img = await leer(file), W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), e = Math.max(W / img.naturalWidth, H / img.naturalHeight), iw = img.naturalWidth * e, ih = img.naturalHeight * e;
  g.fillStyle = '#081f2c'; g.fillRect(0, 0, W, H);
  g.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih);
  URL.revokeObjectURL(img.src);
  const gr = g.createLinearGradient(0, 1180, 0, H); gr.addColorStop(0, 'rgba(4,20,28,0)'); gr.addColorStop(.45, 'rgba(4,20,28,.6)'); gr.addColorStop(1, 'rgba(4,20,28,.88)');
  g.fillStyle = gr; g.fillRect(0, 1180, W, H - 1180);
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 12;
  await bloque(g, 70, 1400, W - 140, d);
  return cv;
}
async function pegatina(d) {
  const W = 980, H = 530, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = 'rgba(6,28,38,.82)'; redondo(g, 0, 0, W, H, 44); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 3; redondo(g, 1.5, 1.5, W - 3, H - 3, 43); g.stroke();
  await bloque(g, 50, 50, W - 100, d);
  return cv;
}

// Se enseña el resultado con su botón de compartir: el menú del móvil necesita un toque reciente
async function compartir(cv, nombre) {
  const png = nombre.endsWith('.png'), blob = await new Promise(r => cv.toBlob(r, png ? 'image/png' : 'image/jpeg', .9));
  const file = new File([blob], nombre, { type: blob.type }), url = URL.createObjectURL(blob);
  const puede = navigator.canShare && navigator.canShare({ files: [file] });
  A.abrirModal(t('Tu historia'), `<img src="${url}" alt="" class="cfRes${png ? ' peg' : ''}">
    ${puede ? `<button class="btn" id="cfShare">${t('Compartir en Instagram (historia)')}</button>` : ''}
    <a class="btn${puede ? ' alt' : ''}" href="${url}" download="${nombre}">${t('Descargar imagen')}</a>`);
  const b = document.getElementById('cfShare');
  if (b) b.onclick = async () => {
    try { await navigator.clipboard.writeText(`${MENCION} ${TAG}`); A.toast(t('Copiado: @menorca.live #menorcalive'), 2500); } catch {}
    try { await navigator.share({ files: [file] }); } catch {}
  };
}

/* --- la ventana --- */
window.compartirFoto = (p, modo) => {
  // El punto se puede cambiar (otro mirador) y el nombre que sale en la foto se puede escribir a mano
  let d;
  const calc = pp => { const sol = solDeLaFoto(pp, modo); d = { nombre: pp.nombre, modo, sol, n: window.notaPrevista(pp, sol, modo) }; };
  calc(p);
  const slug = () => (d.nombre || 'menorca').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'menorca';
  const notaHtml = () => `${ICO(modo === 'atardecer' ? 'sunset' : 'sunrise')}<b>${esc(d.nombre)}</b><span>${modo === 'atardecer' ? t('Atardecer') : t('Amanecer')} ${hm(d.sol)} · ${d.n == null ? '–' : d.n + '/100'}</span>`;
  const iSel = MIRA.findIndex(m => Math.abs(m.lat - p.lat) < 1e-4 && Math.abs(m.lon - p.lon) < 1e-4);
  A.abrirModal(t('Comparte tu foto con la previsión'), `<div class="cfFoto">
    <p>${t('Elige una foto que hayas hecho en este sitio. Le pondremos encima la previsión que dio la app:')}</p>
    <div class="cfNota" id="cfNota" style="background:${d.n == null ? '#5b6f75' : A.colNota(d.n)}">${notaHtml()}</div>
    <div class="cfEdit">
      <label>${ICO('map-pin')} ${t('Punto')}<select id="cfSel">${iSel < 0 ? `<option value="-1" selected>${esc(p.nombre)}</option>` : ''}${MIRA.map((m, i) => `<option value="${i}"${i === iSel ? ' selected' : ''}>${esc(m.nombre)}</option>`).join('')}</select></label>
      <label>${ICO('pencil')} ${t('Nombre en la foto')}<input id="cfNom" maxlength="40" value="${esc(d.nombre)}"></label>
    </div>
    <label class="btn">${ICO('image-plus')} ${t('Elegir foto')}<input type="file" accept="image/*" hidden id="cfIn"></label>
    <button class="btn alt" id="cfPeg">${ICO('image')} ${t('¿Es un vídeo? Crear pegatina')}</button>
    <small>${t('Al compartir, elige Instagram → Historia y etiqueta a @menorca.live: así puede salir en la Galería. La mención y el hashtag se copian para que los pegues.')}</small>
  </div>`);
  const pintarNota = () => { const el = document.getElementById('cfNota'); el.style.background = d.n == null ? '#5b6f75' : A.colNota(d.n); el.innerHTML = notaHtml(); };
  document.getElementById('cfSel').onchange = e => {
    const i = +e.target.value; calc(i < 0 ? p : MIRA[i]);
    document.getElementById('cfNom').value = d.nombre; pintarNota();
  };
  document.getElementById('cfNom').oninput = e => { d.nombre = e.target.value.trim() || d.nombre; pintarNota(); };
  document.getElementById('cfIn').onchange = async e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    A.toast(t('Preparando tu foto…'));
    try { await document.fonts.ready; await compartir(await foto(f, d), `menorca-live-${slug()}.jpg`); }
    catch { A.toast(t('No se ha podido abrir esa foto'), 3000); }
  };
  document.getElementById('cfPeg').onclick = async () => {
    await document.fonts.ready; A.toast(t('Pega esta imagen encima de tu vídeo en Instagram (pegatina de foto).'), 4000);
    await compartir(await pegatina(d), `menorca-live-${slug()}-pegatina.png`);
  };
};
}
