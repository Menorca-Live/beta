// Estadísticas de visitas con GoatCounter (goatcounter.com): sin cookies y sin guardar la IP.
// Solo cuenta una visita al abrir la app (página, navegador, tamaño de pantalla, país y web de origen).
// No cuenta en localhost ni abriendo el archivo en local (lo hace el propio script de GoatCounter).
//
// CÓMO ACTIVARLO: pon en CODIGO el nombre de la cuenta de goatcounter.com (lo que va delante de .goatcounter.com)
// y añade https://CODIGO.goatcounter.com a connect-src en la CSP de index.html. Vacío = no se carga nada.
{
const CODIGO = 'menorcalive';   // panel: https://menorcalive.goatcounter.com
const SCRIPT = 'https://gc.zgo.at/count.v5.js';   // versión fija; si se cambia, hay que recalcular INTEGRIDAD
const INTEGRIDAD = 'sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ';

// Visitas de hoy y totales, para Acerca de (contador público de GoatCounter: hay que tener activado
// «Allow adding visitor counts on your website» en los ajustes de GoatCounter). Si falla, no se muestra nada.
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const contar = async q => {
  const r = await fetch(`https://${CODIGO}.goatcounter.com/counter/TOTAL.json${q}`);
  const j = r.ok ? await r.json() : null;
  return j && typeof j.count === 'string' ? j.count : null;
};
let cache = null;
window.ESTADISTICAS = {
  visitas: () => cache || (cache = (async () => {
    if (!CODIGO) return null;
    try {
      const [hoy, total] = await Promise.all([contar(`?start=${ymd(new Date())}`), contar('')]);
      return hoy != null && total != null ? { hoy, total } : null;
    } catch { return null; }
  })().finally(() => setTimeout(() => cache = null, 5 * 60e3))),   // se vuelve a pedir pasados 5 min
};

if (CODIGO && !ENTORNO.beta) {   // en la beta no se cuentan visitas
  const s = document.createElement('script');
  s.async = true;
  s.src = SCRIPT;
  s.integrity = INTEGRIDAD;
  s.crossOrigin = 'anonymous';
  s.dataset.goatcounter = `https://${CODIGO}.goatcounter.com/count`;
  // La ruta se cuenta sin parámetros (?compartido=…, ?v=…) para no partir las visitas
  s.dataset.goatcounterSettings = JSON.stringify({ path: location.pathname, no_events: true });
  document.head.appendChild(s);
}
}
