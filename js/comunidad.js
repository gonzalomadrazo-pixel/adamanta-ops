/* ---------- Clases: coach disponible, lista de asistencia y clases nuevas ---------- */
const turnoClase = h => +h.slice(0, 2) < 14 ? 'M' : 'T';
/* Motivo por el que alguien no puede dar una clase; vacío si está disponible */
function impide(e, dia, hora, claseId) {
  if (!e || e.baja) return 'Dado de baja';
  const t = turnoDe(e, dia);
  if (t === 'V') return 'De vacaciones';
  if (S.clases.some(c => c.id !== claseId && c.coach === e.id && c.dia === dia && c.hora === hora)) return 'Da otra clase a esa hora';
  if (t !== turnoClase(hora)) return 'Fuera de turno';
  if (requiere(e).some(c => cert(e, c).k === 'bad')) return 'Certificación vencida';
  return '';
}
const coachDe = c => S.emps.find(e => e.id === c.coach);
const sinCoach = () => enSede(S.clases).filter(c => c.dia >= hoyIdx() && impide(coachDe(c), c.dia, c.hora, c.id));
const coaches = sede => S.emps.filter(e => !e.baja && e.area === 'Clases').sort((a, b) => (b.sede === sede) - (a.sede === sede));
const fechaClase = c => masDias(lunes(), c.dia);
const ausencias = id => Object.entries(S.asist).filter(([k, a]) => dias(k.split('|')[1]) <= 30 && a.no.includes(id)).length;
const socioPor = id => S.socios.find(s => s.id === id);
function fichaClase(id) {
  const c = S.clases.find(x => x.id === id), coach = coachDe(c), no = impide(coach, c.dia, c.hora, c.id), k = `${c.id}|${fechaClase(c)}`, lista = S.asist[k], paso = c.dia <= hoyIdx();
  const fila = (sid, t, kk) => `<div class="check">${paso && t === 'Reservado' ? `<input type="checkbox" data-as="${sid}" ${!lista || lista.si.includes(sid) ? 'checked' : ''} aria-label="Asistió">` : ''}<div><span>${esc(socioPor(sid)?.nombre)}</span>${ausencias(sid) ? `<small>${ausencias(sid) === 1 ? '1 ausencia en 30 días' : `${ausencias(sid)} ausencias en 30 días`}</small>` : ''}</div><small>${pill(t, kk)}</small><button class="sm" data-canc="${sid}">Cancelar</button></div>`;
  modal(`<h2>${c.n} · ${DIAS[c.dia]} ${c.hora}</h2><div class="who">${avatar(coach)}<div>${esc(coach.nombre)}<small>Coach</small></div>${no ? pill(no, 'bad') : pill('Disponible', 'ok')}<button class="sm" id="cc">Cambiar coach</button></div>
  <p style="margin:12px 0">${ocup(c)} de ${c.cupo} lugares · ${c.espera.length} en lista de espera</p>${bar(100 * ocup(c) / c.cupo, ocup(c) >= c.cupo ? 'bad' : 'ok')}
  <h3 style="margin-top:16px">${paso ? 'Pasar lista' : 'Reservas'}</h3>${[...c.res.map(s => fila(s, 'Reservado', 'ok')), ...c.espera.map(s => fila(s, 'En espera', 'warn'))].join('') || '<p>Sin reservas con nombre.</p>'}${c.base ? `<p><small>${c.base} lugares apartados en recepción</small></p>` : ''}
  ${paso && c.res.length ? `<br><button class="pri" id="lis">${lista ? 'Actualizar lista' : 'Guardar lista'}</button>` : ''}
  <form id="f" class="row" style="margin-top:14px"><input name="id" required placeholder="ID del socio, ej. S-00012"><button>${ocup(c) >= c.cupo ? 'Agregar a espera' : 'Reservar'}</button></form>`);
  const listo = () => { save(); render(); fichaClase(id); };
  $('#cc').onclick = () => {
    modal(`<h2>Cambiar coach · ${c.n}, ${DIAS[c.dia]} ${c.hora}</h2>${coaches(c.sede).map(e => [e, impide(e, c.dia, c.hora, c.id)]).sort((a, b) => !!a[1] - !!b[1]).slice(0, 12).map(([e, m]) => `<div class="check"><div class="who">${avatar(e)}<div>${esc(e.nombre)}<small>${e.sede}</small></div></div><span style="margin-left:auto">${m ? pill(m, 'warn') : pill('Disponible', 'ok')}</span>${m ? '' : `<button class="sm pri" data-pon="${e.id}">Asignar</button>`}</div>`).join('')}`);
    al('[data-pon]', x => { c.coach = x.dataset.pon; anotar('Clases', `Coach asignado a ${c.n}`); listo(); toast('Coach asignado.'); });
  };
  if ($('#lis')) $('#lis').onclick = () => {
    const m = [...document.querySelectorAll('[data-as]')]; S.asist[k] = { si: m.filter(x => x.checked).map(x => x.dataset.as), no: m.filter(x => !x.checked).map(x => x.dataset.as) };
    S.asist[k].si.forEach(s => { const y = socioPor(s); if (y.visita < fechaClase(c)) y.visita = fechaClase(c); });
    anotar('Clases', `Lista guardada: ${c.n}`); listo(); toast('Lista guardada.');
  };
  $('#f').onsubmit = e => {
    e.preventDefault(); const s = socioPor(new FormData(e.target).get('id').trim().toUpperCase());
    if (!s) return toast('No existe ese socio.'); if (!vigente(s)) return toast('Su membresía no está vigente.'); if (!s.resp) return toast('Falta su carta responsiva.');
    if ([...c.res, ...c.espera].includes(s.id)) return toast('Ya está registrado en esta clase.');
    (ocup(c) >= c.cupo ? c.espera : c.res).push(s.id); anotar('Clases', `${s.id} en ${c.n}`); listo();
    if (ausencias(s.id) >= 2) toast('Ojo: ha faltado a dos o más clases este mes.');
  };
  al('[data-canc]', b => {
    const s = b.dataset.canc, tenia = c.res.includes(s); c.res = c.res.filter(y => y !== s); c.espera = c.espera.filter(y => y !== s);
    if (tenia && c.espera.length && ocup(c) < c.cupo) { c.res.push(c.espera.shift()); toast('Lugar asignado a la lista de espera.'); } listo();
  });
}
const HORAS_CLASE = ['08:00', '10:00', '17:00', '19:00'];
const clasesAntes = { ...VIEWS.clases };
VIEWS.clases = {
  html() {
    const l = S.clases.filter(c => c.sede === sedeOp()), mal = l.filter(c => c.dia >= hoyIdx() && impide(coachDe(c), c.dia, c.hora, c.id));
    let h = clasesAntes.html().replace('<div class="row"></div>', '<div class="row"><button class="pri" id="ncl">Nueva clase</button></div>');
    mal.forEach(c => { h = h.replace(`data-clase="${c.id}"><b>`, `data-clase="${c.id}" class="sinc"><b>! `); });
    return h + (mal.length ? `<div class="card" style="margin-top:18px"><h2>Clases sin coach disponible</h2>${mal.map(c => `<div class="check"><b>${DIAS[c.dia]} ${c.hora}</b><div><span>${c.n}</span><small>${esc(coachDe(c).nombre)}</small></div><span style="margin-left:auto">${pill(impide(coachDe(c), c.dia, c.hora, c.id), 'bad')}</span><button class="sm pri" data-clase="${c.id}">Resolver</button></div>`).join('')}</div>` : '');
  },
  bind() {
    al('[data-clase]', x => fichaClase(+x.dataset.clase));
    $('#ncl').onclick = () => formulario(`Nueva clase · ${sedeOp()}`, `<label>Clase<select name="n">${opciones(['Introducción', 'Técnica', 'Fuerza', 'Kids', 'Yoga', 'Avanzados'])}</select></label><label>Día<select name="dia">${DIAS.map((d, i) => `<option value="${i}">${d}</option>`).join('')}</select></label><label>Hora<select name="hora">${opciones(HORAS_CLASE)}</select></label><label>Cupo<input type="number" name="cupo" min="4" max="30" value="12" required></label>`, d => {
      const sede = sedeOp(), dia = +d.dia;
      if (S.clases.some(c => c.sede === sede && c.dia === dia && c.hora === d.hora)) { toast('Ya hay una clase en ese horario.'); return false; }
      const coach = coaches(sede).find(e => !impide(e, dia, d.hora)); if (!coach) { toast('No hay coach disponible en ese horario.'); return false; }
      S.clases.push({ id: Math.max(...S.clases.map(c => c.id)) + 1, sede, dia, hora: d.hora, n: d.n, coach: coach.id, cupo: +d.cupo, base: 0, res: [], espera: [] });
      anotar('Clases', `Clase nueva en ${sede}`); toast(`Clase creada con ${coach.nombre}.`);
    });
  }
};

/* ---------- Reclutamiento: vacantes, evaluación y oferta ---------- */
const CRITERIOS = ['Experiencia', 'Trato con las personas', 'Criterio de seguridad', 'Conocimiento del puesto'];
const nota = ev => ev ? ev.reduce((a, b) => a + b, 0) / ev.length : 0;
const cubiertas = v => S.cands.filter(c => c.vac === v.id && c.estado === 'Contratado').length;
const vacAbiertas = () => enSede(S.vacantes).filter(v => cubiertas(v) < v.plazas);
const candLento = c => !['Contratado', 'Descartado'].includes(c.estado) && dias(c.mov || c.f) > 10;
function contratar(c) {
  const area = PUESTOS[c.puesto][0], bruto = c.oferta, id = 'AD-' + String(S.emps.length + 1).padStart(3, '0'), v = vacAbiertas().find(x => x.puesto === c.puesto && x.sede === c.sede) || S.vacantes.find(x => x.puesto === c.puesto && x.sede === c.sede && cubiertas(x) < x.plazas);
  if (v) c.vac = v.id;
  S.emps.push({ id, nombre: c.nombre, puesto: c.puesto, sede: c.sede, area, bruto, alta: hoy(), baja: null, vac: null, vacUsados: 0, foto: null, tel: '55 0000 0000', mail: `${id.toLowerCase()}@adamanta.example`, hist: [{ f: hoy(), puesto: c.puesto, bruto, nota: 'Ingreso' }], kpis: KPI_AREA[area].map(n => ({ n, v: 90, m: 90 })) });
  toast(`${c.nombre} ya es ${id}.`);
}
function fichaCand(id) {
  const c = S.cands.find(x => x.id === id), i = EMBUDO.indexOf(c.estado), evalua = ['Entrevista', 'Prueba práctica'].includes(c.estado), base = PUESTOS[c.puesto][1], fin = i < 0 || i === 4;
  modal(`<div class="who">${avatar(c, 'lg')}<div><h2 style="margin:0">${esc(c.nombre)}</h2>${esc(c.puesto)} · ${c.sede}<br>${pill(c.estado, fin && i < 0 ? 'bad' : 'warn')}</div></div>
  ${Object.entries(c.evals || {}).map(([et, ev]) => `<h3 style="margin-top:14px">${et}: ${nota(ev).toFixed(1)} de 5</h3>${CRITERIOS.map((k, j) => `<div class="hbar"><span>${k}</span><div><i style="width:${ev[j] * 14}%"></i><b>${ev[j]}</b></div></div>`).join('')}`).join('')}
  ${c.motivo ? `<p><span>Motivo</span>: <b>${esc(c.motivo)}</b></p>` : ''}${c.oferta ? `<p><span>Sueldo ofrecido</span>: <b>${mxn(c.oferta)}</b></p>` : ''}
  ${fin ? '' : `<form id="f" class="form">${evalua ? CRITERIOS.map((k, j) => `<label>${k}<select name="e${j}" required><option value="">—</option>${[1, 2, 3, 4, 5].map(n => `<option value="${n}">${n}</option>`).join('')}</select></label>`).join('') : c.estado === 'Oferta' ? `<label>Sueldo bruto mensual<input type="number" name="oferta" min="${Math.round(base * .9)}" max="${Math.round(base * 1.2)}" step="any" value="${base}" required></label>` : ''}<button class="pri">${c.estado === 'Oferta' ? 'Oferta aceptada: contratar' : `Pasar a ${EMBUDO[i + 1].toLowerCase()}`}</button></form><button id="des">Descartar</button>`}`);
  if (fin) return;
  $('#f').onsubmit = e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
    if (evalua) { const ev = CRITERIOS.map((_, j) => +d['e' + j]); (c.evals ??= {})[c.estado] = ev; if (nota(ev) < 3 || ev[2] < 3) { save(); fichaCand(id); return toast('Para avanzar necesita promedio de 3 y al menos 3 en criterio de seguridad.'); } }
    if (d.oferta) c.oferta = +d.oferta;
    c.estado = EMBUDO[i + 1]; c.mov = hoy(); if (c.estado === 'Contratado') contratar(c);
    anotar('Reclutamiento', `${c.id}: ${c.estado}`); save(); modal(); render();
  };
  $('#des').onclick = () => formulario('Descartar candidatura', `<label>Motivo<select name="m">${opciones(['No cumple el perfil', 'Rechazó la oferta', 'Sin disponibilidad', 'No asistió'])}</select></label>`, d => { c.motivo = d.m; c.estado = 'Descartado'; anotar('Reclutamiento', `${c.id}: Descartado`); });
}
const reclAntes = { ...VIEWS.reclutamiento };
VIEWS.reclutamiento = {
  html() {
    const vs = enSede(S.vacantes);
    return reclAntes.html().replace('<button class="pri" id="nc">', '<button id="nv">Abrir vacante</button><button class="pri" id="nc">').replace('<div class="kan">', () => `<div class="card" style="margin-bottom:18px"><h2>Vacantes</h2>${table(['Puesto', 'Sede', 'Abierta el', 'Candidatos', 'Cubiertas', 'Estado'], vs.map(v => { const n = cubiertas(v), l = S.cands.filter(c => c.puesto === v.puesto && c.sede === v.sede && EMBUDO.indexOf(c.estado) >= 0 && c.estado !== 'Contratado').length; return `<tr><td><b>${v.puesto}</b></td><td>${v.sede}</td><td>${fecha(v.f)}</td><td>${l}</td><td>${n}/${v.plazas}</td><td>${n >= v.plazas ? pill('Cubierta', 'ok') : l ? pill('En proceso', 'warn') : pill('Sin candidatos', 'bad')}</td></tr>`; }))}</div><div class="kan">`);
  },
  bind() {
    reclAntes.bind(); al('[data-mueve]', x => fichaCand(x.dataset.mueve)); al('[data-cand]', x => fichaCand(x.dataset.cand));
    $('#nv').onclick = () => formulario('Abrir vacante', `<label>Puesto<select name="puesto">${opciones(Object.keys(PUESTOS))}</select></label><label>Sede<select name="sede">${opciones(SEDES, sedeOp())}</select></label><label>Plazas<input type="number" name="plazas" min="1" max="20" value="1" required></label>`, d => { S.vacantes.unshift({ ...d, plazas: +d.plazas, id: 'V-' + (S.vacantes.length + 1), f: hoy() }); anotar('Reclutamiento', 'Vacante abierta'); toast('Guardado.'); });
  }
};

/* ---------- Eventos: inscripciones, gastos y cierre con resultado ---------- */
const gastado = e => e.gasto + e.gastos.reduce((t, g) => t + g.m, 0);
const prep = e => { const l = Object.values(e.tareas); return Math.round(100 * l.filter(Boolean).length / l.length); };
const evAtrasado = e => !e.cierre && dias(e.f) <= 0 && dias(e.f) >= -7 && prep(e) < 100;
function fichaEv(id) {
  const e = S.eventos.find(x => x.id === id), ing = e.ins * e.precio, g = gastado(e), paso = dias(e.f) >= 0;
  modal(`<h2>${esc(e.n)}</h2><p>${e.sede} · ${fecha(e.f)}</p>${datos([['Inscripciones', `${e.ins}/${e.cupo}`], ['Precio', mxn(e.precio)], ['Ingresos', mxn(ing)], ['Gastado', mxn(g)], ['Presupuesto', mxn(e.pres)], ['Resultado', mxn(ing - g)]])}
  ${e.cierre ? `<h3>Resultado del evento</h3>${datos([['Asistieron', e.cierre.asis], ['Asistencia', Math.round(100 * e.cierre.asis / (e.ins || 1)) + '%'], ['Costo por asistente', e.cierre.asis ? mxn(g / e.cierre.asis) : '—']])}<p><span>Aprendizaje</span>: <b>${esc(e.cierre.nota)}</b></p>` : `<div class="row"><button class="pri" id="ei1">Inscribir socio</button><button id="ei2">Registrar gasto</button>${paso ? '<button id="ei3">Cerrar evento</button>' : ''}</div>`}
  <h3 style="margin-top:16px">Gastos</h3>${e.gastos.map(x => `<div class="check"><span>${esc(x.c)}</span><b style="margin-left:auto">${mxn(x.m)}</b></div>`).join('')}<p><small><span>Gastos anteriores</span>: <b>${mxn(e.gasto)}</b></small></p>`);
  if (e.cierre) return;
  $('#ei1').onclick = () => formulario(`Inscribir a ${e.n}`, '<label>ID del socio<input name="id" required placeholder="S-00012"></label>', d => {
    const s = socioPor(d.id.trim().toUpperCase()), no = !s ? 'No existe ese socio.' : e.lista.includes(s.id) ? 'Ya está inscrito.' : e.ins >= e.cupo ? 'El evento está lleno.' : '';
    if (no) { toast(no); return false; } e.lista.push(s.id); e.ins++; anotar('Eventos', `${s.id} inscrito en evento`); toast('Inscripción guardada.');
  });
  $('#ei2').onclick = () => formulario('Registrar gasto', '<label>Concepto<input name="c" required maxlength="80"></label><label>Monto<input type="number" name="m" min="1" step="0.01" required></label>', d => {
    if (gastado(e) + +d.m > e.pres && ROL !== 'Dirección') { toast('Pasa del presupuesto: lo debe registrar Dirección.'); return false; }
    e.gastos.push({ c: d.c, m: +d.m }); anotar('Eventos', `Gasto de ${mxn(+d.m)} en evento`); toast(gastado(e) > e.pres ? 'Gasto guardado. El evento ya pasó su presupuesto.' : 'Guardado.');
  });
  if ($('#ei3')) $('#ei3').onclick = () => formulario('Cerrar evento', `<label>Asistieron<input type="number" name="a" min="0" max="${e.ins}" step="1" required></label><label>Aprendizaje para el próximo<textarea name="n" rows="3" required></textarea></label>`, d => { e.cierre = { asis: +d.a, nota: d.n.trim() }; anotar('Eventos', 'Evento cerrado'); toast('Evento cerrado.'); });
}
const evAntes = { ...VIEWS.eventos };
VIEWS.eventos = {
  html: () => evAntes.html().replace('<div class="row"></div>', '<div class="row"><button class="pri" id="nev">Nuevo evento</button></div>'),
  bind() {
    evAntes.bind(); al('[data-evf]', x => fichaEv(+x.dataset.evf));
    $('#nev').onclick = () => formulario('Nuevo evento', `<label>Nombre<input name="n" required maxlength="60"></label><label>Sede<select name="sede">${opciones(SEDES, sedeOp())}</select></label><label>Fecha<input type="date" name="f" min="${hoy()}" required></label><label>Cupo<input type="number" name="cupo" min="1" value="60" required></label><label>Precio<input type="number" name="precio" min="0" value="200" required></label><label>Presupuesto<input type="number" name="pres" min="1" value="15000" required></label>`, d => {
      S.eventos.push({ id: Math.max(0, ...S.eventos.map(e => e.id)) + 1, n: d.n, sede: d.sede, f: d.f, cupo: +d.cupo, precio: +d.precio, pres: +d.pres, ins: 0, gasto: 0, gastos: [], lista: [], tareas: { 'Permisos y seguro': false, 'Jueces y staff': false, 'Montaje de rutas': false, 'Difusión': false } }); anotar('Eventos', 'Evento nuevo'); toast('Guardado.');
    });
  }
};

/* ---------- Asistencia: cada falta o retardo se justifica o pasa a nómina ---------- */
const claveJ = e => `${e.id}|${hoy()}`;
const porJustificar = () => activos().filter(e => ['Falta', 'Retardo'].includes(asistencia(e).estado) && !S.just[claveJ(e)]);
/* Los retardos justificados no cuentan para el descuento */
const retNetos = e => Math.max(0, retardosQ(e) - Object.entries(S.just || {}).filter(([k, j]) => k.startsWith(e.id + '|') && j.per === periodo() && j.t === 'Retardo' && j.d === 'Justificado').length);
const accionAsis = (e, a) => !['Falta', 'Retardo'].includes(a.estado) ? '' : S.just[claveJ(e)] ? pill(S.just[claveJ(e)].d, 'ok') : `<button class="sm" data-just="${e.id}">Resolver</button>`;
function justificar(id) {
  const e = S.emps.find(x => x.id === id), a = asistencia(e), falta = a.estado === 'Falta';
  modal(`<h2>${a.estado} · ${esc(e.nombre)}</h2><p>${falta ? 'Una falta sin justificar descuenta un día en la nómina.' : `Lleva ${retNetos(e)} retardos en la quincena. Cada 3 descuentan un día.`}</p><form id="f" class="form"><label>Motivo<input name="m" required maxlength="140"></label><button class="pri">Justificar</button></form><button id="nj">${falta ? 'Sin justificar: descontar un día' : 'Sin justificar: dejar el retardo'}</button>`);
  const fin = (d, m) => { S.just[claveJ(e)] = { d, m, t: a.estado, per: periodo() }; anotar('Asistencia', `${a.estado} de ${e.id}: ${d}`); save(); modal(); render(); toast('Guardado.'); };
  const cerrada = () => nomActual().estado !== 'Borrador' && (toast('La nómina ya no está en borrador. Pide que la devuelvan o la reabran.'), true);
  $('#f').onsubmit = ev => { ev.preventDefault(); if (!cerrada()) fin('Justificado', ev.target.m.value.trim()); };
  $('#nj').onclick = () => { if (falta) { if (cerrada()) return; S.noved.push({ emp: id, tipo: 'Falta sin goce', n: 1, per: periodo() }); fin('En nómina', ''); } else fin('Sin justificar', ''); };
}
const asisAntes = { ...VIEWS.asistencia };
VIEWS.asistencia = { html: asisAntes.html, bind() { asisAntes.bind(); al('[data-just]', (x, ev) => { ev.stopPropagation(); justificar(x.dataset.just); }); } };

/* ---------- OKRs: cada resultado se calcula con los datos de su módulo ---------- */
const pct = (a, f) => a.length ? Math.round(100 * a.filter(f).length / a.length) : 100;
const okrsVivos = () => {
  const cl = enSede(S.clases), ev = enSede(S.eventos), sedes = SEDE === 'Todas' ? SEDES : [SEDE], cupo = l => l.reduce((t, c) => t + c.cupo, 0) || 1, resc = activos().filter(e => requiere(e).includes('Rescate en altura'));
  return [
    ['Cero incidentes graves en las sedes', 'Seguridad', [['Zonas de muro con inspección al día', pct(enSede(S.muros), m => dias(m.ultima) <= m.cada)], ['Equipo con rotación y vida útil vigentes', pct(enSede(S.eq).filter(e => e.estado !== 'Retirado'), e => estadoEq(e)[1] !== 'bad')], ['Personal con rescate en altura vigente', pct(resc, e => cert(e, 'Rescate en altura').k !== 'bad')]]],
    ['Hacer crecer la comunidad', 'Comercial', [['Membresías vigentes', pct(enSede(S.socios), vigente)], ['Lugares ocupados en clases', Math.round(100 * cl.reduce((t, c) => t + Math.min(c.cupo, ocup(c)), 0) / cupo(cl))], ['Lugares ocupados en eventos', Math.round(100 * ev.reduce((t, e) => t + e.ins, 0) / cupo(ev))]]],
    ['Muros siempre frescos', 'Route setting', [['Problemas con menos de 6 semanas', pct(enSede(S.rutas).filter(r => !r.retirada), r => dias(r.f) <= VIDA_RUTA)], ['Problemas con calificación de 4 o más', pct(enSede(S.rutas).filter(r => !r.retirada), r => r.cal >= 4)]]],
    ['Operación sin fricciones', 'Operación', [['Checklists completos hoy', Math.round(sedes.reduce((t, s) => t + avanceSede(s, hoy()), 0) / sedes.length)], ['Órdenes de trabajo dentro de plazo', pct(enSede(S.ots).filter(o => o.estado !== 'Terminada'), o => !otTarde(o))], ['Quejas atendidas o en tiempo', pct(enSede(S.quejas), q => q.resp || dias(q.f) <= 3)]]]
  ];
};
const okrsAntes = VIEWS.okrs.html;
VIEWS.okrs.html = () => { OKRS.splice(0, OKRS.length, ...okrsVivos()); return okrsAntes(); };

/* Completa también las demos guardadas antes de esta versión */
function prepararComunidad() {
  S.asist ??= {}; S.just ??= {};
  S.vacantes ??= [['Coach', 'Del Valle', 2], ['Recepción', 'Del Valle', 1], ['Técnico de cuerdas', 'Escandón', 1]].map(([puesto, sede, plazas], i) => ({ id: 'V-' + (i + 1), puesto, sede, plazas, f: ago(6 + i * 5) }));
  S.eventos.forEach(e => { e.gastos ??= []; e.lista ??= []; e.precio ??= e.pres > 40000 ? 450 : 220; });
  if (S.clasesListas) return;
  S.clasesListas = true;
  const val = Object.fromEntries(SEDES.map(s => [s, S.socios.filter(x => x.sede === s && vigente(x) && x.resp)]));
  S.clases.forEach(c => {
    for (let k = 0; k < 4 && c.base > 0; k++) { const s = val[c.sede][hash(`${c.id}r${k}`) % val[c.sede].length]; if (!c.res.includes(s.id) && !c.espera.includes(s.id)) { c.res.push(s.id); c.base--; } }
    if (impide(coachDe(c), c.dia, c.hora, c.id)) { const l = coaches(c.sede).filter(e => e.sede === c.sede && !impide(e, c.dia, c.hora, c.id)); if (l.length) c.coach = l[c.id % l.length].id; }
  });
}
