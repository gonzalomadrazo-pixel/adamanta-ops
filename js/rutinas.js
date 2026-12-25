const persona = id => S.emps.find(e => e.id === id);
const nuevaOT = d => { const o = { id: 'OT-' + String(S.ots.length + 1).padStart(4, '0'), estado: 'Abierta', f: hoy(), costo: 0, ...d }; S.ots.unshift(o); return o; };
const sigId = (l, p) => p + (l.length + 1);

/* ---------- Checklists: una tarea puede salir mal, y la lista se firma ---------- */
const claveL = (sede, l = LISTA) => `${sede}|${hoy()}|${l}`;
function reportarFalla(sede, i) {
  const t = LISTAS[LISTA][i];
  formulario('Reportar falla', `<p>${t}</p><label>Qué encontraste<textarea name="d" rows="3" required maxlength="200"></textarea></label><label>Prioridad<select name="prio">${opciones(['Media', 'Alta', 'Baja'])}</select></label>`, d => {
    const o = nuevaOT({ sede, t: d.d.trim(), prio: d.prio, origen: 'Checklist' });
    S.checks[`${claveL(sede)}|${i}`] = { quien: 'Tú (demo)', hora: ahora(), ot: o.id };
    anotar('Checklists', `Falla en ${sede}: ${o.id}`); toast(`Se creó la orden ${o.id}.`);
  });
}
VIEWS.checklists = {
  html() {
    const sede = sedeOp(), ult = Array.from({ length: 14 }, (_, i) => ago(13 - i)), firma = S.firmas[claveL(sede)], lista = avanceSede(sede, hoy(), LISTA) === 100;
    const fallas = enSede(S.ots).filter(o => o.origen === 'Checklist').slice(0, 8), staff = S.emps.filter(e => !e.baja && e.sede === sede);
    const fila = (t, i) => {
      const m = marcado(sede, hoy(), LISTA, i), o = m?.ot && S.ots.find(x => x.id === m.ot);
      return `<div class="check"><input type="checkbox" data-i="${i}" aria-label="${t}" ${m ? 'checked' : ''} ${firma ? 'disabled' : ''}><div><span>${t}</span>${m ? `<small><span>${esc(m.quien)}</span> · <span>${m.hora}</span></small>` : ''}</div><span style="margin-left:auto">${o ? pill(o.estado === 'Terminada' ? 'Falla resuelta' : `Falla · ${o.id}`, o.estado === 'Terminada' ? 'ok' : 'bad') : ''}</span>${firma || o ? '' : `<button class="sm" data-falla="${i}">Falla</button>`}</div>`;
    };
    return head('Checklists diarios', `${sede} · procesos genéricos de demostración`) +
      `<div class="tabs">${Object.keys(LISTAS).map(l => `<button data-l="${l}" class="${l === LISTA ? 'on' : ''}">${l} · ${avanceSede(sede, hoy(), l)}%${S.firmas[claveL(sede, l)] ? ' ✓' : ''}</button>`).join('')}</div>
      <div class="grid g2"><div class="card"><h2>${LISTA}</h2>${LISTAS[LISTA].map(fila).join('')}
      ${firma ? `<p style="margin-top:14px">${pill('Firmada', 'ok')} <span>${esc(firma.quien)}</span> · <span>${firma.hora}</span></p>` : `<form id="fir" class="row" style="margin-top:14px"><select name="p" required aria-label="Responsable"><option value="">Responsable…</option>${staff.map(e => `<option value="${e.id}">${esc(e.nombre)}</option>`).join('')}</select><button class="pri" ${lista ? '' : 'disabled title="Completa todas las tareas para firmar"'}>Firmar lista</button></form>`}</div>
      <div class="card"><h2>Cumplimiento, últimos 14 días</h2><div class="heat">${(SEDE === 'Todas' ? SEDES : [SEDE]).map(s => `<span>${s}</span>` + ult.map(f => { const p = avanceSede(s, f); return `<b style="opacity:${Math.max(.12, (p - 50) / 50)}" title="${fecha(f)}: ${p}%"></b>`; }).join('')).join('')}</div>
      <h2 style="margin-top:20px">Fallas reportadas</h2>${fallas.map(o => `<div class="check"><button class="link" data-ot="${o.id}">${o.id}</button><div><span>${esc(o.t)}</span><small>${o.sede}</small></div><span style="margin-left:auto">${pill(o.estado, o.estado === 'Terminada' ? 'ok' : 'warn')}</span></div>`).join('') || '<p>Sin fallas reportadas.</p>'}</div></div>`;
  },
  bind() {
    const sede = sedeOp();
    al('[data-l]', b => { LISTA = b.dataset.l; render(); });
    al('[data-i]', c => { S.checks[`${claveL(sede)}|${c.dataset.i}`] = c.checked ? { quien: 'Tú (demo)', hora: ahora() } : null; save(); render(); }, 'onchange');
    al('[data-falla]', b => reportarFalla(sede, +b.dataset.falla));
    al('[data-ot]', b => fichaOT(b.dataset.ot));
    if ($('#fir')) $('#fir').onsubmit = e => {
      e.preventDefault(); if (avanceSede(sede, hoy(), LISTA) < 100) return toast('Completa todas las tareas para firmar.');
      S.firmas[claveL(sede)] = { quien: persona(e.target.p.value).nombre, hora: ahora() }; anotar('Checklists', `Lista firmada en ${sede}`); save(); render(); toast('Lista firmada.');
    };
  }
};

/* ---------- Calidad: responsable, acción, respuesta y satisfacción ---------- */
const TEMAS = ['Limpieza', 'Rutas', 'Equipo', 'Clases', 'Instalaciones', 'Atención'];
const ACC_Q = ['Se corrige con una orden de trabajo', 'Se habló con el equipo', 'Se agradece el comentario'];
const estadoQ = q => q.sat ? ['Cerrada', 'ok'] : q.resp ? ['Respondida', 'ok'] : dias(q.f) > 3 ? ['Fuera de tiempo', 'bad'] : q.reab ? ['Reabierta', 'warn'] : ['Abierta', 'warn'];
const sugerida = q => LANG === 'en'
  ? 'Thank you for telling us. We reviewed your comment with the team at your gym and are already working on it. We will let you know when it is done.'
  : 'Gracias por avisarnos. Revisamos tu comentario con el equipo de la sede y ya estamos trabajando en ello. Te avisamos en cuanto quede listo.';
function fichaQueja(i) {
  const q = S.quejas[i], [e, k] = estadoQ(q), gente = S.emps.filter(x => !x.baja && x.sede === q.sede);
  modal(`<h2>${q.tema} · ${q.sede}</h2><p>${pill(e, k)} <span>${fecha(q.f)}</span></p><p style="margin:12px 0"><b>${esc(q.t)}</b></p>
  ${(q.previas || []).map(p => `<p><small><span>Respuesta anterior</span>: <span>${esc(p)}</span></small></p>`).join('')}
  ${q.resp ? `<p><span>Respuesta</span>: <span>${esc(q.resp)}</span></p>${q.quien ? `<p><span>Responsable</span>: <b>${esc(persona(q.quien).nombre)}</b></p>` : ''}${q.acc ? `<p><span>Acción</span>: <b>${q.acc}</b>${q.ot ? ` · ${q.ot}` : ''}</p>` : ''}
    ${q.sat ? `<p><span>Satisfacción</span>: <b>${q.sat}/5</b></p>` : `<h3 style="margin-top:16px">¿Cómo calificó la respuesta?</h3><p><small>Con 1 o 2 el caso se reabre.</small></p><div class="row">${[1, 2, 3, 4, 5].map(n => `<button data-sat="${n}">${n}</button>`).join('')}</div>`}`
  : `<form id="f" class="form"><label>Responsable<select name="quien" required><option value="">—</option>${gente.map(x => `<option value="${x.id}" ${q.quien === x.id ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></label><label>Acción<select name="acc">${opciones(ACC_Q)}</select></label><label>Respuesta<textarea name="r" rows="4" required>${sugerida(q)}</textarea></label><button class="pri">Guardar respuesta</button></form><p><small>La demo no envía nada: la respuesta solo queda registrada.</small></p>`}`);
  if (!q.resp) $('#f').onsubmit = ev => {
    ev.preventDefault(); const d = Object.fromEntries(new FormData(ev.target));
    if (d.acc === ACC_Q[0]) q.ot = nuevaOT({ sede: q.sede, t: q.t, prio: 'Media', origen: 'Queja' }).id;
    Object.assign(q, { quien: d.quien, acc: d.acc, resp: d.r.trim(), fr: hoy() }); anotar('Calidad', 'Comentario respondido'); save(); modal(); render(); toast(q.ot && d.acc === ACC_Q[0] ? `Se creó la orden ${q.ot}.` : 'Guardado.');
  };
  al('[data-sat]', b => {
    const n = +b.dataset.sat;
    if (n < 3) { (q.previas ??= []).push(q.resp); Object.assign(q, { resp: null, reab: true, f: hoy(), ot: null }); toast('Caso reabierto: necesita otra respuesta.'); } else { q.sat = n; toast('Caso cerrado.'); }
    anotar('Calidad', `Satisfacción registrada: ${n} de 5`); save(); modal(); render();
  });
}
VIEWS.calidad = {
  html() {
    const l = enSede(S.quejas), ab = l.filter(q => !q.resp), sats = l.filter(q => q.sat), nps = Math.round(SEDES.filter(s => SEDE === 'Todas' || s === SEDE).reduce((t, s) => t + 48 + hash(s + 'nps') % 32, 0) / (SEDE === 'Todas' ? 6 : 1));
    return head('Calidad y quejas', 'Buzón con compromiso de respuesta de 3 días', '<button class="pri" id="nq">Nuevo comentario</button>') + `<div class="grid g4">${kpi('NPS', nps, 'simulado')}${kpi('Sin responder', ab.length)}${kpi('Fuera de tiempo', ab.filter(q => dias(q.f) > 3).length)}${kpi('Satisfacción', sats.length ? (sats.reduce((t, q) => t + q.sat, 0) / sats.length).toFixed(1) : '—', 'de 5, tras la respuesta')}</div>
      ${barras('Comentarios por tema', TEMAS.map(t => [t, l.filter(q => q.tema === t).length]))}
      <div class="card" style="margin-top:18px">${table(['Fecha', 'Sede', 'Tema', 'Comentario', 'Estado', ''], [...l].sort((a, b) => !!a.resp - !!b.resp || a.f.localeCompare(b.f)).map(q => `<tr><td>${fecha(q.f)}</td><td>${q.sede}</td><td>${pill(q.tema)}</td><td>${esc(q.t)}</td><td>${pill(...estadoQ(q))}</td><td><button class="sm ${q.resp ? '' : 'pri'}" data-qj="${S.quejas.indexOf(q)}">${q.resp ? 'Ver' : 'Atender'}</button></td></tr>`))}</div>`;
  },
  bind() {
    al('[data-qj]', x => fichaQueja(+x.dataset.qj));
    $('#nq').onclick = () => formulario('Nuevo comentario', `<label>Sede<select name="sede">${opciones(SEDES, sedeOp())}</select></label><label>Tema<select name="tema">${opciones(TEMAS)}</select></label><label>Comentario, sin datos personales<textarea name="t" rows="4" required maxlength="300"></textarea></label>`, d => { S.quejas.unshift({ ...d, t: d.t.trim(), f: hoy(), resp: null }); anotar('Calidad', `Comentario nuevo en ${d.sede}`); toast('Guardado.'); });
  }
};

/* ---------- Route setting: renovación por zona con grados sugeridos ---------- */
const META_GRADO = [.10, .15, .17, .17, .14, .11, .08, .05, .03]; /* mezcla objetivo inventada */
const activas = f => S.rutas.filter(r => !r.retirada && f(r));
const porCambiar = m => activas(r => r.muro === m && dias(r.f) > VIDA_RUTA - 7);
const sesDe = m => S.sesiones.find(s => s.muro === m && !s.fin);
/* Llena los huecos de la sede: cada problema nuevo va al grado más lejos de su meta */
function sugerirGrados(sede, n, fuera) {
  const q = Array(9).fill(0); activas(r => r.sede === sede && !fuera.includes(r)).forEach(r => q[r.grado]++);
  const total = q.reduce((a, b) => a + b, 0) + n, r = [];
  for (; n--;) { const g = META_GRADO.map((p, i) => p * total - q[i]).reduce((m, v, i, a) => v > a[m] ? i : m, 0); q[g]++; r.push(g); }
  return r.sort((a, b) => a - b);
}
const setters = f => S.emps.filter(e => !e.baja && e.area === 'Route setting' && !(e.vac && e.vac[0] <= f && f <= e.vac[1]));
function programarSesion(mid) {
  const m = S.muros.find(x => x.id === mid), viejas = porCambiar(mid), n = Math.max(viejas.length, 3), g = sugerirGrados(m.sede, n, viejas), st = [...setters(hoy())].sort((a, b) => (b.sede === m.sede) - (a.sede === m.sede));
  formulario(`Renovar ${m.zona} · ${m.sede}`, `<div><p><span>Se desmontan</span>: <b>${viejas.length}</b></p><p><span>Se montan</span>: <b>${n}</b></p><p>${g.map(x => pill('V' + x)).join(' ')}</p><p><small>Grados sugeridos para acercar la sede a su mezcla objetivo.</small></p></div><label>Fecha<input type="date" name="f" min="${hoy()}" value="${hoy()}" required></label>${['a', 'b'].map((k, i) => `<label>${i ? 'Segundo armador' : 'Armador'}<select name="${k}">${st.map((e, j) => `<option value="${e.id}" ${j === i ? 'selected' : ''}>${esc(e.nombre)} · ${e.sede}</option>`).join('')}</select></label>`).join('')}`, d => {
    if (d.a === d.b) { toast('Elige dos personas distintas.'); return false; }
    if ([d.a, d.b].some(id => !setters(d.f).some(e => e.id === id))) { toast('Una de las personas está de vacaciones ese día.'); return false; }
    S.sesiones.unshift({ id: sigId(S.sesiones, 'RS-'), muro: mid, sede: m.sede, f: d.f, gente: [d.a, d.b], grados: g, fuera: viejas.map(r => r.id), fin: null }); anotar('Rutas', `Renovación programada en ${m.sede}`); toast('Renovación programada.');
  });
}
function terminarSesion(id) {
  const s = S.sesiones.find(x => x.id === id), m = S.muros.find(x => x.id === s.muro);
  if (m.cerrada) return toast('La zona está cerrada por un incidente. Resuélvelo primero.');
  formulario(`Terminar renovación · ${m.zona}`, `${s.grados.map((g, i) => `<label>${'V' + g}<input name="n${i}" required maxlength="40" value="${['Brisa', 'Colibrí', 'Obsidiana', 'Tormenta', 'Jacaranda', 'Peñasco', 'Ámbar', 'Niebla'][(i + s.id.length + hash(s.id)) % 8]} ${i + 1}"></label>`).join('')}<label class="check"><input type="checkbox" required>Revisé presas, tornillos y zona de caída antes de abrir</label>`, d => {
    s.fuera.forEach(x => { const r = S.rutas.find(y => y.id === x); r.retirada ??= hoy(); });
    let id = Math.max(...S.rutas.map(r => r.id)); const col = Object.keys(COLORES);
    s.grados.forEach((g, i) => S.rutas.push({ id: ++id, n: d['n' + i].trim(), grado: g, color: col[i % col.length], muro: s.muro, sede: s.sede, setter: s.gente[i % 2], f: hoy(), cal: 4 }));
    s.fin = hoy(); m.ultima = hoy(); anotar('Rutas', `Renovación terminada en ${s.sede}`); toast('Zona renovada e inspección registrada.');
  });
}
const rutasAntes = { ...VIEWS.rutas };
VIEWS.rutas = {
  html() {
    const zs = enSede(S.muros).map(m => [m, porCambiar(m.id), sesDe(m.id)]).filter(z => z[1].length || z[2]).sort((a, b) => !!b[2] - !!a[2] || b[1].length - a[1].length), l = enSede(S.rutas).filter(r => !r.retirada);
    const plan = `<div class="card" style="margin-bottom:18px"><h2>Renovación por zona</h2>${table(['Zona', 'Por cambiar', 'Armadores', 'Fecha', ''], zs.map(([m, v, s]) => `<tr><td><b>${m.zona}</b><small>${m.sede}</small></td><td>${s ? s.fuera.length : v.length}</td><td>${s ? s.gente.map(g => `<small>${esc(persona(g).nombre)}</small>`).join('') : '—'}</td><td>${s ? pill(fecha(s.f), dias(s.f) > 0 ? 'bad' : 'warn') : pill('Sin programar')}</td><td>${s ? dias(s.f) >= 0 ? `<button class="sm pri" data-fin="${s.id}">Terminar</button>` : `<button class="sm" data-qs="${s.id}">Cancelar</button>` : `<button class="sm pri" data-ren="${m.id}">Programar</button>`}</td></tr>`))}</div>`;
    const mezcla = `<div class="card" style="margin-bottom:18px"><h2>Mezcla de grados contra objetivo</h2>${table(['Grado', 'Activos', 'Objetivo', 'Diferencia'], META_GRADO.map((p, g) => { const n = l.filter(r => r.grado === g).length, o = Math.round(p * l.length), d = n - o, k = Math.abs(d) <= Math.max(1, o * .25); return `<tr><td><b>V${g}</b></td><td>${n}</td><td>${o}</td><td>${pill(k ? 'En objetivo' : d > 0 ? `Sobran ${d}` : `Faltan ${-d}`, k ? 'ok' : 'warn')}</td></tr>`; }))}</div>`;
    return rutasAntes.html().replace('<div class="grid g2">', () => `${plan}<div class="grid g2">`).replace('<div class="card"><div class="scroll">', () => `${mezcla}<div class="card"><div class="scroll">`);
  },
  bind() {
    rutasAntes.bind(); al('[data-ren]', b => programarSesion(b.dataset.ren)); al('[data-fin]', b => terminarSesion(b.dataset.fin));
    al('[data-qs]', b => { S.sesiones.find(s => s.id === b.dataset.qs).fin = 'Cancelada'; anotar('Rutas', 'Renovación cancelada'); save(); render(); });
  }
};

/* ---------- Capacitación: cursos con cupo que renuevan a quien aprueba ---------- */
const cursoDe = (e, c) => S.cursos.find(x => !x.fin && x.cert === c && x.lista.includes(e.id));
const urgentes = (c, sede) => S.emps.filter(e => !e.baja && requiere(e).includes(c) && cert(e, c).k !== 'ok' && !cursoDe(e, c)).sort((a, b) => (b.sede === sede) - (a.sede === sede) || cert(a, c).r - cert(b, c).r);
function cerrarCurso(id) {
  const x = S.cursos.find(c => c.id === id);
  modal(`<h2>${x.cert}</h2><p>${x.sede} · ${fecha(x.f)}</p><p style="margin:12px 0">Marca a quienes asistieron y aprobaron.</p><form id="f">${x.lista.map(e => `<label class="check"><input type="checkbox" name="e" value="${e}" checked><span>${esc(persona(e).nombre)}</span></label>`).join('')}<br><button class="pri">Cerrar curso y renovar</button></form>`);
  $('#f').onsubmit = ev => { ev.preventDefault(); x.ok = new FormData(ev.target).getAll('e'); x.ok.forEach(e => { S.certs[`${e}|${x.cert}`] = x.f; }); x.fin = hoy(); anotar('Capacitación', `Curso ${x.id} cerrado`); save(); modal(); render(); toast(`Certificaciones renovadas: ${x.ok.length}.`); };
}
const certAntes = { ...VIEWS.certificaciones };
VIEWS.certificaciones = {
  html() {
    const l = enSede(S.cursos);
    const cursos = `<div class="card" style="margin-bottom:18px"><h2>Cursos</h2>${table(['Curso', 'Sede', 'Fecha', 'Inscritos', 'Costo', 'Estado', ''], l.map(c => `<tr><td><b>${c.cert}</b></td><td>${c.sede}</td><td>${fecha(c.f)}</td><td>${c.lista.length}/${c.cupo}</td><td>${mxn(c.costo)}</td><td>${c.fin ? pill(`Aprobaron ${c.ok.length}`, 'ok') : pill(dias(c.f) >= 0 ? 'Por cerrar' : 'Programado', 'warn')}</td><td>${!c.fin && dias(c.f) >= 0 ? `<button class="sm pri" data-cc="${c.id}">Cerrar</button>` : ''}</td></tr>`))}</div>`;
    return certAntes.html().replace('<div class="row"></div>', '<div class="row"><button class="pri" id="ncu">Programar curso</button></div>').replace('<div class="card"><div class="scroll">', () => `${cursos}<div class="card"><div class="scroll">`);
  },
  bind() {
    al('[data-cc]', b => cerrarCurso(b.dataset.cc));
    document.querySelectorAll('[data-cert]').forEach(b => {
      const [id, c] = b.dataset.cert.split('|'), e = persona(id), x = cursoDe(e, c);
      if (x) { b.replaceWith(Object.assign(document.createElement('small'), { textContent: 'Inscrito en curso' })); return; }
      b.onclick = () => formulario(`Registrar constancia · ${c}`, `<p>${esc(e.nombre)}</p><label>Fecha de emisión<input type="date" name="f" max="${hoy()}" min="${ago(CERTS[c] - 1)}" value="${hoy()}" required></label><label>Folio de la constancia<input name="folio" required maxlength="40"></label>`, d => { S.certs[b.dataset.cert] = d.f; anotar('Capacitación', `Renovada ${id} · ${c}`); toast('Constancia registrada.'); });
    });
    $('#ncu').onclick = () => formulario('Programar curso', `<label>Certificación<select name="cert">${opciones(Object.keys(CERTS))}</select></label><label>Sede<select name="sede">${opciones(SEDES, sedeOp())}</select></label><label>Fecha<input type="date" name="f" min="${hoy()}" value="${hoy()}" required></label><label>Cupo<input type="number" name="cupo" min="1" max="40" value="12" required></label><label>Costo<input type="number" name="costo" min="0" step="0.01" value="6000" required></label><p><small>Se inscribe primero a quien tiene la certificación vencida o por vencer.</small></p>`, d => {
      const l = urgentes(d.cert, d.sede).slice(0, +d.cupo); if (!l.length) { toast('Nadie necesita renovar esa certificación.'); return false; }
      S.cursos.unshift({ id: sigId(S.cursos, 'CU-'), cert: d.cert, sede: d.sede, f: d.f, cupo: +d.cupo, costo: +d.costo, lista: l.map(e => e.id), fin: null }); anotar('Capacitación', `Curso programado en ${d.sede}`); toast(`Curso programado con ${l.length} personas.`);
    });
  }
};

/* ---------- Vacaciones: solicitud nueva y cancelación con devolución de días ---------- */
const saldoVac = e => Math.max(0, vacDerecho(e) - e.vacUsados);
/* Verdadero si nadie más del área queda en la sede durante esas fechas */
const areaVacia = (e, a, b) => { const l = S.emps.filter(x => !x.baja && x !== e && x.sede === e.sede && x.area === e.area); return l.length > 0 && l.length === empalmes(e, a, b).length; };
const vacAntes = { ...VIEWS.vacaciones };
VIEWS.vacaciones = {
  html() {
    const l = S.sols.filter(s => s.estado === 'Aprobada' && s.a > hoy()).map(s => [s, persona(s.emp)]).filter(([, e]) => !e.baja && (SEDE === 'Todas' || e.sede === SEDE));
    return vacAntes.html().replace('<div class="row"></div>', '<div class="row"><button class="pri" id="nv">Nueva solicitud</button></div>') + (l.length ? `<div class="card" style="margin-top:18px"><h2>Aprobadas que aún no empiezan</h2>${l.map(([s, e]) => `<div class="check"><div><span>${esc(e.nombre)}</span><small>${fecha(s.a)} – ${fecha(s.b)}</small></div><button class="sm" style="margin-left:auto" data-cv="${s.id}">Cancelar y devolver días</button></div>`).join('')}</div>` : '');
  },
  bind() {
    vacAntes.bind();
    al('[data-cv]', b => { const s = S.sols.find(x => x.id === +b.dataset.cv), e = persona(s.emp); e.vac = null; e.vacUsados = Math.max(0, e.vacUsados - largo(s)); s.estado = 'Cancelada'; anotar('Vacaciones', `Solicitud de ${e.id}: ${s.estado}`); save(); render(); toast('Vacaciones canceladas y días devueltos.'); });
    $('#nv').onclick = () => formulario('Nueva solicitud', `<label>Persona<select name="emp">${activos().map(e => `<option value="${e.id}">${esc(e.nombre)} · ${saldoVac(e)}</option>`).join('')}</select></label><p><small>El número junto al nombre son sus días disponibles.</small></p><label>Desde<input type="date" name="a" min="${ago(-1)}" required></label><label>Hasta<input type="date" name="b" min="${ago(-1)}" required></label>`, d => {
      const e = persona(d.emp), s = { id: Math.max(0, ...S.sols.map(x => x.id)) + 1, ...d, estado: 'Pendiente' };
      const no = d.b < d.a ? 'La fecha final debe ser posterior.' : largo(s) > saldoVac(e) ? 'Saldo insuficiente.' : S.sols.some(x => x.emp === e.id && x.estado === 'Pendiente') ? 'Ya tiene una solicitud pendiente.' : '';
      if (no) { toast(no); return false; } S.sols.unshift(s); anotar('Vacaciones', `Solicitud de ${e.id}`); toast('Solicitud guardada.');
    });
  }
};

/* ---------- Pagos: Finanzas prepara, Dirección autoriza y se registra la referencia ---------- */
const enCorrida = id => S.corridas.find(c => c.estado !== 'Rechazada' && c.facs.includes(id));
const totalCor = c => c.facs.reduce((t, id) => t + S.cxp.find(x => x.id === id).monto, 0);
function armarPago() {
  const l = cuentas().filter(c => !c.pagada && !enCorrida(c.id)).sort((a, b) => a.resta - b.resta);
  modal(`<h2>Preparar pago</h2><p>Vienen marcadas las vencidas y las que vencen en 7 días.</p><form id="f">${l.map(c => { const no = c.p.estado !== 'Activo'; return `<label class="check"><input type="checkbox" name="x" value="${c.id}" data-m="${c.monto}" ${no ? 'disabled' : c.resta <= 7 ? 'checked' : ''}><div><span>${esc(c.p.razon)}</span><small>${c.id} · ${c.resta < 0 ? `Vencida ${-c.resta} d` : `En ${c.resta} d`}</small>${no ? '<small>Expediente en revisión</small>' : ''}</div><b style="margin-left:auto">${mxn(c.monto)}</b></label>`; }).join('') || '<p>No hay facturas por pagar.</p>'}<h3 style="margin:14px 0"><span>Total</span>: <span id="tot"></span></h3><button class="pri">${ROL === 'Dirección' ? 'Preparar y autorizar' : 'Enviar a autorización'}</button></form>`);
  const sel = () => [...document.querySelectorAll('#f [name=x]:checked')], pinta = () => { $('#tot').textContent = mxn(sel().reduce((t, x) => t + +x.dataset.m, 0)); };
  $('#f').onchange = pinta; pinta();
  $('#f').onsubmit = e => {
    e.preventDefault(); const facs = sel().map(x => x.value); if (!facs.length) return toast('Elige al menos una factura.');
    const c = { id: sigId(S.corridas, 'PG-'), f: hoy(), facs, estado: ROL === 'Dirección' ? 'Autorizada' : 'Por autorizar' }; S.corridas.unshift(c); anotar('Pagos', `${c.id}: ${c.estado}`); save(); modal(); render(); toast(`${c.id}: ${c.estado}.`);
  };
}
VIEWS.pagos = {
  html() {
    const l = cuentas().sort((a, b) => !!a.pagada - !!b.pagada || a.resta - b.resta), ab = l.filter(c => !c.pagada), suma = f => mxn(ab.filter(f).reduce((t, c) => t + c.monto, 0));
    const boton = c => c.estado === 'Por autorizar' ? ROL === 'Dirección' ? `<button class="sm pri" data-aut="${c.id}">Autorizar</button><button class="sm" data-rech="${c.id}">Rechazar</button>` : '<small>Espera a Dirección</small>' : c.estado === 'Autorizada' ? `<button class="sm pri" data-ref="${c.id}">Registrar pago</button>` : '';
    return head('Cuentas por pagar', 'Cada orden de compra recibida genera su factura · todas las sedes', '<button class="pri" id="np">Preparar pago</button>') +
      `<div class="grid g4">${kpi('Vencido', suma(c => c.resta < 0))}${kpi('Vence en 7 días', suma(c => c.resta >= 0 && c.resta <= 7))}${kpi('Por vencer después', suma(c => c.resta > 7))}${kpi('En proceso de pago', suma(c => enCorrida(c.id)))}</div>
      ${S.corridas.length ? `<div class="card" style="margin-bottom:18px"><h2>Pagos preparados</h2>${table(['Pago', 'Fecha', 'Facturas', 'Total', 'Estado', ''], S.corridas.map(c => `<tr><td><b>${c.id}</b></td><td>${fecha(c.f)}</td><td>${c.facs.length}</td><td class="num">${mxn(totalCor(c))}</td><td>${pill(c.estado, { Pagada: 'ok', Rechazada: 'bad' }[c.estado] || 'warn')}${c.ref ? `<small>${esc(c.ref)}</small>` : ''}</td><td class="row">${boton(c)}</td></tr>`))}</div>` : ''}
      <div class="card">${table(['Factura', 'Proveedor', 'Origen', 'Vence', 'Importe', 'Estado'], l.map(c => `<tr><td><b>${c.id}</b></td><td>${esc(c.p.razon)}</td><td>${c.oc || 'Gasto recurrente'}</td><td>${fecha(c.vence)}</td><td class="num">${mxn(c.monto)}</td><td>${c.pagada ? pill('Pagada', 'ok') : c.resta < 0 ? pill(`Vencida ${-c.resta} d`, 'bad') : pill(`En ${c.resta} d`, c.resta <= 7 ? 'warn' : '')}${!c.pagada && enCorrida(c.id) ? `<small>${enCorrida(c.id).id}</small>` : ''}</td></tr>`))}</div>`;
  },
  bind() {
    const pon = (id, estado) => { S.corridas.find(c => c.id === id).estado = estado; anotar('Pagos', `${id}: ${estado}`); save(); render(); toast(`${id}: ${estado}.`); };
    $('#np').onclick = armarPago; al('[data-aut]', b => pon(b.dataset.aut, 'Autorizada')); al('[data-rech]', b => pon(b.dataset.rech, 'Rechazada'));
    al('[data-ref]', b => formulario('Registrar pago', '<p>La demo no mueve dinero: solo registra que el pago se hizo en el banco.</p><label>Referencia bancaria<input name="ref" required maxlength="40"></label>', d => {
      const c = S.corridas.find(x => x.id === b.dataset.ref); c.estado = 'Pagada'; c.ref = d.ref.trim(); c.facs.forEach(id => { S.cxp.find(x => x.id === id).pagada = hoy(); }); anotar('Pagos', `${c.id}: ${c.estado}`); toast('Pago registrado.');
    }));
  }
};

/* ---------- Finanzas: simulador ---------- */
const finAntes = VIEWS.finanzas;
const PALANCAS = [['p', 'Precio de membresías', -20, 30], ['s', 'Número de socios', -30, 30], ['n', 'Nómina', -20, 30], ['r', 'Renta', -20, 30]];
VIEWS.finanzas = {
  html: () => finAntes.html() + `<div class="card" style="margin-top:18px"><h2>¿Qué pasa si…?</h2><p>Mueve los controles para ver el efecto en la utilidad mensual.</p><div class="grid g2" style="margin-top:14px"><div>${PALANCAS.map(([k, n, a, b]) => `<label class="palanca"><span>${n}</span><b id="v-${k}">0%</b><input type="range" id="r-${k}" min="${a}" max="${b}" value="0"></label>`).join('')}<button class="sm" id="r0">Volver a cero</button></div><div id="sim"></div></div><p><small>Supone que el resto no cambia: subir precios suele hacer que algunos socios se vayan, así que combina los dos controles.</small></p></div>`,
  bind() {
    finAntes.bind?.();
    const rs = (SEDE === 'Todas' ? SEDES : [SEDE]).map(resultado), t = k => rs.reduce((a, x) => a + x[k], 0), m = n => mxn(Math.round(n)).replace('.00', '');
    const pinta = () => {
      const v = Object.fromEntries(PALANCAS.map(([k]) => [k, +$('#r-' + k).value / 100])); PALANCAS.forEach(([k]) => { const n = $('#r-' + k).value; $('#v-' + k).textContent = (n > 0 ? '+' : '') + n + '%'; });
      const ing = t('memb') * (1 + v.p) * (1 + v.s) + t('otros') * (1 + v.s), egr = t('egr') + t('nomina') * v.n + t('renta') * v.r, u = ing - egr, d = u - t('util');
      $('#sim').innerHTML = datos([['Ingresos', m(ing)], ['Egresos', m(egr)], ['Utilidad operativa', m(u)], ['Margen', Math.round(100 * u / ing) + '%']]) + `<p>${Math.abs(d) < 1 ? pill('Sin cambios') : pill(`${d < 0 ? '−' : '+'}${m(Math.abs(d))} al mes`, d < 0 ? 'bad' : 'ok')}</p>`;
    };
    PALANCAS.forEach(([k]) => { $('#r-' + k).oninput = pinta; }); $('#r0').onclick = () => { PALANCAS.forEach(([k]) => { $('#r-' + k).value = 0; }); pinta(); }; pinta();
  }
};

/* Completa también las demos guardadas antes de esta versión */
function prepararRutinas() { S.firmas ??= {}; S.sesiones ??= []; S.cursos ??= []; S.corridas ??= []; }
