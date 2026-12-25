/* ---------- Recorrido guiado: navega y señala, sin cambiar ningún dato ---------- */
const VISTO = 'adamanta-ops-recorrido';
/* [vista, elemento a señalar, título, texto] */
const PASOS_TOUR = [
  ['inicio', '.areas', 'Todo empieza por área', 'Cada área del negocio reúne sus módulos y avisa cuántos asuntos tiene por resolver.'],
  ['muros', '.plano', 'Seguridad de muros', 'El plano muestra qué zonas están al día y cuáles no. Un incidente grave cierra la zona y crea su reparación.'],
  ['equipo', '#view table', 'Cada cuerda tiene historia', 'Cada pieza lleva su serie, su rotación y una persona encargada.'],
  ['compras', '#view table', 'Las compras se piden solas', 'Cuando el equipo baja del mínimo se crea la requisición, con tres cotizaciones para comparar.'],
  ['empleados', '#view .card', 'Cien personas ficticias', 'Cada tarjeta tiene puesto, historial, sueldo y desempeño.'],
  ['turnos', '#view table', 'Turnos sin huecos', 'La cobertura mínima se revisa sola y el sistema propone quién puede cubrir.'],
  ['nomina', '#view table', 'Nómina conectada', 'Toma faltas, retardos y bonos de los demás módulos. Dirección la autoriza.'],
  ['finanzas', '#sim', '¿Qué pasa si…?', 'Mueve los controles y mira al instante el efecto en la utilidad.']
];
let TOUR = -1, ANTES = null;
const marcaVisto = () => { try { localStorage.setItem(VISTO, '1'); } catch { /* sin almacenamiento */ } };
const yaVisto = () => { try { return !!localStorage.getItem(VISTO); } catch { return true; } };
function finTour() {
  if (TOUR < 0) return;
  TOUR = -1; $('#tour')?.remove(); [SEDE, ROL] = ANTES; location.hash === '#inicio' ? render() : location.hash = 'inicio';
}
function irPaso(n) {
  if (n >= PASOS_TOUR.length) { finTour(); return toast('Listo. Ahora explora la demo: puedes restablecerla cuando quieras.'); }
  if (TOUR < 0) { ANTES = [SEDE, ROL]; SEDE = 'Todas'; ROL = 'Dirección'; }
  TOUR = n; marcaVisto(); modal();
  const v = PASOS_TOUR[n][0];
  if (location.hash.slice(1) === v) render(); else location.hash = v;
  setTimeout(() => TOUR === n && pintaPaso(), 60); /* espera a que la vista nueva esté dibujada */
}
function pintaPaso() {
  const [, sel, t, txt] = PASOS_TOUR[TOUR], x = $(sel), blanco = x?.closest('.card') || x;
  let c = $('#tour'); if (!c) { c = document.createElement('section'); c.id = 'tour'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'Recorrido guiado'); document.body.append(c); }
  c.innerHTML = `<small>${TOUR + 1} / ${PASOS_TOUR.length}</small><h2>${t}</h2><p>${txt}</p><div class="row"><button class="sm" id="t0">Salir</button><span style="flex:1"></span>${TOUR ? '<button class="sm" id="ta">Atrás</button>' : ''}<button class="sm pri" id="ts">${TOUR === PASOS_TOUR.length - 1 ? 'Terminar' : 'Siguiente'}</button></div>`;
  $('#t0').onclick = finTour; if (TOUR) $('#ta').onclick = () => irPaso(TOUR - 1); $('#ts').onclick = () => irPaso(TOUR + 1); $('#ts').focus({ preventScroll: true });
  if (blanco) { blanco.classList.add('foco'); scrollTo(0, Math.max(0, blanco.getBoundingClientRect().top + scrollY - 170)); }
}
addEventListener('keydown', e => { if (e.key === 'Escape') finTour(); });
/* Si la persona navega por su cuenta, el recorrido se quita sin regresarla */
addEventListener('hashchange', () => { if (TOUR >= 0 && location.hash.slice(1) !== PASOS_TOUR[TOUR][0]) { TOUR = -1; $('#tour')?.remove(); [SEDE, ROL] = ANTES; render(); } });

const inicioAntes = { ...VIEWS.inicio };
VIEWS.inicio = {
  html: () => inicioAntes.html().replace('<div class="areas">', () => `<div class="invita ${yaVisto() ? 'chica' : ''}">${yaVisto() ? '' : '<div><b>¿Primera vez aquí?</b><p>Conoce lo principal en ocho pasos cortos.</p></div>'}<button class="${yaVisto() ? 'sm' : 'pri'}" id="tour0">${yaVisto() ? 'Ver recorrido guiado' : 'Empezar recorrido'}</button></div><div class="areas">`),
  bind() { inicioAntes.bind(); $('#tour0').onclick = () => irPaso(0); }
};
