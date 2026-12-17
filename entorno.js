// Entorno: el mismo código funciona como app final (menorca-live.github.io/) o como beta de pruebas
// (menorca-live.github.io/beta/, repositorio Menorca-Live/beta, se publica con scripts/publicar-beta.mjs).
// Se carga el primero. En la beta:
//   · los datos (tiempo, avisos, agenda, Instagram) se leen de la web final, así no hay que duplicar los bots;
//   · lo guardado en el móvil va aparte (mismo dominio que la final), con el prefijo "beta:";
//   · sale la etiqueta BETA junto al logo y no se cuentan visitas en GoatCounter.
{
const BETA = /^\/beta(\/|$)/.test(location.pathname);
window.ENTORNO = { beta: BETA, datos: BETA ? '/' : '' };
// Diseño «cristal» (solo si la página lleva la clase, hoy en la beta): mapa más limpio y hueco para la ficha de abajo
if (document.documentElement.classList.contains('cristal')) Object.assign(window.ENTORNO, {
  margen: () => innerWidth >= 900 ? { paddingTopLeft: [430, 90], paddingBottomRight: [90, 110] }
    : { paddingTopLeft: document.querySelector('.conCat') ? [14, 84] : [4, 150], paddingBottomRight: [document.querySelector('.conCat') ? 14 : 40, 100 + (document.querySelector(document.querySelector('.conServ') ? '#servicios' : '#ficha')?.offsetHeight || 330)] },
  centro: (map, z) => map.unproject(map.project(z.centro, z.zoom - 1).add(innerWidth >= 900 ? [-210, 0] : [0, innerHeight * .25]), z.zoom - 1),
  popup: { autoPanPaddingTopLeft: [16, 84], autoPanPaddingBottomRight: [72, 96] },
  capasOff: ['cami'],
  punto: { radius: 4, weight: 1.5 },
});
if (BETA) {
  document.documentElement.classList.add('beta');
  const P = 'beta:', S = Storage.prototype, get = S.getItem, set = S.setItem, del = S.removeItem;
  S.getItem = function (k) { return get.call(this, P + k); };
  S.setItem = function (k, v) { return set.call(this, P + k, v); };
  S.removeItem = function (k) { return del.call(this, P + k); };
}
}
