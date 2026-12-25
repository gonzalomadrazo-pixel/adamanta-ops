/* Asistencia simulada y estable por persona y día */
function asistencia(e) {
  if (e.vac && e.vac[0] <= hoy() && hoy() <= e.vac[1]) return { estado: 'Vacaciones', k: '' };
  const t = turnoDe(e, hoyIdx());
  if (t === 'D') return { estado: 'Descanso', k: '' };
  const h = hash(e.id + hoy()) % 100, hora = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const turno = t === 'M' ? 420 : 840;
  if (h >= 3 && minutos(ahora()) < turno - 10) return { estado: 'Por entrar', k: '', turno: hora(turno) };
  if (h < 3) return { estado: 'Incapacidad', k: '', turno: hora(turno) };
  if (h < 6) return { estado: 'Falta', k: 'bad', turno: hora(turno) };
  if (h < 17) return { estado: 'Retardo', k: 'warn', turno: hora(turno), llegada: hora(turno + 11 + h), min: 11 + h };
  return { estado: 'A tiempo', k: 'ok', turno: hora(turno), llegada: hora(turno - h % 9) };
}
const retardosQ = e => hash(e.id + 'ret') % 5;
const antiguedad = e => { const d = dias(e.alta) - (e.baja ? dias(e.baja) : 0), a = Math.floor(d / 365), m = Math.floor(d % 365 / 30.4); return a ? `${a} a ${m} m` : `${m} meses`; };
const vacDerecho = e => { const a = Math.floor(dias(e.alta) / 365); return a < 1 ? 0 : a <= 5 ? 10 + a * 2 : 20 + Math.ceil((a - 5) / 5) * 2; };
const score = e => Math.round(e.kpis.reduce((t, k) => t + Math.min(110, 100 * k.v / k.m), 0) / e.kpis.length);

/* ISR mensual (tarifa 2025) e IMSS obrero aproximado. Cálculo ilustrativo, sin subsidio al empleo. */
const ISR = [[0.01, 0, 1.92], [746.05, 14.32, 6.4], [6332.06, 371.83, 10.88], [11128.02, 893.63, 16], [12935.83, 1182.88, 17.92], [15487.72, 1640.18, 21.36], [31236.50, 5004.12, 23.52], [49233.01, 9236.89, 30], [93993.91, 22665.17, 32], [125325.21, 32691.18, 34], [375975.62, 117912.32, 35]];
const isr = m => { const [li, cuota, p] = [...ISR].reverse().find(r => m >= r[0]) || ISR[0]; return cuota + (m - li) * p / 100; };
function calc(e) {
  const cerrada = nomActual().c?.[e.id]; if (cerrada) return cerrada; /* nómina autorizada: importes congelados */
  const base = e.bruto / 2, s = score(e);
  const bono = s >= 95 ? base * .08 : s >= 88 ? base * .04 : 0;
  const desc = Math.floor(retardosQ(e) / 3) * e.bruto / 30; /* 3 retardos = 1 día */
  const { extra, prestamo } = extrasNom(e), bruto = Math.max(0, base + bono + extra - desc);
  const imp = bruto ? isr(bruto * 2) / 2 : 0, imss = base * 1.0493 * .02375;
  return { mensual: e.bruto, base, bono, extra, prestamo, desc, bruto, isr: imp, imss, neto: bruto - imp - imss - prestamo };
}
const netoMensual = e => e.bruto - isr(e.bruto) - e.bruto * 1.0493 * .02375;

function ficha(id) {
  const e = S.emps.find(x => x.id === id), c = calc(e), a = e.baja ? { estado: 'Baja', k: 'bad' } : asistencia(e);
  const f = (l, v) => `<div><small>${l}</small><b>${v}</b></div>`;
  modal(`<div class="who">${avatar(e, 'lg')}<div><h2 style="margin:0">${esc(e.nombre)}</h2>${esc(e.puesto)} · ${e.sede}<br>${pill(a.estado, a.k)} <span class="pill">${e.id}</span></div></div>
  <div class="facts">${f('Alta', fecha(e.alta))}${f('Baja', e.baja ? fecha(e.baja) : '—')}${f('Antigüedad', antiguedad(e))}${f('Área', e.area)}${f('Bruto mensual', mxn(e.bruto))}${f('Neto mensual aprox.', mxn(netoMensual(e)))}${f('Vacaciones', `${Math.max(0, vacDerecho(e) - e.vacUsados)} de ${vacDerecho(e)} días`)}${f('Desempeño', score(e) + '%')}${f('Retardos en quincena', retardosQ(e))}${f('Teléfono', e.tel)}${f('Correo', e.mail)}${f('Neto esta quincena', e.baja ? '—' : mxn(c.neto))}</div>
  <h3>Historial de puestos y sueldo</h3><div class="time">${[...e.hist].reverse().map(h => `<p><b>${fecha(h.f)}</b> · ${h.nota}<br>${esc(h.puesto)} — ${mxn(h.bruto)} brutos</p>`).join('')}</div>
  <h3>KPIs del trimestre</h3>${table(['KPI', 'Real', 'Meta', 'Avance'], e.kpis.map(k => `<tr><td>${k.n}</td><td class="num">${k.v}</td><td class="num">${k.m}</td><td>${bar(100 * k.v / k.m, k.v >= k.m ? 'ok' : '')}</td></tr>`))}
  ${e.baja ? '' : `<br><div class="row"><label class="btn">Subir foto<input type="file" accept="image/*" id="ef" hidden></label><button class="pri" id="rec">Recibo de nómina</button><button id="asc">Ascenso o ajuste</button><button id="vac">Programar vacaciones</button><button id="baja">Dar de baja</button></div>`}`);
  if (e.baja) return;
  $('#ef').onchange = ev => foto(ev.target, d => { e.foto = d; setTimeout(() => ficha(id)); });
  $('#baja').onclick = () => { if (confirm(tr(`¿Dar de baja a ${e.nombre}?`))) { e.baja = hoy(); anotar('Personas', `Baja de ${e.id}`); save(); modal(); render(); } };
  $('#rec').onclick = () => recibo(id);
  $('#asc').onclick = () => formEmp(e);
  $('#vac').onclick = () => {
    modal(`<h2>Vacaciones · ${esc(e.nombre)}</h2><form id="f" class="form"><label>Desde<input type="date" name="a" required></label><label>Hasta<input type="date" name="b" required></label><button class="pri">Guardar</button></form>`);
    $('#f').onsubmit = ev => {
      ev.preventDefault(); const { a, b } = Object.fromEntries(new FormData(ev.target));
      const n = Math.round((new Date(b) - new Date(a)) / DAY) + 1;
      if (n < 1 || n > vacDerecho(e) - e.vacUsados) return toast('Rango inválido o sin saldo suficiente.');
      e.vac = [a, b]; e.vacUsados += n; save(); render(); ficha(id);
    };
  };
}

function formEmp(e) {
  modal(`<h2>${e ? 'Ascenso o ajuste · ' + esc(e.nombre) : 'Alta de empleado'}</h2><form id="f" class="form">${e ? '' : `<label>Nombre completo<input name="nombre" required></label><label>Sede<select name="sede">${SEDES.map(s => `<option>${s}</option>`).join('')}</select></label>`}<label>Puesto<select name="puesto">${Object.keys(PUESTOS).map(p => `<option ${e?.puesto === p ? 'selected' : ''}>${p}</option>`).join('')}</select></label><label>Sueldo bruto mensual<input type="number" name="bruto" min="8000" step="100" value="${e?.bruto ?? 11000}" required></label><button class="pri">Guardar</button></form>`);
  $('#f').onsubmit = ev => {
    ev.preventDefault(); const d = Object.fromEntries(new FormData(ev.target)), bruto = +d.bruto, area = PUESTOS[d.puesto][0];
    if (e) {
      e.hist.push({ f: hoy(), puesto: d.puesto, bruto, nota: d.puesto !== e.puesto ? 'Cambio de puesto' : 'Ajuste salarial' });
      if (area !== e.area) e.kpis = KPI_AREA[area].map(n => ({ n, v: 90, m: 90 }));
      Object.assign(e, { puesto: d.puesto, area, bruto });
    } else {
      const id = 'AD-' + String(S.emps.length + 1).padStart(3, '0');
      S.emps.push({ id, ...d, area, bruto, alta: hoy(), baja: null, vac: null, vacUsados: 0, foto: null, tel: '55 0000 0000', mail: `${id.toLowerCase()}@adamanta.example`, hist: [{ f: hoy(), puesto: d.puesto, bruto, nota: 'Ingreso' }], kpis: KPI_AREA[area].map(n => ({ n, v: 90, m: 90 })) });
    }
    anotar('Personas', e ? `Cambio de puesto o sueldo ${e.id}` : 'Alta de empleado'); save(); modal(); render(); toast('Guardado.');
  };
}

let Q = '', VERBAJAS = false;
const tarjetas = () => enSede(S.emps).filter(e => !!e.baja === VERBAJAS && `${e.nombre} ${e.puesto} ${tr(e.puesto)} ${e.id}`.toLowerCase().includes(Q.toLowerCase())).map(e => {
  const a = e.baja ? { estado: 'Baja', k: 'bad' } : asistencia(e);
  return `<div class="card click" data-emp="${e.id}"><div class="who">${avatar(e)}<div><b>${esc(e.nombre)}</b><small>${esc(e.puesto)} · ${e.sede}</small></div></div><p style="margin-top:10px">${pill(a.estado, a.k)} <span class="pill">${antiguedad(e)}</span> <span class="pill">KPI ${score(e)}%</span></p></div>`;
}).join('') || '<p>Sin resultados.</p>';
const bindEmp = () => document.querySelectorAll('[data-emp]').forEach(c => c.onclick = () => ficha(c.dataset.emp));

VIEWS.empleados = {
  html: () => head('Empleados', `${activos().length} activos · ${enSede(S.emps).filter(e => e.baja).length} bajas`, `<input id="q" placeholder="Buscar nombre, puesto o ID" value="${esc(Q)}"><button id="bj">${VERBAJAS ? 'Ver activos' : 'Ver bajas'}</button><button class="pri" id="alta">Alta de empleado</button>`) + `<div class="grid g3" id="cards">${tarjetas()}</div>`,
  bind() {
    bindEmp();
    $('#q').oninput = e => { Q = e.target.value; $('#cards').innerHTML = tarjetas(); bindEmp(); };
    $('#bj').onclick = () => { VERBAJAS = !VERBAJAS; render(); };
    $('#alta').onclick = () => formEmp();
  }
};

VIEWS.asistencia = {
  html() {
    const l = activos().map(e => [e, asistencia(e)]), n = s => l.filter(x => x[1].estado === s).length;
    const orden = ['Falta', 'Retardo', 'Incapacidad', 'Vacaciones', 'Descanso', 'Por entrar', 'A tiempo'];
    return head('Asistencia de hoy', 'Registro simulado de entradas') +
      `<div class="grid g4">${['A tiempo', 'Retardo', 'Falta', 'Vacaciones', 'Incapacidad', 'Descanso', 'Por entrar'].map(s => kpi(s, n(s))).join('')}</div><div class="card">${table(['Persona', 'Sede', 'Turno', 'Entrada', 'Estado'], l.sort((a, b) => orden.indexOf(a[1].estado) - orden.indexOf(b[1].estado)).map(([e, a]) => `<tr class="click" data-emp="${e.id}"><td><div class="who">${avatar(e)}<div>${esc(e.nombre)}<small>${esc(e.puesto)}</small></div></div></td><td>${e.sede}</td><td>${a.turno || '—'}</td><td>${a.llegada || '—'}</td><td>${pill(a.estado + (a.min ? ` +${a.min} min` : ''), a.k)}</td></tr>`))}</div>`;
  },
  bind: bindEmp
};

function csv() {
  const celda = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const rows = [['ID', 'Nombre', 'Puesto', 'Sede', 'Base', 'Bono', 'Incidencias', 'Descuento', 'ISR', 'IMSS', 'Préstamo', 'Neto'], ...activos().map(e => { const c = calc(e); return [e.id, e.nombre, e.puesto, e.sede, ...[c.base, c.bono, c.extra, c.desc, c.isr, c.imss, c.prestamo, c.neto].map(n => n.toFixed(2))]; })];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(v => celda(tr(String(v)))).join(',')).join('\n')], { type: 'text/csv' }));
  a.download = `nomina-demo-${hoy()}.csv`; a.click(); URL.revokeObjectURL(a.href);
}
VIEWS.nomina = {
  html() {
    const l = activos().map(e => [e, calc(e)]), s = k => l.reduce((t, x) => t + x[1][k], 0);
    return head('Nómina quincenal', 'Base + bono por KPI − retardos − ISR − IMSS. Ilustrativa, no usar para pagos reales.', '<button class="pri" id="csv">Exportar CSV</button>') +
      `<div class="grid g4">${kpi('Percepciones', mxn(s('bruto')))}${kpi('Bonos por desempeño', mxn(s('bono')))}${kpi('ISR + IMSS retenidos', mxn(s('isr') + s('imss')))}${kpi('Neto a dispersar', mxn(s('neto')))}</div>
      <div class="card">${table(['Persona', 'Base', 'Bono', 'Incidencias', 'Retardos', 'ISR', 'IMSS', 'Neto'], l.map(([e, c]) => `<tr class="click" data-emp="${e.id}"><td>${esc(e.nombre)}<small>${esc(e.puesto)} · ${e.sede}</small></td><td class="num">${mxn(c.base)}</td><td class="num">${mxn(c.bono)}</td><td class="num">${mxn(c.extra - c.prestamo)}</td><td class="num">−${mxn(c.desc)}</td><td class="num">−${mxn(c.isr)}</td><td class="num">−${mxn(c.imss)}</td><td class="num"><b>${mxn(c.neto)}</b></td></tr>`))}</div>`;
  },
  bind() { bindEmp(); $('#csv').onclick = csv; }
};

const OKRS = [
  ['Cero incidentes graves en las sedes', 'Seguridad', [['Inspecciones de muro firmadas a tiempo', 92], ['Equipo fuera de vida útil retirado en 48 h', 88], ['Personal recertificado en rescate', 74]]],
  ['Hacer crecer la comunidad', 'Comercial', [['Socios con auto pago', 81], ['Conversión de clase intro', 63], ['Eventos comunitarios del trimestre', 70]]],
  ['Muros siempre frescos', 'Route setting', [['Zonas renovadas cada 6 semanas', 85], ['Calificación de problemas ≥ 4.5', 91]]],
  ['Operación sin fricciones', 'Operación', [['Checklists completos', 89], ['Requisiciones atendidas en 7 días', 66], ['Cierre mensual en 5 días', 78]]]
];
VIEWS.okrs = {
  html() {
    const emps = activos(), areas = Object.keys(KPI_AREA).map(a => { const l = emps.filter(e => e.area === a); return l.length && [a, Math.round(l.reduce((t, e) => t + score(e), 0) / l.length), l.length]; }).filter(Boolean);
    const top = [...emps].sort((a, b) => score(b) - score(a)).slice(0, 8);
    return head('OKRs y KPIs', 'Trimestre en curso · cifras de demostración') +
      `<div class="grid g2">${OKRS.map(([o, a, krs]) => { const p = Math.round(krs.reduce((t, k) => t + k[1], 0) / krs.length); return `<div class="card">${pill(a)}<h2 style="margin-top:8px">${o} · ${p}%</h2>${krs.map(([k, v]) => `<p>${k} <b style="float:right">${v}%</b></p>${bar(v, v >= 85 ? 'ok' : '')}`).join('')}</div>`; }).join('')}</div>
      <div class="grid g2"><div class="card"><h2>KPI promedio por área</h2>${table(['Área', 'Personas', 'Promedio', ''], areas.map(([a, s, n]) => `<tr><td>${a}</td><td>${n}</td><td class="num">${s}%</td><td>${bar(s, s >= 90 ? 'ok' : '')}</td></tr>`))}</div><div class="card"><h2>Mejor desempeño</h2>${table(['Persona', 'KPI'], top.map(e => `<tr class="click" data-emp="${e.id}"><td><div class="who">${avatar(e)}<div>${esc(e.nombre)}<small>${esc(e.puesto)}</small></div></div></td><td class="num">${score(e)}%</td></tr>`))}</div></div>`;
  },
  bind: bindEmp
};
