/* ---------- Áreas de negocio: definen el lobby y el menú lateral ---------- */
const trazo = d => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const AREAS = [
  { id: 'clientes', n: 'Recepción y socios', d: 'Entradas, cobros, membresías y clases', ico: trazo('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 5a3.5 3.5 0 0 1 0 6.5M18 14.500c2 .8 3.200 2.700 3.500 5.500"/>'), v: ['acceso', 'socios', 'caja', 'clases', 'eventos', 'calidad'] },
  { id: 'seguridad', n: 'Muros y seguridad', d: 'Inspecciones, equipo, rutas y mantenimiento', ico: trazo('<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M8.500 12l2.500 2.500 4.500-5"/>'), v: ['muros', 'equipo', 'rutas', 'mantenimiento', 'checklists'] },
  { id: 'personas', n: 'Personas', d: 'Plantilla, turnos, nómina y capacitación', ico: trazo('<rect x="4" y="3" width="16" height="18" rx="3"/><circle cx="12" cy="10" r="2.800"/><path d="M7.500 17.500c.6-2.300 2.200-3.500 4.500-3.500s3.900 1.200 4.500 3.500"/>'), v: ['empleados', 'turnos', 'asistencia', 'vacaciones', 'nomina', 'certificaciones', 'reclutamiento'] },
  { id: 'abasto', n: 'Compras y proveedores', d: 'Del stock mínimo al pago de la factura', ico: trazo('<path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8"/>'), v: ['compras', 'proveedores', 'pagos'] },
  { id: 'direccion', n: 'Dirección', d: 'Resultados, objetivos y registro de acciones', ico: trazo('<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'), v: ['tablero', 'finanzas', 'okrs', 'bitacora'] }
];
const areaDe = v => AREAS.find(a => a.v.includes(v) || 'area-' + a.id === v);
const areasVisibles = () => AREAS.map(a => ({ ...a, v: a.v.filter(permitido) })).filter(a => a.v.length);
const nombreDe = v => MENU.find(m => m[0] === v)?.[1];
const UNA_SEDE = ['acceso', 'caja', 'clases', 'turnos', 'checklists'];

/* Qué es cada módulo y su dato vivo */
const FICHAS = {
  acceso: ['Valida y registra quién entra', () => `${dentro(sedeOp()).length} dentro en ${sedeOp()}`],
  socios: ['Vigencias, renovaciones y responsivas', () => `${enSede(S.socios).filter(vigente).length} vigentes`],
  caja: ['Cobra y haz el corte', () => `${ventasHoy(sedeOp()).length} tickets hoy en ${sedeOp()}`],
  clases: ['Horario, cupos y lista de espera', () => `${enSede(S.clases).filter(c => c.dia === hoyIdx()).length} clases hoy`],
  eventos: ['Cupo, presupuesto y preparación', () => `${enSede(S.eventos).filter(e => dias(e.f) <= 0).length} próximos`],
  calidad: ['Responde quejas y comentarios', () => `${enSede(S.quejas).filter(q => !q.resp).length} sin responder`],
  muros: ['Mapa e inspección por zona', () => `${enSede(S.muros).filter(m => dias(m.ultima) <= m.cada).length} de ${enSede(S.muros).length} zonas al día`],
  equipo: ['Cada pieza, su rotación y su encargado', () => `${enSede(S.eq).filter(e => e.estado !== 'Retirado').length} piezas en servicio`],
  rutas: ['Problemas, grados y renovación', () => `${enSede(S.rutas).filter(r => !r.retirada).length} problemas activos`],
  mantenimiento: ['Órdenes de trabajo por etapa', () => `${enSede(S.ots).filter(o => o.estado !== 'Terminada').length} órdenes abiertas`],
  checklists: ['Rutinas diarias por sede', () => `${avanceSede(sedeOp(), hoy())}% hoy en ${sedeOp()}`],
  empleados: ['Tarjeta, historial y sueldo', () => `${activos().length} personas activas`],
  turnos: ['Quién trabaja y qué falta cubrir', () => { const n = huecos(sedeOp()); return n ? `${n} turnos sin cubrir en ${sedeOp()}` : `Semana cubierta en ${sedeOp()}`; }],
  asistencia: ['Entradas, retardos y faltas de hoy', () => `${enTurno()} trabajando ahora`],
  vacaciones: ['Aprueba solicitudes y revisa empalmes', () => `${S.sols.filter(s => s.estado === 'Pendiente').length} solicitudes`],
  nomina: ['Cálculo quincenal y recibos', () => `${mxn(Math.round(activos().reduce((t, e) => t + calc(e).neto, 0))).replace('.00', '')} netos`],
  certificaciones: ['Vigencias por persona', () => `${certsPor('bad').length} vencidas`],
  reclutamiento: ['Del currículum a la contratación', () => `${enSede(S.cands).filter(c => !['Contratado', 'Descartado'].includes(c.estado)).length} en proceso`],
  compras: ['Aprueba, ordena y recibe equipo', () => `${enSede(S.reqs).filter(r => r.estado !== 'Recibida').length} requisiciones abiertas`],
  proveedores: ['Expediente y datos bancarios', () => `${S.provs.filter(p => p.estado === 'Activo').length} activos`],
  pagos: ['Facturas por vencimiento', () => `${mxn(Math.round(cuentas().filter(c => !c.pagada).reduce((t, c) => t + c.monto, 0))).replace('.00', '')} por pagar`],
  tablero: ['Comparativo entre sedes', () => `${SEDES.length} sedes`],
  finanzas: ['Estado de resultados por sede', () => { const r = (SEDE === 'Todas' ? SEDES : [SEDE]).map(resultado), i = r.reduce((t, x) => t + x.ing, 0); return `${Math.round(100 * r.reduce((t, x) => t + x.util, 0) / i)}% de margen`; }],
  okrs: ['Objetivos y desempeño por área', () => `${OKRS.length} objetivos`],
  bitacora: ['Quién hizo qué y cuándo', () => `${S.log.length} acciones`]
};
const ACCIONES = [['Registrar entrada', 'acceso', '#qa'], ['Cobrar', 'caja'], ['Alta de socio', 'socios', '#as'], ['Reportar incidente', 'muros', '#inc'], ['Llenar checklist', 'checklists'], ['Nueva orden de trabajo', 'mantenimiento', '#not'], ['Alta de empleado', 'empleados', '#alta'], ['Alta de proveedor', 'proveedores', '#np']];

const filaPend = p => `<button class="pend" data-ir="${p.i}"><b class="${p.k}">${p.n}</b><span>${p.t}</span>${pill(p.k === 'bad' ? '! Urgente' : p.k === 'warn' ? 'Pendiente' : 'Oportunidad', p.k)}<em>Resolver →</em></button>`;
const conIndice = () => pendientes().map((p, i) => ({ ...p, i }));
/* Cada pendiente abre su módulo ya filtrado en lo que hay que resolver */
const bindPend = () => al('[data-ir]', x => { const p = pendientes()[x.dataset.ir]; p.f?.(); location.hash = p.v; });

VIEWS.inicio = {
  html() {
    const ps = conIndice(), h = new Date().getHours();
    return `<div class="hola"><h1>${h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'}</h1><p>¿A qué área quieres entrar?</p><button class="buscar" id="lb">${trazo('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>')}<span>Busca una persona, socio, equipo o módulo</span></button></div>
      <div class="areas">${areasVisibles().map(a => {
        const suyos = ps.filter(p => a.v.includes(p.v)), urg = suyos.filter(p => p.k === 'bad').length;
        return `<section class="card area"><a class="titulo" href="#area-${a.id}">${a.ico}<div><h2>${a.n}</h2><p>${a.d}</p></div></a><p>${urg ? pill(urg === 1 ? '1 asunto urgente' : `${urg} asuntos urgentes`, 'bad') : suyos.length ? pill(suyos.length === 1 ? '1 pendiente' : `${suyos.length} pendientes`, 'warn') : pill('Al día', 'ok')}</p><div class="mods">${a.v.map(v => `<a href="#${v}">${nombreDe(v)}</a>`).join('')}</div></section>`;
      }).join('')}</div>
      <div class="grid g2"><div class="card"><h2>Para resolver hoy</h2>${ps.slice(0, 6).map(filaPend).join('') || '<p>Todo en orden.</p>'}${ps.length > 6 ? '<br><a href="#atencion">Ver todos los pendientes</a>' : ''}</div>
      <div class="card"><h2>Acciones rápidas</h2><div class="rapidas">${ACCIONES.filter(a => permitido(a[1])).map(a => `<button data-ac="${ACCIONES.indexOf(a)}">${a[0]}</button>`).join('')}</div></div></div>`;
  },
  bind() {
    $('#lb').onclick = buscar; bindPend();
    al('[data-ac]', x => {
      const [, v, sel] = ACCIONES[x.dataset.ac]; location.hash = v;
      if (sel) addEventListener('hashchange', () => { const b = $(sel); b?.tagName === 'INPUT' ? b.focus() : b?.click(); }, { once: true });
    });
  }
};
AREAS.forEach(a => VIEWS['area-' + a.id] = {
  html() {
    const vs = a.v.filter(permitido), ps = conIndice().filter(p => vs.includes(p.v));
    return head(a.n, a.d) + `<div class="grid g3">${vs.map(v => { const n = ps.filter(p => p.v === v && p.k); return `<a class="card click modulo" href="#${v}"><h2>${nombreDe(v)}${n.length ? `<span class="punto ${n.some(p => p.k === 'bad') ? '' : 'warn'}" title="Tiene pendientes"></span>` : ''}</h2><p>${FICHAS[v][0]}</p><b>${FICHAS[v][1]()}</b></a>`; }).join('')}</div>${ps.length ? `<div class="card"><h2>Pendientes del área</h2>${ps.map(filaPend).join('')}</div>` : ''}`;
  },
  bind: bindPend
});
VIEWS.atencion = { html: () => head('Centro de atención', `Todo lo que pide acción hoy para el rol ${ROL}`) + `<div class="card">${conIndice().map(filaPend).join('') || '<p>Todo en orden.</p>'}</div>`, bind: bindPend };

function pintaNav(id) {
  const a = areaDe(id), marca = `<a class="brand" href="#inicio">${logo}<div>Adamanta<small>Operación interna</small></div></a>`;
  document.querySelector('.shell').classList.toggle('lobby', !a);
  if (!a) { $('#nav').innerHTML = ''; return marca; }
  const ps = pendientes();
  $('#nav').innerHTML = `${marca}<a class="volver" href="#inicio">← Todas las áreas</a><h4>${a.n}</h4><a href="#area-${a.id}" class="${id === 'area-' + a.id ? 'on' : ''}">Resumen</a>${a.v.filter(permitido).map(v => { const p = ps.filter(x => x.v === v && x.k); return `<a href="#${v}" class="${v === id ? 'on' : ''}">${nombreDe(v)}${p.length ? `<span class="punto ${p.some(x => x.k === 'bad') ? '' : 'warn'}" title="Tiene pendientes"></span>` : ''}</a>`; }).join('')}`;
  const on = $('#nav .on'); if (on) $('#nav').scrollLeft = on.offsetLeft - 60; /* en celular, la pestaña activa siempre a la vista */
  return `<nav class="migas" aria-label="Ruta"><a href="#inicio">Inicio</a> <i>/</i> <a href="#area-${a.id}">${a.n}</a>${nombreDe(id) ? ` <i>/</i> <span>${nombreDe(id)}</span>` : ''}</nav>`;
}
const chipsSede = id => UNA_SEDE.includes(id) ? `<div class="tabs">${SEDES.map(s => `<button data-sd="${s}" class="${s === sedeOp() ? 'on' : ''}">${s}</button>`).join('')}</div>` : '';

/* ---------- Equipo: pestaña con todo lo que hay que atender, de cualquier tipo ---------- */
const equipoBase = VIEWS.equipo.html;
VIEWS.equipo.html = () => {
  const l = enSede(S.eq).filter(e => estadoEq(e)[1] === 'bad').sort((a, b) => (dias(b.ultima) - tipo(b.tipo).rota) - (dias(a.ultima) - tipo(a.tipo).rota)), t = `<button data-tipo="atender" class="${TIPO === 'atender' ? 'on' : ''}">Por atender (${l.length})</button>`;
  if (TIPO !== 'atender') return equipoBase().replace('<div class="tabs">', `<div class="tabs">${t}`);
  return head('Equipo y rotación', 'Todo lo vencido, lo más atrasado primero') + `<div class="tabs">${t}${CATALOGO.map(x => `<button data-tipo="${x.id}">${x.n}</button>`).join('')}</div><div class="card">${table(['Serie', 'Equipo', 'Sede', 'Problema', 'Encargado', ''], l.map(e => { const fin = dias(e.compra) >= tipo(e.tipo).vida; return `<tr><td><button class="link" data-eq="${e.id}">${e.id}</button></td><td>${tipo(e.tipo).n}</td><td>${e.sede}</td><td>${pill(estadoEq(e)[0], 'bad')}<small>${fin ? '' : `${dias(e.ultima) - tipo(e.tipo).rota} días de atraso`}</small></td><td>${esc(responsable(e.sede, e.id).nombre)}</td><td class="row">${fin ? '' : `<button class="sm pri" data-rotar="${e.id}">Rotar</button>`}<button class="sm" data-retirar="${e.id}">Retirar</button></td></tr>`; }))}</div>`;
};

/* ---------- Precisión: presencia según el reloj y cobertura de turnos ---------- */
const minutos = h => +h.slice(0, 2) * 60 + +h.slice(3);
const enTurno = () => activos().filter(e => { const a = asistencia(e), m = minutos(ahora()); return a.llegada && m >= minutos(a.llegada) && m < minutos(a.turno) + 480; }).length;
const huecos = sede => { const l = S.emps.filter(e => !e.baja && e.sede === sede); return DIAS.reduce((n, _, i) => i < hoyIdx() ? n : n + ['M', 'T'].reduce((m, t) => m + Math.max(0, MIN_TURNO - l.filter(e => turnoDe(e, i) === t).length), 0), 0); }; /* personas que faltan de hoy al domingo */

/* La demo no envejece: al volver otro día, todas sus fechas se recorren y tus cambios se conservan */
function alDia() {
  const n = S.base ? dias(S.base) : 0;
  if (n > 0) S = JSON.parse(JSON.stringify(S).replace(/\b20\d\d-\d\d-\d\d\b/g, d => masDias(d, n)));
  S.base = hoy();
}
const VISTA = 'adamanta-ops-vista';
const guardaVista = () => { try { localStorage.setItem(VISTA, JSON.stringify([SEDE, ROL])); } catch { /* solo comodidad */ } };
function leeVista() { try { const [s, r] = JSON.parse(localStorage.getItem(VISTA)); if (SEDES.includes(s)) SEDE = s; if (r in ROLES) ROL = r; } catch { /* primera visita */ } }
