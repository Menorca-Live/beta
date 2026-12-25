// Zonas que no son Menorca: buscador.js las crea con datos abiertos y las guarda en el móvil. Aquí se recupera la última que
// se estaba viendo y se le pone lo que es igual en todas: textos, enlaces y nombres del viento.
{
const TEXTOS = {
  todo: 'Toda la zona', calma: 'Día tranquilo: cualquier costa vale', fuera: 'Estás lejos de esta zona: elige un pueblo de salida',
  viajeLluvia: 'Lluvia probable: museos, centro histórico y sitios bajo techo.', viajeCalma: 'Mar en calma: cualquier costa vale', viajeCalmaIdea: 'Buen día para las playas que suelen tener oleaje.',
};
let g = null;
try { const id = localStorage.getItem('zona-actual'); if (id && id !== 'menorca') g = JSON.parse(localStorage.getItem('zona-datos:' + id)); } catch {}
if (g && g.limites && g.nombre && Array.isArray(g.miradores) && g.miradores.length) {
  window.FICHA = crearFicha({
    ...g, textos: TEXTOS, interior: null, guia: ['telefonos'], enlaces: { avisos: 'https://www.aemet.es/es/eltiempo/prediccion/avisos' },
    vientos: ['Norte', 'Nordeste', 'Este', 'Sudeste', 'Sur', 'Sudoeste', 'Oeste', 'Noroeste'],
  });
}
// Lo que index.html solo enseña si la zona lo tiene: data-si="mar", "camaras", "oscuros" o "menorca"
const hay = { mar: FICHA.mar, camaras: FICHA.camaras.length, oscuros: FICHA.oscuros.length, menorca: FICHA.id === 'menorca', otra: FICHA.id !== 'menorca' };
document.querySelectorAll('[data-si]').forEach(e => { if (!hay[e.dataset.si]) e.hidden = true; });
document.documentElement.classList.toggle('otraZona', FICHA.id !== 'menorca');
}
