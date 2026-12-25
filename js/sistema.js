/* ---------- Finanzas ---------- */
const RENTA = { 'Escandón': 105000, 'Del Valle': 95000, 'Santa Fe': 125000, 'Satélite': 98000, 'Puebla': 62000, 'Monterrey': 90000 };
function resultado(sede) {
  const soc = S.socios.filter(s => s.sede === sede && vigente(s));
  const memb = soc.reduce((t, s) => t + PLANES[s.plan][0] / PLANES[s.plan][1] * 30.4, 0);
  const otros = memb * (.24 + hash(sede) % 8 / 100); /* pases, clases y tienda: estimado */
  const nomina = S.emps.filter(e => !e.baja && e.sede === sede).reduce((t, e) => t + e.bruto, 0) * 1.28;
  const serv = 24000 + hash(sede + 's') % 14000;
  const mant = S.ots.filter(o => o.sede === sede && dias(o.f) <= 30).reduce((t, o) => t + o.costo, 0) + S.reqs.filter(r => r.sede === sede && r.estado === 'Recibida' && dias(r.f) <= 30).reduce((t, r) => t + (r.ok ?? r.cant) * precioReq(r), 0);
  const ing = memb + otros, egr = nomina + RENTA[sede] + serv + mant;
  return { soc: soc.length, memb, otros, ing, nomina, renta: RENTA[sede], serv, mant, egr, util: ing - egr };
}
VIEWS.finanzas = {
  html() {
    const sedes = SEDE === 'Todas' ? SEDES : [SEDE], r = sedes.map(s => [s, resultado(s)]), t = k => r.reduce((a, x) => a + x[1][k], 0), m = n => mxn(Math.round(n)).replace('.00', '');
    const meses = Array.from({ length: 12 }, (_, i) => { const d = new Date(new Date().getFullYear(), new Date().getMonth() - 11 + i, 1), f = i === 11 ? 1 : .74 + i * .021 + hash('mes' + d.getMonth()) % 5 / 100; return [d.toLocaleDateString(LOC(), { month: 'short' }), t('ing') * f]; });
    const max = Math.max(...meses.map(x => x[1])), fila = (n, k, c = '') => `<tr class="${c}"><td>${n}</td>${r.map(x => `<td class="num">${m(x[1][k])}</td>`).join('')}<td class="num"><b>${m(t(k))}</b></td></tr>`;
    return head('Finanzas', 'Estado de resultados mensual estimado, calculado con los socios y la plantilla de la demo') +
      `<div class="grid g4">${kpi('Ingresos', m(t('ing')))}${kpi('Egresos', m(t('egr')))}${kpi('Utilidad operativa', m(t('util')), `${Math.round(100 * t('util') / t('ing'))}% de margen`)}${kpi('Ingreso por socio', m(t('ing') / t('soc')))}</div>
      <div class="card" style="margin-bottom:18px"><h2>Ingresos, últimos 12 meses (historia simulada)</h2><div class="cols">${meses.map(([n, v], i) => `<div data-crudo title="${n}: ${m(v)}">${i === 0 || i === 11 ? `<b>${(v / 1e6).toFixed(1)} M</b>` : ''}<i style="height:${130 * v / max}px"></i><small>${n}</small></div>`).join('')}</div></div>
      <div class="card">${table(['Concepto', ...sedes, 'Total'], [fila('Membresías', 'memb'), fila('Pases, clases y tienda', 'otros'), fila('Ingresos', 'ing', 'total'), fila('Nómina y cargas (28%)', 'nomina'), fila('Renta', 'renta'), fila('Servicios', 'serv'), fila('Equipo y mantenimiento', 'mant'), fila('Egresos', 'egr', 'total'), fila('Utilidad operativa', 'util', 'total')])}</div>`;
  }
};

/* ---------- Centro de atención: junta lo urgente de todos los módulos ---------- */
function pendientes() {
  ordenesDeIncidentes(); ordenesPreventivas();
  const l = [], add = (n, k, t, v, f) => n && l.push({ n, k, t: Array.isArray(t) ? t[+(n > 1)] : t, v, f });
  add(enSede(S.muros).filter(m => dias(m.ultima) > m.cada).length, 'bad', 'zonas de muro con inspección atrasada', 'muros');
  add(enSede(S.eq).filter(e => estadoEq(e)[1] === 'bad').length, 'bad', 'equipos con rotación o vida útil vencida', 'equipo', () => TIPO = 'atender');
  add(cerradas().length, 'bad', 'zonas cerradas por incidente', 'muros');
  add(porInvestigar().length, 'warn', 'incidentes por investigar y cerrar', 'muros');
  add(enSede(S.ots).filter(otTarde).length, 'bad', 'órdenes de trabajo fuera de plazo', 'mantenimiento');
  add(enSede(S.reqs).filter(ocTarde).length, 'warn', 'entregas de proveedor atrasadas', 'compras');
  add(sinCoach().length, 'warn', 'clases sin coach disponible esta semana', 'clases', () => { SEDE = sinCoach()[0].sede; guardaVista(); });
  add(porJustificar().length, 'warn', 'faltas y retardos de hoy por resolver', 'asistencia');
  add(enSede(S.cands).filter(candLento).length, 'warn', 'candidatos sin avance en más de 10 días', 'reclutamiento');
  add(enSede(S.eventos).filter(evAtrasado).length, 'warn', enSede(S.eventos).filter(evAtrasado).length === 1 ? 'evento de esta semana sin preparación completa' : 'eventos de esta semana sin preparación completa', 'eventos');
  add(enSede(S.sesiones).filter(s => !s.fin && dias(s.f) >= 0).length, 'warn', ['renovación de zona para terminar', 'renovaciones de zona para terminar'], 'rutas');
  add(enSede(S.cursos).filter(c => !c.fin && dias(c.f) >= 0).length, 'warn', ['curso por cerrar', 'cursos por cerrar'], 'certificaciones');
  add(ROL === 'Dirección' && S.corridas.filter(c => c.estado === 'Por autorizar').length, 'warn', ['pago por autorizar', 'pagos por autorizar'], 'pagos');
  add(certsPor('bad').length, 'bad', 'certificaciones vencidas', 'certificaciones');
  add(puedeAprobar() && enSede(S.reqs).filter(r => r.estado === 'Pendiente').length, 'warn', 'requisiciones por aprobar', 'compras');
  add(nomActual().estado === 'En revisión' && AUTORIZA.includes(ROL) ? 1 : 0, 'warn', 'nómina por autorizar', 'nomina');
  const conHuecos = (SEDE === 'Todas' ? SEDES : [SEDE]).filter(huecos);
  add(conHuecos.reduce((t, s) => t + huecos(s), 0), 'warn', 'turnos sin cubrir esta semana', 'turnos', () => { SEDE = conHuecos[0]; guardaVista(); });
  const difs = enSede(S.cortes).filter(c => c.dif && !c.rev);
  if (ROL !== 'Recepción') add(difs.length, 'warn', 'cortes de caja con diferencia', 'caja', () => { SEDE = difs[0].sede; guardaVista(); });
  add(cuentas().filter(c => !c.pagada && c.resta < 0).length, 'warn', 'facturas vencidas', 'pagos');
  add(enSede(S.quejas).filter(q => !q.resp && dias(q.f) > 3).length, 'warn', 'quejas fuera de tiempo', 'calidad');
  add(S.sols.filter(s => s.estado === 'Pendiente' && (SEDE === 'Todas' || S.emps.find(e => e.id === s.emp).sede === SEDE)).length, 'warn', 'solicitudes de vacaciones', 'vacaciones');
  add(enSede(S.rutas).filter(r => !r.retirada && dias(r.f) > VIDA_RUTA).length, 'warn', 'problemas por renovar', 'rutas');
  add(enSede(S.socios).filter(FILTROS['Por contactar']).length, '', 'socios por contactar, en riesgo o por vencer', 'socios', () => { FS = 'Por contactar'; QS = ''; });
  return l.filter(x => permitido(x.v));
}
/* ---------- Bitácora ---------- */
VIEWS.bitacora = {
  html: () => head('Bitácora', 'Acciones registradas en este navegador, últimas 300') + `<div class="card">${table(['Fecha', 'Rol', 'Módulo', 'Acción'], S.log.map(l => `<tr><td>${fecha(l.f)} ${l.h}</td><td>${esc(l.rol)}</td><td>${pill(l.modulo)}</td><td>${esc(l.t)}</td></tr>`))}</div>`
};

/* ---------- Roles: cambia lo que se ve. Es presentación, no control de seguridad ---------- */
const ROLES = {
  'Dirección': null,
  'Gerencia de sede': ['tablero', 'atencion', 'socios', 'acceso', 'caja', 'clases', 'eventos', 'calidad', 'muros', 'equipo', 'compras', 'mantenimiento', 'rutas', 'empleados', 'asistencia', 'turnos', 'vacaciones', 'okrs', 'checklists'],
  'Seguridad': ['atencion', 'muros', 'equipo', 'compras', 'mantenimiento', 'rutas', 'certificaciones', 'checklists'],
  'Recursos humanos': ['atencion', 'empleados', 'asistencia', 'turnos', 'vacaciones', 'nomina', 'okrs', 'certificaciones', 'reclutamiento'],
  'Recepción': ['atencion', 'acceso', 'socios', 'caja', 'clases', 'checklists'],
  'Finanzas': ['tablero', 'atencion', 'finanzas', 'nomina', 'proveedores', 'pagos', 'compras']
};
let ROL = 'Dirección';
const permitido = v => !ROLES[ROL] || ROLES[ROL].includes(v);
MENU.splice(0, MENU.length, ['General'], ['tablero', 'Tablero'], ['atencion', 'Centro de atención'], ['finanzas', 'Finanzas'],
  ['Clientes'], ['acceso', 'Control de acceso'], ['socios', 'Socios'], ['caja', 'Punto de venta'], ['clases', 'Clases'], ['eventos', 'Eventos'], ['calidad', 'Calidad'],
  ['Seguridad'], ['muros', 'Muros'], ['equipo', 'Equipo y rotación'], ['rutas', 'Route setting'], ['mantenimiento', 'Mantenimiento'], ['checklists', 'Checklists'],
  ['Personas'], ['empleados', 'Empleados'], ['turnos', 'Turnos'], ['asistencia', 'Asistencia'], ['vacaciones', 'Vacaciones'], ['nomina', 'Nómina'], ['okrs', 'OKRs y KPIs'], ['certificaciones', 'Certificaciones'], ['reclutamiento', 'Reclutamiento'],
  ['Compras'], ['compras', 'Requisiciones'], ['proveedores', 'Proveedores'], ['pagos', 'Cuentas por pagar'], ['Sistema'], ['bitacora', 'Bitácora']);

/* ---------- Buscador global (⌘K / Ctrl+K) ---------- */
function buscar() {
  modal('<h2>Buscar en todo</h2><input id="gq" style="width:100%" placeholder="Persona, socio, proveedor, serie de equipo o módulo"><div id="gr" style="margin-top:12px"></div>');
  const pinta = () => {
    const q = $('#gq').value.trim().toLowerCase(), hit = t => t.toLowerCase().includes(q), r = [];
    if (q.length > 1) {
      const add = (v, tipo, l, txt, fn) => permitido(v) && l.filter(x => hit(txt(x))).slice(0, 5).forEach(x => r.push([tipo, txt(x), () => fn(x)]));
      MENU.filter(m => m[1] && permitido(m[0]) && (hit(m[1]) || hit(tr(m[1])))).forEach(m => r.push(['Módulo', m[1], () => { modal(); location.hash = m[0]; }]));
      add('empleados', 'Empleado', S.emps, e => `${e.nombre} · ${e.id}`, e => ficha(e.id));
      add('socios', 'Socio', S.socios, s => `${s.nombre} · ${s.id}`, s => fichaSocio(s.id));
      add('proveedores', 'Proveedor', S.provs, p => p.razon, p => fichaProv(p.id));
      add('equipo', 'Equipo', S.eq, e => `${e.id} · ${tr(tipo(e.tipo).n)} · ${e.sede}`, e => fichaEq(e.id));
    }
    $('#gr').innerHTML = r.map(([t, n], i) => `<div class="check" data-r="${i}" tabindex="0">${esc(n)}<small>${t}</small></div>`).join('') || (q.length > 1 ? '<p>Sin resultados.</p>' : '');
    al('[data-r]', x => r[x.dataset.r][2]()); al('[data-r]', (x, e) => { if (e.key === 'Enter') x.click(); }, 'onkeydown');
    $('#gq').onkeydown = e => { if (e.key === 'Enter' && r[0]) r[0][2](); };
  };
  $('#gq').oninput = pinta; $('#gq').focus();
}
addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); buscar(); } });

/* ---------- Datos ficticios de los módulos ampliados ---------- */
function completar() {
  sembrarSolicitudes(); prepararControl(); prepararProcesos();
  if (!S.socios) sembrar();
  prepararComunidad(); prepararRutinas();
}
function sembrar() {
  _s = 99;
  const nombre = () => `${pick(NOMBRES)} ${pick(APELLIDOS)} ${pick(APELLIDOS)}`;
  const peso = S.emps.map(e => e.sede); /* sedes con más personal tienen más socios */
  S.log = []; S.turnos = {}; S.certs = {}; S.ventas = []; S.accesos = [];
  S.socios = Array.from({ length: 3200 }, (_, i) => {
    const plan = pick(['Mensual', 'Mensual', 'Mensual', 'Trimestral', 'Anual', 'Estudiante']), ven = rnd() < .1 ? int(1, 40) : -int(0, PLANES[plan][1]), edad = int(45, 1500);
    return { id: 'S-' + String(i + 1).padStart(5, '0'), nombre: nombre(), plan, sede: pick(peso), alta: ago(edad), vence: ago(ven), visita: ago(ven > 0 ? ven + int(0, 9) : rnd() < .12 ? int(22, 44) : int(0, 14)), visitas: int(0, 16), nivel: int(0, 8), resp: rnd() > .02, pausa: rnd() < .02 };
  });
  SEDES.forEach(sede => {
    S.socios.filter(s => s.sede === sede && vigente(s) && s.resp).slice(0, int(18, 60)).forEach(s => S.accesos.push({ f: hoy(), h: `${String(int(7, 11)).padStart(2, '0')}:${String(int(0, 59)).padStart(2, '0')}`, sede, socio: s.id, n: s.nombre }));
    for (let k = int(5, 9); k--;) { const items = [pick(PRODUCTOS), pick(PRODUCTOS)].filter((p, i, a) => a.indexOf(p) === i).map(p => ({ n: p.n, precio: p.precio, c: int(1, 2) })); S.ventas.push({ id: 'T-' + String(S.ventas.length + 1).padStart(5, '0'), f: hoy(), h: `${String(int(7, 11)).padStart(2, '0')}:${String(int(0, 59)).padStart(2, '0')}`, sede, items, total: items.reduce((t, i) => t + i.precio * i.c, 0), met: pick(['Tarjeta', 'Tarjeta', 'Efectivo']) }); }
  });
  S.tienda = Object.fromEntries(SEDES.map(s => [s, Object.fromEntries(PRODUCTOS.filter(p => p.inv).map(p => [p.id, int(4, 40)]))]));
  let cid = 0; const coaches = S.emps.filter(e => e.area === 'Clases');
  S.clases = SEDES.flatMap(sede => DIAS.flatMap((_, dia) => ['08:00', '17:00', '19:00'].filter(() => rnd() < .75).map(hora => { const cupo = pick([10, 12, 15]), local = coaches.filter(c => c.sede === sede); return { id: ++cid, sede, dia, hora, n: pick(['Introducción', 'Técnica', 'Fuerza', 'Kids', 'Yoga', 'Avanzados']), coach: pick(local.length ? local : coaches).id, cupo, base: Math.min(cupo, int(3, 17)), res: [], espera: [] }; })));
  const setters = S.emps.filter(e => e.area === 'Route setting'), A = ['Techo', 'Luna', 'Cactus', 'Relámpago', 'Mezcal', 'Coyote', 'Volcán', 'Nopal', 'Marea', 'Eclipse'], B = ['perdido', 'del sur', 'invisible', 'a medianoche', 'sin prisa', 'en fuga', 'de papel'];
  let rid = 0; S.rutas = S.muros.flatMap(m => Array.from({ length: int(5, 8) }, () => ({ id: ++rid, n: `${pick(A)} ${pick(B)}`, grado: Math.min(8, int(0, 5) + int(0, 3)), color: pick(Object.keys(COLORES)), muro: m.id, sede: m.sede, setter: pick(setters).id, f: ago(int(0, 48)), cal: 3 + rnd() * 2 })));
  S.ots = [['Cambiar luminaria en zona de calentamiento', 'Baja', 1800], ['Reapretar volúmenes del desplome', 'Alta', 0], ['Fuga en regadera de vestidor', 'Media', 3200], ['Servicio anual de autoasegurador', 'Alta', 9500], ['Pintar muro de recepción', 'Baja', 4100], ['Filtro de aire saturado', 'Media', 2600]].map(([t, prio, costo], i) => ({ id: 'OT-' + String(i + 1).padStart(4, '0'), t, prio, costo, sede: SEDES[i], estado: OT[i % 3], f: ago(int(1, 14)) }));
  S.cands = Array.from({ length: 9 }, (_, i) => ({ id: 'C-' + (i + 1), nombre: nombre(), puesto: pick(['Coach', 'Recepción', 'Técnico de cuerdas', 'Route setter', 'Barista y tienda']), sede: pick(SEDES), estado: EMBUDO[i % 4], f: ago(int(1, 20)) }));
  S.eventos = [['Festival de Boulder', 'Escandón', 16, 150, 60000], ['Noche de Escalada', 'Monterrey', 5, 80, 18000], ['Copa Kids', 'Puebla', 27, 60, 22000], ['Limpieza de Roca', 'Satélite', 34, 40, 9000]].map(([n, sede, d, cupo, pres], i) => ({ id: i + 1, n, sede, f: ago(-d), cupo, ins: int(cupo * .3, cupo * .95), pres, gasto: Math.round(pres * (.2 + rnd() * .7)), tareas: { 'Permisos y seguro': rnd() < .7, 'Jueces y staff': rnd() < .5, 'Montaje de rutas': rnd() < .3, 'Difusión': rnd() < .7 } }));
  S.quejas = [['Limpieza', 'Faltaba papel en el vestidor por la tarde.', 5], ['Rutas', 'Me gustaría más variedad de problemas fáciles.', 2], ['Equipo', 'Zapatos de renta talla 26 muy gastados.', 6], ['Clases', 'Excelente explicación en la clase introductoria.', 1], ['Instalaciones', 'Hace calor en la zona de entrenamiento.', 3]].map(([tema, t, d], i) => ({ tema, t, f: ago(d), sede: SEDES[(i * 2 + 1) % 6], resp: null }));
}
