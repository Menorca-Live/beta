// Cálculos astronómicos: sol, luna y núcleo de la Vía Láctea.
// Basado en las fórmulas de SunCalc (Vladimir Agafonkin, licencia BSD-2).
{
const PI = Math.PI, sin = Math.sin, cos = Math.cos, tan = Math.tan, asin = Math.asin, acos = Math.acos, atan = Math.atan2;
const rad = PI / 180, dayMs = 864e5, J1970 = 2440588, J2000 = 2451545, e = rad * 23.4397, J0 = 0.0009;
const toDays = d => d.valueOf() / dayMs - 0.5 + J1970 - J2000;
const fromJ = j => new Date((j + 0.5 - J1970) * dayMs);
const ra = (l, b) => atan(sin(l) * cos(e) - tan(b) * sin(e), cos(l));
const decl = (l, b) => asin(sin(b) * cos(e) + cos(b) * sin(e) * sin(l));
const sid = (d, lw) => rad * (280.16 + 360.9856235 * d) - lw;
const alt = (H, phi, dec) => asin(sin(phi) * sin(dec) + cos(phi) * cos(dec) * cos(H));
const azi = (H, phi, dec) => atan(sin(H), cos(H) * sin(phi) - tan(dec) * cos(phi));
const meanAnom = d => rad * (357.5291 + 0.98560028 * d);
const eclLon = M => M + rad * (1.9148 * sin(M) + 0.02 * sin(2 * M) + 0.0003 * sin(3 * M)) + rad * 102.9372 + PI;
const sunC = d => { const L = eclLon(meanAnom(d)); return { dec: decl(L, 0), ra: ra(L, 0) }; };
const moonC = d => {
  const L = rad * (218.316 + 13.176396 * d), M = rad * (134.963 + 13.064993 * d), F = rad * (93.272 + 13.229350 * d);
  const l = L + rad * 6.289 * sin(M), b = rad * 5.128 * sin(F);
  return { ra: ra(l, b), dec: decl(l, b), dist: 385001 - 20905 * cos(M) };
};
const rumbo = a => (a / rad + 180 + 360) % 360; // azimut desde el sur -> rumbo desde el norte

function solPos(date, lat, lng) {
  const lw = rad * -lng, phi = rad * lat, d = toDays(date), c = sunC(d), H = sid(d, lw) - c.ra;
  return { alt: alt(H, phi, c.dec) / rad, rumbo: rumbo(azi(H, phi, c.dec)) };
}
function lunaPos(date, lat, lng) {
  const lw = rad * -lng, phi = rad * lat, d = toDays(date), c = moonC(d), H = sid(d, lw) - c.ra;
  return { alt: alt(H, phi, c.dec) / rad, rumbo: rumbo(azi(H, phi, c.dec)) };
}
// Núcleo galáctico (Sgr A*): AR 266,4°, Dec -29,0°
function nucleoPos(date, lat, lng) {
  const lw = rad * -lng, phi = rad * lat, d = toDays(date), H = sid(d, lw) - rad * 266.4;
  return { alt: alt(H, phi, rad * -29.0) / rad, rumbo: rumbo(azi(H, phi, rad * -29.0)) };
}
function iluminacion(date) {
  const d = toDays(date || new Date()), s = sunC(d), m = moonC(d), sd = 149598000;
  const phi = acos(sin(s.dec) * sin(m.dec) + cos(s.dec) * cos(m.dec) * cos(s.ra - m.ra));
  const inc = atan(sd * sin(phi), m.dist - sd * cos(phi));
  const ang = atan(cos(s.dec) * sin(s.ra - m.ra), sin(s.dec) * cos(m.dec) - cos(s.dec) * sin(m.dec) * cos(s.ra - m.ra));
  return { fraccion: (1 + cos(inc)) / 2, fase: 0.5 + 0.5 * inc * (ang < 0 ? -1 : 1) / PI };
}
// Horas del sol para el día de "fecha" (se usa el mediodía local)
function horasSol(fecha, lat, lng) {
  const f = new Date(fecha); f.setHours(12, 0, 0, 0);
  const lw = rad * -lng, phi = rad * lat, d = toDays(f), n = Math.round(d - J0 - lw / (2 * PI)), ds = J0 + lw / (2 * PI) + n;
  const M = meanAnom(ds), L = eclLon(M), dec = decl(L, 0), Jnoon = J2000 + ds + 0.0053 * sin(M) - 0.0069 * sin(2 * L);
  const at = h => { const w = acos((sin(h * rad) - sin(phi) * sin(dec)) / (cos(phi) * cos(dec))); const Js = J2000 + J0 + (w + lw) / (2 * PI) + n + 0.0053 * sin(M) - 0.0069 * sin(2 * L); return [fromJ(Jnoon - (Js - Jnoon)), fromJ(Js)]; };
  const [amanecer, atardecer] = at(-0.833), [goldenAmFin, goldenPm] = at(6), [alba, anochecer] = at(-6), [nocheFin, nocheIni] = at(-18);
  return { alba, amanecer, goldenAmFin, goldenPm, atardecer, anochecer, nocheIni, nocheFin, mediodia: fromJ(Jnoon),
    rumboSale: solPos(amanecer, lat, lng).rumbo, rumboPone: solPos(atardecer, lat, lng).rumbo };
}
// Salida y puesta de la luna (muestreo cada 5 min durante el día)
function horasLuna(fecha, lat, lng) {
  const t0 = new Date(fecha); t0.setHours(0, 0, 0, 0);
  let sale = null, pone = null, prev = lunaPos(t0, lat, lng).alt - 0.133;
  for (let m = 5; m <= 1440; m += 5) {
    const t = new Date(t0.getTime() + m * 60000), h = lunaPos(t, lat, lng).alt - 0.133;
    if (prev < 0 && h >= 0 && !sale) sale = t;
    if (prev >= 0 && h < 0 && !pone) pone = t;
    prev = h;
  }
  return { sale, pone };
}
// Una noche (de la tarde de "fecha" a la mañana siguiente): horas de cielo oscuro y ventana de la Vía Láctea
function noche(fecha, lat, lng) {
  const a = horasSol(fecha, lat, lng), sig = new Date(fecha); sig.setDate(sig.getDate() + 1);
  const b = horasSol(sig, lat, lng), ini = a.nocheIni, fin = b.nocheFin;
  let oscuro = 0, vlIni = null, vlFin = null, vlMax = -90;
  for (let t = ini.getTime(); t < fin.getTime(); t += 10 * 60000) {
    const d = new Date(t), lu = lunaPos(d, lat, lng).alt, nu = nucleoPos(d, lat, lng).alt;
    if (lu < 0) { oscuro += 10; if (nu > 10) { vlIni = vlIni || d; vlFin = d; vlMax = Math.max(vlMax, nu); } }
  }
  const il = iluminacion(new Date((ini.getTime() + fin.getTime()) / 2));
  return { ini, fin, oscuroH: oscuro / 60, vlIni, vlFin, vlMax, ...il };
}
const FASES = ['Luna nueva', 'Luna creciente', 'Cuarto creciente', 'Gibosa creciente', 'Luna llena', 'Gibosa menguante', 'Cuarto menguante', 'Luna menguante'];
const nombreFase = f => FASES[Math.round(f * 8) % 8];
// Punto a "km" kilómetros en la dirección "rumbo"
function destino(lat, lon, rumboG, km) {
  const b = rumboG * rad; return [lat + km / 111.2 * cos(b), lon + km / (111.2 * cos(lat * rad)) * sin(b)];
}
window.ASTRO = { solPos, lunaPos, nucleoPos, iluminacion, horasSol, horasLuna, noche, nombreFase, destino, FASES };
}
