/* ---------- Tablero kanban reutilizable ---------- */
const kanban = (cols, items, tarjeta) => `<div class="kan">${cols.map(c => { const l = items.filter(i => i.estado === c); return `<div><h3>${c} <span class="pill">${l.length}</span></h3>${l.map(i => `<div class="card">${tarjeta(i)}${cols.indexOf(c) < cols.length - 1 ? `<br><button class="sm" data-mueve="${i.id}">Pasar a ${cols[cols.indexOf(c) + 1].toLowerCase()}</button>` : ''}</div>`).join('') || '<p>Vacío</p>'}</div>`; }).join('')}</div>`;

/* ---------- Route setting ---------- */
const COLORES = { Naranja: '#E78424', Verde: '#5E8C4A', Rojo: '#B9432F', Azul: '#3E78B2', Rosa: '#D94F8C', Negro: '#2B261B' };
const VIDA_RUTA = 42;
VIEWS.rutas = {
  html() {
    const l = enSede(S.rutas).filter(r => !r.retirada).sort((a, b) => dias(b.f) - dias(a.f)), v = l.filter(r => dias(r.f) > VIDA_RUTA);
    return head('Route setting', `Problemas activos, grados y renovación cada ${VIDA_RUTA} días (parámetro de demostración)`, '<button class="pri" id="nr">Nuevo problema</button>') +
      `<div class="grid g4">${kpi('Problemas activos', l.length)}${kpi('Por renovar', v.length)}${kpi('Calificación media', l.length ? (l.reduce((t, r) => t + r.cal, 0) / l.length).toFixed(1) : '—', 'de 5')}</div>
      <div class="grid g2">${barras('Distribución por grado', Array.from({ length: 9 }, (_, g) => ['V' + g, l.filter(r => r.grado === g).length]))}${barras('Problemas por armador', Object.entries(l.reduce((o, r) => { o[r.setter] = (o[r.setter] || 0) + 1; return o; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([id, n]) => [S.emps.find(e => e.id === id).nombre.split(' ').slice(0, 2).join(' '), n]))}</div>
      <div class="card">${table(['Problema', 'Grado', 'Zona', 'Armador', 'Edad', 'Calif.', ''], l.slice(0, 60).map(r => { const m = S.muros.find(x => x.id === r.muro); return `<tr><td><span class="dot" style="background:${COLORES[r.color]}"></span><b>${esc(r.n)}</b><small>${r.color}</small></td><td>V${r.grado}</td><td>${m.zona}<small>${r.sede}</small></td><td>${esc(S.emps.find(e => e.id === r.setter).nombre)}</td><td>${pill(dias(r.f) + ' días', dias(r.f) > VIDA_RUTA ? 'bad' : dias(r.f) > VIDA_RUTA - 7 ? 'warn' : 'ok')}</td><td>${r.cal.toFixed(1)}</td><td><button class="sm" data-desm="${r.id}">Desmontar</button></td></tr>`; }))}</div>`;
  },
  bind() {
    al('[data-desm]', x => { S.rutas.find(r => r.id === +x.dataset.desm).retirada = hoy(); anotar('Rutas', `Problema ${x.dataset.desm} desmontado`); save(); render(); });
    $('#nr').onclick = () => {
      const sede = sedeOp(), st = S.emps.filter(e => !e.baja && e.area === 'Route setting');
      formulario(`Nuevo problema · ${sede}`, `<label>Nombre<input name="n" required></label><label>Grado<select name="grado">${Array.from({ length: 9 }, (_, g) => `<option value="${g}">V${g}</option>`).join('')}</select></label><label>Color<select name="color">${opciones(Object.keys(COLORES))}</select></label><label>Zona<select name="muro">${S.muros.filter(m => m.sede === sede).map(m => `<option value="${m.id}">${m.zona}</option>`).join('')}</select></label><label>Armador<select name="setter">${st.map(e => `<option value="${e.id}">${esc(e.nombre)}</option>`).join('')}</select></label>`, d => {
        S.rutas.push({ ...d, id: S.rutas.length + 1, grado: +d.grado, sede, f: hoy(), cal: 4 }); anotar('Rutas', `Nuevo problema V${d.grado} en ${sede}`);
      });
    };
  }
};

/* ---------- Turnos ---------- */
const HORA = { M: '07:00', T: '14:00' }, MIN_TURNO = 3;
const lunes = () => ago(hoyIdx());
function turnoDe(e, i) {
  const f = masDias(lunes(), i);
  if (e.vac && e.vac[0] <= f && f <= e.vac[1]) return 'V';
  const n = +e.id.slice(3), libre = n * 3 % 7, o = S.turnos?.[`${e.id}|${i}`];
  return o || (libre === i || (libre + 1) % 7 === i ? 'D' : n % 2 ? 'M' : 'T');
}
VIEWS.turnos = {
  html() {
    const l = S.emps.filter(e => !e.baja && e.sede === sedeOp()), cob = t => DIAS.map((_, i) => l.filter(e => turnoDe(e, i) === t).length);
    const fila = (n, c) => `<tr class="total"><td>${n}</td>${c.map(x => `<td>${pill(x, x < MIN_TURNO ? 'bad' : 'ok')}</td>`).join('')}</tr>`;
    return head('Turnos de la semana', `${avisoSede()} · clic para cambiar: M matutino, T vespertino, D descanso`) +
      `<div class="card">${table(['Persona', ...DIAS.map((d, i) => `${d} ${+masDias(lunes(), i).slice(8)}`)], [fila(`Cobertura matutina (mín. ${MIN_TURNO})`, cob('M')), fila(`Cobertura vespertina (mín. ${MIN_TURNO})`, cob('T')), ...l.map(e => `<tr><td>${esc(e.nombre)}<small>${esc(e.puesto)}</small></td>${DIAS.map((_, i) => { const t = turnoDe(e, i); return `<td><button class="turno t${t}" ${t === 'V' ? 'disabled title="Vacaciones"' : `data-t="${e.id}|${i}" data-v="${t}"`}>${t}</button></td>`; }).join('')}</tr>`)])}</div>`;
  },
  bind() {
    al('[data-t]', x => { S.turnos[x.dataset.t] = { M: 'T', T: 'D', D: 'M' }[x.dataset.v]; save(); render(); });
  }
};

/* ---------- Certificaciones ---------- */
const CERTS = { 'Primeros auxilios': 365, 'Rescate en altura': 365, 'Operación de auto-belay': 730, 'Protección civil': 730 };
const requiere = e => ['Seguridad', 'Route setting'].includes(e.area) ? Object.keys(CERTS) : e.area === 'Clases' ? ['Primeros auxilios', 'Operación de auto-belay', 'Protección civil'] : ['Protección civil'];
function cert(e, c) {
  const f = S.certs[`${e.id}|${c}`] || ago(hash(e.id + c) % Math.round(CERTS[c] * 1.04)), r = CERTS[c] - dias(f);
  return { f, r, k: r < 0 ? 'bad' : r < 30 ? 'warn' : 'ok', t: r < 0 ? 'Vencida' : r < 30 ? `${r} días` : fecha(masDias(f, CERTS[c])) };
}
const certsPor = k => activos().flatMap(e => requiere(e).map(c => [e, c, cert(e, c)])).filter(x => x[2].k === k);
VIEWS.certificaciones = {
  html() {
    const todas = activos().flatMap(e => requiere(e).map(c => cert(e, c))), ok = todas.filter(c => c.k !== 'bad').length;
    return head('Capacitación y certificaciones', 'Requisitos por área y vigencias (matriz inventada para la demo)') + `<div class="grid g4">${kpi('Cumplimiento', Math.round(100 * ok / (todas.length || 1)) + '%')}${kpi('Vencidas', certsPor('bad').length)}${kpi('Vencen en 30 días', certsPor('warn').length)}</div>
      <div class="card">${table(['Persona', ...Object.keys(CERTS)], activos().map(e => `<tr><td>${esc(e.nombre)}<small>${esc(e.puesto)} · ${e.sede}</small></td>${Object.keys(CERTS).map(c => { if (!requiere(e).includes(c)) return '<td>—</td>'; const x = cert(e, c); return `<td>${pill(x.t, x.k)} ${x.k === 'ok' ? '' : `<button class="sm" data-cert="${e.id}|${c}">Renovar</button>`}</td>`; }).join('')}</tr>`))}</div>`;
  },
  bind() { al('[data-cert]', x => { S.certs[x.dataset.cert] = hoy(); anotar('Capacitación', `Renovada ${x.dataset.cert.replace('|', ' · ')}`); save(); render(); }); }
};

/* ---------- Mantenimiento: cada incidente abierto genera su orden ---------- */
const OT = ['Abierta', 'En proceso', 'Terminada'];
function ordenesDeIncidentes() {
  S.incidentes.filter(i => i.estado === 'Abierto' && !i.ot).forEach(i => {
    i.ot = 'OT-' + String(S.ots.length + 1).padStart(4, '0');
    S.ots.unshift({ id: i.ot, sede: i.sede, t: i.t, prio: i.sev, estado: 'Abierta', f: i.f, costo: 0, deInc: true });
  });
}
VIEWS.mantenimiento = {
  html() {
    ordenesDeIncidentes(); const l = enSede(S.ots);
    return head('Mantenimiento', 'Los incidentes de seguridad crean su orden de trabajo automáticamente', '<button class="pri" id="not">Nueva orden</button>') +
      `<div class="grid g4">${kpi('Abiertas', l.filter(o => o.estado !== 'Terminada').length)}${kpi('Prioridad alta', l.filter(o => o.prio === 'Alta' && o.estado !== 'Terminada').length)}${kpi('Costo acumulado', mxn(l.reduce((t, o) => t + o.costo, 0)))}</div>` +
      kanban(OT, l, o => `<b>${o.id}</b> ${pill(o.prio, o.prio === 'Alta' ? 'bad' : o.prio === 'Media' ? 'warn' : '')}<p>${esc(o.t)}</p><small>${o.sede} · hace ${dias(o.f)} d${o.deInc ? ' · de incidente' : ''}${o.costo ? ' · ' + mxn(o.costo) : ''}</small>`);
  },
  bind() {
    al('[data-mueve]', x => {
      const o = S.ots.find(y => y.id === x.dataset.mueve); o.estado = OT[OT.indexOf(o.estado) + 1];
      if (o.estado === 'Terminada') S.incidentes.filter(i => i.ot === o.id).forEach(i => i.estado = 'Cerrado');
      anotar('Mantenimiento', `${o.id}: ${o.estado}`); save(); render();
    });
    $('#not').onclick = () => formulario('Nueva orden de trabajo', `<label>Trabajo<input name="t" required></label><label>Sede<select name="sede">${opciones(SEDES, sedeOp())}</select></label><label>Prioridad<select name="prio">${opciones(['Baja', 'Media', 'Alta'])}</select></label><label>Costo estimado<input name="costo" type="number" min="0" value="0"></label>`, d => {
      S.ots.unshift({ ...d, id: 'OT-' + String(S.ots.length + 1).padStart(4, '0'), costo: +d.costo, estado: 'Abierta', f: hoy() });
    });
  }
};

/* ---------- Reclutamiento ---------- */
const EMBUDO = ['Recibido', 'Entrevista', 'Prueba práctica', 'Oferta', 'Contratado'];
VIEWS.reclutamiento = {
  html: () => head('Reclutamiento', 'Al contratar se crea la tarjeta de empleado', '<button class="pri" id="nc">Nueva candidatura</button>') + kanban(EMBUDO, enSede(S.cands), c => `<div class="who">${avatar(c)}<div><b>${esc(c.nombre)}</b><small>${esc(c.puesto)} · ${c.sede}</small></div></div><small>hace ${dias(c.f)} d</small>`),
  bind() {
    al('[data-mueve]', x => {
      const c = S.cands.find(y => y.id === x.dataset.mueve); c.estado = EMBUDO[EMBUDO.indexOf(c.estado) + 1];
      if (c.estado === 'Contratado') {
        const [area, bruto] = PUESTOS[c.puesto], id = 'AD-' + String(S.emps.length + 1).padStart(3, '0');
        S.emps.push({ id, nombre: c.nombre, puesto: c.puesto, sede: c.sede, area, bruto, alta: hoy(), baja: null, vac: null, vacUsados: 0, foto: null, tel: '55 0000 0000', mail: `${id.toLowerCase()}@adamanta.example`, hist: [{ f: hoy(), puesto: c.puesto, bruto, nota: 'Ingreso' }], kpis: KPI_AREA[area].map(n => ({ n, v: 90, m: 90 })) });
        toast(`${c.nombre} ya es ${id}.`);
      }
      anotar('Reclutamiento', `${c.nombre}: ${c.estado}`); save(); render();
    });
    $('#nc').onclick = () => formulario('Nueva candidatura', `<label>Nombre completo<input name="nombre" required></label><label>Puesto<select name="puesto">${opciones(Object.keys(PUESTOS))}</select></label><label>Sede<select name="sede">${opciones(SEDES, sedeOp())}</select></label>`, d => { S.cands.unshift({ ...d, id: 'C-' + (S.cands.length + 1), estado: 'Recibido', f: hoy() }); });
  }
};

/* ---------- Eventos ---------- */
VIEWS.eventos = {
  html: () => head('Eventos y comunidad', 'Cupo, presupuesto y preparación') + `<div class="grid g3">${enSede(S.eventos).map(e => { const l = Object.values(e.tareas), p = Math.round(100 * l.filter(Boolean).length / l.length); return `<div class="card">${pill(dias(e.f) < 0 ? `En ${-dias(e.f)} días` : dias(e.f) ? 'Realizado' : 'Hoy', 'warn')}<h2 style="margin:8px 0 0">${e.n}</h2><p>${e.sede} · ${fecha(e.f)}</p><p>Inscripciones <b style="float:right">${e.ins}/${e.cupo}</b></p>${bar(100 * e.ins / e.cupo)}<p>Presupuesto <b style="float:right">${mxn(e.gasto)} de ${mxn(e.pres)}</b></p>${bar(100 * e.gasto / e.pres, e.gasto > e.pres ? 'bad' : 'ok')}<p>Preparación <b style="float:right">${p}%</b></p>${Object.entries(e.tareas).map(([t, ok]) => `<label class="check"><input type="checkbox" data-ev="${e.id}|${t}" ${ok ? 'checked' : ''}>${t}</label>`).join('')}</div>`; }).join('') || '<p>Sin eventos en esta sede.</p>'}</div>`,
  bind() { al('[data-ev]', x => { const [id, t] = x.dataset.ev.split('|'); S.eventos.find(e => e.id === +id).tareas[t] = x.checked; save(); render(); }, 'onchange'); }
};

/* ---------- Calidad ---------- */
VIEWS.calidad = {
  html() {
    const l = enSede(S.quejas), ab = l.filter(q => !q.resp), nps = Math.round(SEDES.filter(s => SEDE === 'Todas' || s === SEDE).reduce((t, s) => t + 48 + hash(s + 'nps') % 32, 0) / (SEDE === 'Todas' ? 6 : 1));
    return head('Calidad y quejas', 'Buzón con compromiso de respuesta de 3 días') + `<div class="grid g4">${kpi('NPS', nps, 'simulado')}${kpi('Sin responder', ab.length)}${kpi('Fuera de tiempo', ab.filter(q => dias(q.f) > 3).length)}</div>
      <div class="card">${table(['Fecha', 'Sede', 'Tema', 'Comentario', 'Estado', ''], l.map(q => `<tr><td>${fecha(q.f)}</td><td>${q.sede}</td><td>${pill(q.tema)}</td><td>${esc(q.t)}${q.resp ? `<small>Respuesta: ${esc(q.resp)}</small>` : ''}</td><td>${q.resp ? pill('Respondida', 'ok') : pill(dias(q.f) > 3 ? 'Fuera de tiempo' : 'Abierta', dias(q.f) > 3 ? 'bad' : 'warn')}</td><td>${q.resp ? '' : `<button class="sm" data-qj="${S.quejas.indexOf(q)}">Responder</button>`}</td></tr>`))}</div>`;
  },
  bind() { al('[data-qj]', x => formulario('Responder', '<label>Respuesta<textarea name="r" rows="4" required></textarea></label>', d => { S.quejas[x.dataset.qj].resp = d.r; anotar('Calidad', 'Comentario respondido'); })); }
};
