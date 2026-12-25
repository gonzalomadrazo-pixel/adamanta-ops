/* ---------- Incidentes: cierre de zona, investigación y reporte ---------- */
const TIPOS_INC = ['Casi accidente', 'Lesión', 'Daño a equipo o instalación'];
const CAUSAS = ['Desgaste', 'Montaje incorrecto', 'Uso incorrecto', 'Procedimiento incompleto', 'Falta de capacitación'];
const incPor = id => S.incidentes.find(i => i.id === id), otPor = id => S.ots.find(o => o.id === id);
const zonaDe = i => S.muros.find(m => m.id === i.muro);
const cerradas = () => enSede(S.muros).filter(m => m.cerrada);
const porInvestigar = () => enSede(S.incidentes).filter(i => i.estado === 'Abierto' && otPor(i.ot)?.estado === 'Terminada');
const estadoInc = i => i.estado === 'Cerrado' ? ['Cerrado', 'ok'] : otPor(i.ot)?.estado === 'Terminada' ? ['Por investigar', 'warn'] : ['En reparación', 'warn'];
const tablaInc = () => table(['Folio', 'Fecha', 'Sede', 'Incidente', 'Severidad', 'Estado'], enSede(S.incidentes).map(i => `<tr><td><button class="link" data-inc="${i.id}">${i.id}</button></td><td>${fecha(i.f)}</td><td>${i.sede}</td><td><span>${esc(i.t)}</span><small>${i.tipo}</small></td><td>${pill(i.sev, i.sev === 'Alta' ? 'bad' : 'warn')}</td><td>${pill(...estadoInc(i))}</td></tr>`));
const datosInc = i => datos([['Sede', i.sede], ['Zona', zonaDe(i)?.zona || '—'], ['Tipo', i.tipo], ['Severidad', i.sev], ['Fecha', fecha(i.f)], ['Orden de trabajo', i.ot || '—']]);
function fichaInc(id) {
  const i = incPor(id), ot = otPor(i.ot), lista = !ot || ot.estado === 'Terminada', z = zonaDe(i), cer = z?.cerrada === i.id;
  modal(`<h2>${i.id}</h2><p>${pill(...estadoInc(i))} ${cer ? pill('Zona cerrada', 'bad') : ''}</p><p style="margin-top:10px">${esc(i.t)}</p>${datosInc(i)}
  ${i.estado === 'Cerrado' ? `<h3>Investigación</h3>${datos([['Causa raíz', i.causa], ['Verificó', i.verifico]])}<p><span>Acción correctiva</span>: <b>${esc(i.accion)}</b></p>` : lista ? `<h3>Investigación</h3><form id="f" class="form"><label>Causa raíz<select name="causa">${opciones(CAUSAS)}</select></label><label>Acción correctiva<textarea name="accion" rows="3" required></textarea></label><label class="check"><input type="checkbox" required>Revisé en sitio que la reparación quedó bien</label><button class="pri">${cer ? 'Cerrar incidente y reabrir zona' : 'Cerrar incidente'}</button></form>` : `<p>La reparación sigue abierta. Termínala para poder investigar y cerrar.</p><br><button class="pri" id="iot">Ver orden ${i.ot}</button>`}
  <br><button id="ipr">Imprimir reporte</button>`);
  $('#ipr').onclick = () => documento(`${encabezado('Reporte de incidente', i.id)}${datosInc(i)}<h3>Descripción</h3><p>${esc(i.t)}</p><h3>Causa raíz</h3><p>${i.causa || 'Pendiente'}</p><h3>Acción correctiva</h3><p>${esc(i.accion || 'Pendiente')}</p>${firmas('Seguridad', 'Gerencia de sede')}`);
  if ($('#iot')) $('#iot').onclick = () => fichaOT(i.ot);
  if ($('#f')) $('#f').onsubmit = e => {
    e.preventDefault(); const d = new FormData(e.target);
    Object.assign(i, { estado: 'Cerrado', causa: d.get('causa'), accion: d.get('accion').trim(), verifico: ROL, cierre: hoy() }); if (cer) z.cerrada = null;
    anotar('Muros', `Incidente ${i.id} cerrado`); save(); render(); fichaInc(id); toast('Incidente cerrado.');
  };
}
function reportarInc(muro) {
  const m = S.muros.find(x => x.id === muro), zonas = m ? [m] : enSede(S.muros);
  formulario('Reportar incidente', `<label>Zona<select name="muro">${zonas.map(z => `<option value="${z.id}">${z.zona} · ${z.sede}</option>`).join('')}</select></label><label>Tipo<select name="tipo">${opciones(TIPOS_INC)}</select></label><label>Severidad<select name="sev">${opciones(['Baja', 'Media', 'Alta'])}</select></label><label>Qué pasó, sin nombres de personas<textarea name="t" rows="3" required></textarea></label><label class="check"><input type="checkbox" name="cerrar">Cerrar la zona hasta resolverlo</label>`, d => {
    const z = S.muros.find(x => x.id === d.muro), id = 'IN-' + String(S.incidentes.length + 1).padStart(4, '0');
    S.incidentes.unshift({ id, muro: z.id, sede: z.sede, tipo: d.tipo, sev: d.sev, t: d.t.trim(), f: hoy(), estado: 'Abierto' });
    if (d.cerrar || d.sev === 'Alta') z.cerrada ||= id;
    ordenesDeIncidentes(); anotar('Muros', `Incidente ${id} reportado`); toast(z.cerrada === id ? 'Incidente registrado, zona cerrada y orden de trabajo creada.' : 'Incidente registrado y orden de trabajo creada.');
  });
}
const murosAntes = { ...VIEWS.muros };
VIEWS.muros = {
  html() {
    const ms = enSede(S.muros), is = enSede(S.incidentes);
    return murosAntes.html().replace('<div class="grid g2">', () => `<div class="grid g4">${kpi('Zonas al día', `${ms.filter(m => dias(m.ultima) <= m.cada).length}/${ms.length}`)}${kpi('Zonas cerradas', cerradas().length)}${kpi('Incidentes abiertos', is.filter(i => i.estado === 'Abierto').length)}${kpi('Días sin incidentes', is.length ? Math.min(...is.map(i => dias(i.f))) : '—')}</div><div class="grid g2">`);
  },
  bind() { murosAntes.bind(); al('[data-inc]', x => fichaInc(x.dataset.inc)); al('[data-rep]', x => reportarInc(x.dataset.rep)); $('#inc').onclick = () => reportarInc(); }
};

/* ---------- Mantenimiento: responsables, plazos y plan preventivo ---------- */
const PLAZO = { Alta: 2, Media: 7, Baja: 14 };
const otTarde = o => o.estado !== 'Terminada' && dias(o.f) > PLAZO[o.prio];
const PREVENTIVO = [['Servicio de autoaseguradores', 180, 9500], ['Revisión de extintores', 180, 2400], ['Limpieza profunda de colchonetas', 90, 3800], ['Servicio de aire y ventilación', 120, 5200], ['Revisión eléctrica', 365, 7800], ['Prueba de anclajes', 180, 11000]];
const programas = sedes => sedes.flatMap(sede => PREVENTIVO.map(([n, cada, costo], i) => {
  const k = `${sede}|${i}`, ultima = S.prev[k] || ago(hash(k + 'prev') % Math.round(cada * 1.05));
  return { k, sede, n, cada, costo, ultima, resta: cada - dias(ultima), ot: S.ots.find(o => o.prev === k && o.estado !== 'Terminada') };
})).sort((a, b) => a.resta - b.resta);
function crearPrev(p) {
  const o = { id: 'OT-' + String(S.ots.length + 1).padStart(4, '0'), sede: p.sede, t: p.n, prio: 'Media', estado: 'Abierta', f: hoy(), costo: p.costo, prev: p.k };
  S.ots.unshift(o); return o;
}
const ordenesPreventivas = () => programas(SEDES).filter(p => p.resta <= 0 && !p.ot).forEach(crearPrev);
function fichaOT(id) {
  const o = otPor(id), fin = o.estado === 'Terminada', inc = S.incidentes.find(i => i.ot === id);
  const gente = S.emps.filter(e => !e.baja && ['Mantenimiento', 'Seguridad', 'Route setting'].includes(e.area)).sort((a, b) => (b.sede === o.sede) - (a.sede === o.sede));
  modal(`<h2>${o.id}</h2><p>${pill(o.estado, fin ? 'ok' : 'warn')} ${otTarde(o) ? pill('Fuera de plazo', 'bad') : ''}</p><p style="margin-top:10px">${esc(o.t)}</p>
  ${datos([['Sede', o.sede], ['Prioridad', o.prio], ['Abierta el', fecha(o.f)], ['Fecha límite', fecha(masDias(o.f, PLAZO[o.prio]))], ['Origen', inc ? inc.id : o.prev ? 'Plan preventivo' : o.origen || 'Solicitud'], ['Costo', mxn(o.costo)]])}
  ${fin ? `${o.resp ? `<p><span>Responsable</span>: <b>${esc(S.emps.find(e => e.id === o.resp).nombre)}</b></p>` : ''}${o.nota ? `<p><span>Trabajo realizado</span>: <b>${esc(o.nota)}</b></p>` : ''}` : `<form id="f" class="form"><label>Responsable<select name="resp" required><option value="">—</option>${gente.map(e => `<option value="${e.id}" ${o.resp === e.id ? 'selected' : ''}>${esc(e.nombre)} · ${e.sede}</option>`).join('')}</select></label>${o.estado === 'En proceso' ? `<label>Costo real<input type="number" name="costo" min="0" step="0.01" value="${o.costo}" required></label><label>Trabajo realizado<textarea name="nota" rows="3" required></textarea></label>` : ''}<button class="pri">${o.estado === 'Abierta' ? 'Asignar e iniciar' : 'Terminar orden'}</button></form>`}`);
  if (fin) return;
  $('#f').onsubmit = e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); o.resp = d.resp;
    if (o.estado === 'Abierta') o.estado = 'En proceso';
    else { Object.assign(o, { costo: +d.costo, nota: d.nota.trim(), estado: 'Terminada', fin: hoy() }); if (o.prev) S.prev[o.prev] = hoy(); }
    anotar('Mantenimiento', `${o.id}: ${o.estado}`); save(); modal(); render();
    toast(o.estado === 'Terminada' && inc ? 'Orden terminada. Falta investigar y cerrar el incidente.' : `${o.id}: ${o.estado}.`);
  };
}
const mantAntes = { ...VIEWS.mantenimiento };
VIEWS.mantenimiento = {
  html() {
    const ps = programas(SEDE === 'Todas' ? SEDES : [SEDE]), l = enSede(S.ots);
    return mantAntes.html().replace(/(<div class="kpi|<div class="card kpi)/, `${kpi('Fuera de plazo', l.filter(otTarde).length, 'alta 2 días, media 7, baja 14')}$1`) +
      `<div class="card" style="margin-top:18px"><h2>Plan preventivo</h2><p>Al llegar la fecha, la orden se crea sola. Al terminarla, se programa la siguiente.</p><br>${table(['Programa', 'Sede', 'Frecuencia', 'Último servicio', 'Próximo', 'Estado', ''], ps.slice(0, SEDE === 'Todas' ? 12 : 6).map(p => `<tr><td><b>${p.n}</b></td><td>${p.sede}</td><td>Cada ${p.cada} días</td><td>${fecha(p.ultima)}</td><td>${fecha(masDias(p.ultima, p.cada))}</td><td>${p.ot ? pill('Orden abierta', 'warn') : p.resta <= 30 ? pill(`En ${p.resta} días`, 'warn') : pill('Programado', 'ok')}</td><td>${p.ot ? `<button class="sm" data-ot="${p.ot.id}">Ver orden</button>` : `<button class="sm" data-prev="${p.k}">Adelantar</button>`}</td></tr>`))}</div>`;
  },
  bind() {
    mantAntes.bind(); al('[data-ot]', x => fichaOT(x.dataset.ot)); al('[data-mueve]', x => fichaOT(x.dataset.mueve));
    al('[data-prev]', x => { const o = crearPrev(programas(SEDES).find(p => p.k === x.dataset.prev)); save(); render(); fichaOT(o.id); });
  }
};

/* ---------- Compras: cotizaciones, límite de autorización y recepción parcial ---------- */
const LIMITE = 50000;
const precioReq = r => r.precio ?? tipo(r.tipo).costo;
const provPor = id => S.provs.find(p => p.id === id);
function calif(p) {
  const h = hash(p.id + p.razon), n = 8 + h % 9, es = S.entregas.filter(e => e.prov === p.id), piezas = es.reduce((t, e) => t + e.rec, 0);
  const t = (n * (76 + h % 23) + es.filter(e => e.ok).length * 100) / (n + es.length), q = (n * 10 * (90 + h % 10) + (piezas - es.reduce((a, e) => a + e.rech, 0)) * 100) / (n * 10 + piezas);
  return { n: n + es.length, t: Math.round(t), q: Math.round(q), s: Math.round((t + q) / 2) };
}
function cotizaciones(r) {
  const c = tipo(r.tipo), base = S.provs[c.prov], otros = S.provs.filter(p => p !== base && p.categoria === 'Equipo técnico' && p.estado === 'Activo').sort((a, b) => hash(r.id + a.id) - hash(r.id + b.id)).slice(0, 2);
  return [base, ...otros].map((p, i) => { const h = hash(r.id + p.id + 'cot'); return { p, precio: i ? Math.round(c.costo * (.9 + h % 23 / 100)) : c.costo, dias: 3 + h % 14, ...calif(p) }; });
}
const puedeAprobar = () => ROL !== 'Seguridad';
function aprobar(id) {
  const r = S.reqs.find(x => x.id === id), l = cotizaciones(r), min = Math.min(...l.map(c => c.precio)), rec = [...l].sort((a, b) => (b.s - b.precio / min * 40) - (a.s - a.precio / min * 40))[0];
  modal(`<h2>Comparar cotizaciones · ${r.id}</h2><p>${tipo(r.tipo).n} · ${r.cant} piezas · ${r.sede}</p><form id="f"><div class="grid g3" style="margin:14px 0">${l.map((c, i) => `<label class="card cot"><input type="radio" name="c" value="${i}" ${c === rec ? 'checked' : ''}><b>${esc(c.p.razon)}</b><span class="precio">${mxn(c.precio * r.cant)}</span><small>${mxn(c.precio)} por pieza</small><small>Entrega en ${c.dias} días</small><small>Calificación ${c.s}%</small>${c.precio === min ? pill('Más barato', 'ok') : ''} ${c === rec ? pill('Mejor equilibrio', 'warn') : ''}</label>`).join('')}</div>
  <label id="just" style="display:none;margin-bottom:14px">¿Por qué no el más barato?<input name="nota" style="width:100%" maxlength="140"></label><p id="lim" style="display:none">${pill('Requiere Dirección', 'bad')} <span>Las compras mayores a ${mxn(LIMITE)} las aprueba Dirección.</span></p><br><button class="pri">Aprobar compra</button></form>`);
  const sel = () => l[$('#f').c.value], pinta = () => { $('#just').style.display = sel().precio > min ? 'block' : 'none'; $('#lim').style.display = sel().precio * r.cant > LIMITE ? 'block' : 'none'; };
  $('#f').onchange = pinta; pinta();
  $('#f').onsubmit = e => {
    e.preventDefault(); const c = sel(), nota = e.target.nota.value.trim();
    if (c.precio * r.cant > LIMITE && ROL !== 'Dirección') return toast('Esta compra la debe aprobar Dirección.');
    if (c.precio > min && !nota) return toast('Explica por qué no eliges el más barato.');
    Object.assign(r, { prov: c.p.id, precio: c.precio, plazo: c.dias, nota: c.precio > min ? nota : '', aprobo: ROL, estado: 'Aprobada' });
    anotar('Compras', `${r.id}: ${r.estado}`); save(); modal(); render(); toast('Requisición aprobada.');
  };
}
function recibir(id) {
  const r = S.reqs.find(x => x.id === id), faltan = r.cant - (r.ok || 0);
  formulario(`Recibir ${r.id}`, `<p>${tipo(r.tipo).n} · ${faltan} piezas por recibir</p><label>Piezas recibidas<input type="number" name="rec" min="1" max="${faltan}" step="1" value="${faltan}" required></label><label>Piezas rechazadas por calidad<input type="number" name="rech" min="0" step="1" value="0" required></label><label class="check"><input type="checkbox" name="fin">Cerrar aunque falten piezas</label>`, d => {
    const rec = +d.rec, rech = +d.rech, ok = rec - rech, antes = r.ok || 0;
    if (ok < 0) { toast('Las rechazadas no pueden ser más que las recibidas.'); return false; }
    if (d.fin && !(antes + ok)) { toast('Para cerrar debe haber al menos una pieza aceptada.'); return false; }
    for (let i = 0; i < ok; i++) S.eq.push({ id: `${r.tipo.slice(0, 3).toUpperCase()}-${r.id.slice(3)}-${antes + i + 1}`, tipo: r.tipo, sede: r.sede, compra: hoy(), ultima: hoy(), estado: 'En servicio' });
    r.ok = antes + ok; S.entregas.push({ prov: r.prov, f: hoy(), ok: !r.entrega || hoy() <= r.entrega, rec, rech });
    if (r.ok >= r.cant || d.fin) r.estado = 'Recibida';
    anotar('Compras', `${r.id}: ${r.ok} de ${r.cant} piezas`); autoReq(); toast(r.estado === 'Recibida' ? 'Compra completa: inventario y factura actualizados.' : 'Entrega parcial registrada. La orden sigue abierta.');
  });
}
const ocTarde = r => r.estado === 'OC enviada' && r.entrega && r.entrega < hoy();
VIEWS.compras = {
  html() {
    const rs = enSede(S.reqs), ab = rs.filter(r => r.estado !== 'Recibida');
    return head('Requisiciones de equipo', 'Se generan solas cuando el inventario útil baja del mínimo', '<button class="pri" id="nreq">Nueva requisición</button>') +
      `<div class="grid g4">${kpi('Por aprobar', rs.filter(r => r.estado === 'Pendiente').length)}${kpi('Por recibir', rs.filter(r => r.estado === 'OC enviada').length)}${kpi('Entregas atrasadas', rs.filter(ocTarde).length)}${kpi('Monto abierto', mxn(ab.reduce((t, r) => t + (r.cant - (r.ok || 0)) * precioReq(r), 0)))}</div>
      <div class="card">${table(['Folio', 'Fecha', 'Sede', 'Artículo', 'Cant.', 'Importe', 'Proveedor', 'Estado', ''], rs.map(r => `<tr><td><b>${r.id}</b></td><td>${fecha(r.f)}</td><td>${r.sede}</td><td>${tipo(r.tipo).n}</td><td class="num">${r.ok && r.ok < r.cant ? `${r.ok}/${r.cant}` : r.cant}</td><td class="num">${mxn(r.cant * precioReq(r))}</td><td>${r.estado === 'Pendiente' ? 'Por cotizar' : esc(provPor(r.prov).razon)}</td><td>${pill(r.estado, r.estado === 'Recibida' ? 'ok' : 'warn')}${ocTarde(r) ? pill('Atrasada', 'bad') : r.estado === 'OC enviada' && r.entrega ? `<small>Llega ${fecha(r.entrega)}</small>` : ''}</td><td class="row">${r.estado === 'Pendiente' ? puedeAprobar() ? `<button class="sm pri" data-apr="${r.id}">Comparar y aprobar</button>` : '' : `<button class="sm" data-oc="${r.id}">Ver OC</button>`}${r.estado === 'Aprobada' ? `<button class="sm pri" data-env="${r.id}">Marcar OC enviada</button>` : r.estado === 'OC enviada' ? `<button class="sm pri" data-rec="${r.id}">Recibir</button>` : ''}</td></tr>`))}</div>`;
  },
  bind() {
    al('[data-oc]', x => ordenCompra(x.dataset.oc)); al('[data-apr]', x => aprobar(x.dataset.apr)); al('[data-rec]', x => recibir(x.dataset.rec));
    al('[data-env]', x => { const r = S.reqs.find(y => y.id === x.dataset.env); r.estado = 'OC enviada'; r.entrega = masDias(hoy(), r.plazo || 7); anotar('Compras', `${r.id}: ${r.estado}`); save(); render(); toast('OC enviada.'); });
    $('#nreq').onclick = () => formulario('Nueva requisición', `<label>Artículo<select name="tipo">${CATALOGO.map(c => `<option value="${c.id}">${c.n}</option>`).join('')}</select></label><label>Sede<select name="sede">${opciones(SEDES, sedeOp())}</select></label><label>Cantidad<input type="number" name="cant" min="1" max="200" step="1" required></label>`, d => {
      if (S.reqs.some(r => r.sede === d.sede && r.tipo === d.tipo && r.estado !== 'Recibida')) { toast('Ya hay una requisición abierta de ese artículo en esa sede.'); return false; }
      S.reqs.unshift({ id: 'RQ-' + String(S.reqs.length + 1).padStart(4, '0'), f: hoy(), sede: d.sede, tipo: d.tipo, cant: +d.cant, prov: S.provs[tipo(d.tipo).prov].id, estado: 'Pendiente' }); toast('Guardado.');
    });
  }
};

/* ---------- Socios: seguimiento de retención ---------- */
const RESULTADOS = ['Va a renovar o volver', 'Sin respuesta', 'Pidió pausa', 'No continuará'];
const contactos = s => S.contactos[s.id] || [];
/* Sin respuesta se reintenta a los 3 días; cualquier otra respuesta se deja en paz 14 */
const espera = s => { const c = contactos(s)[0]; return c ? dias(c.f) < (c.r === 'Sin respuesta' ? 3 : 14) : false; };
FILTROS['Por contactar'] = s => (riesgo(s) || estadoSocio(s)[0] === 'Por vencer') && !espera(s);
const mensaje = s => {
  const n = s.nombre.split(' ')[0], v = estadoSocio(s)[0] === 'Por vencer';
  if (LANG === 'en') return v ? `Hi ${n}, your Adamanta membership expires on ${fecha(s.vence)}. Shall we renew it so you don't miss a climbing day?` : `Hi ${n}, we miss you at Adamanta ${s.sede}. There are new problems waiting for you. Can we save you a spot in a class this week?`;
  return v ? `Hola, ${n}. Tu membresía de Adamanta vence el ${fecha(s.vence)}. ¿La renovamos para que no pierdas ni un día de escalada?` : `Hola, ${n}. Te extrañamos en Adamanta ${s.sede}. Hay problemas nuevos esperándote. ¿Te apartamos un lugar en una clase esta semana?`;
};
const seguimiento = s => `<h3 style="margin-top:14px">Seguimiento</h3>${contactos(s).slice(0, 4).map(c => `<div class="check"><div><span>${c.r}</span><small><span>${fecha(c.f)}</span> · <span>${c.canal}</span></small></div>${c.nota ? `<small>${esc(c.nota)}</small>` : ''}</div>`).join('') || '<p>Sin contactos registrados.</p>'}`;
function contactar(id) {
  const s = S.socios.find(x => x.id === id);
  modal(`<h2>Contactar · ${esc(s.nombre)}</h2><p>Mensaje sugerido. La demo no envía nada: cópialo y mándalo por tu canal.</p><textarea id="msg" rows="4" style="width:100%;margin:10px 0">${esc(mensaje(s))}</textarea><button id="cop">Copiar mensaje</button><h3 style="margin-top:18px">Registrar resultado</h3><form id="f" class="form"><label>Canal<select name="canal">${opciones(['WhatsApp', 'Llamada', 'Correo', 'En recepción'])}</select></label><label>Resultado<select name="r">${opciones(RESULTADOS)}</select></label><label>Nota<input name="nota" maxlength="140"></label><button class="pri">Guardar</button></form>`);
  $('#cop').onclick = async () => { try { await navigator.clipboard.writeText($('#msg').value); toast('Mensaje copiado.'); } catch { $('#msg').select(); toast('Selecciona y copia el mensaje.'); } };
  $('#f').onsubmit = e => {
    e.preventDefault(); (S.contactos[id] ??= []).unshift({ ...Object.fromEntries(new FormData(e.target)), f: hoy(), rol: ROL });
    anotar('Socios', `Contacto registrado ${id}`); save(); render(); fichaSocio(id); toast('Guardado.');
  };
}
const sociosAntes = { ...VIEWS.socios };
VIEWS.socios = {
  html() {
    const l = enSede(S.socios), c = l.filter(s => contactos(s).length && dias(contactos(s)[0].f) <= 30), ret = c.filter(s => [s.visita, s.ren].some(f => f && f >= contactos(s).at(-1).f)).length;
    return sociosAntes.html().replace('<div class="tabs">', `<div class="grid g4">${kpi('Por contactar', l.filter(FILTROS['Por contactar']).length, 'en riesgo o por vencer')}${kpi('Contactados', c.length, 'últimos 30 días')}${kpi('Volvieron o renovaron', c.length ? `${Math.round(100 * ret / c.length)}%` : '—', 'después del contacto')}</div><div class="tabs">`);
  },
  bind: sociosAntes.bind
};

/* ---------- Caja: cancelar un ticket regresa existencias ---------- */
function verTicket(v) {
  ticket(v); if (v.corte || v.socio) return;
  $('#print').insertAdjacentHTML('afterend', '<button id="ctk">Cancelar ticket</button>');
  $('#ctk').onclick = () => formulario(`Cancelar ${v.id}`, '<label>Motivo<input name="m" required maxlength="140"></label>', d => {
    v.cancelada = d.m; v.items.forEach(i => { const p = PRODUCTOS.find(q => q.n === i.n); if (p?.inv) S.tienda[v.sede][p.id] += i.c; });
    anotar('Caja', `${v.id} cancelado`); toast('Ticket cancelado. Las existencias regresaron a la tienda.');
  });
}

/* Completa también las demos guardadas antes de esta versión */
function prepararProcesos() {
  S.prev ??= {}; S.entregas ??= []; S.contactos ??= {};
  S.incidentes.forEach((i, k, l) => {
    i.id ??= 'IN-' + String(l.length - k).padStart(4, '0'); i.tipo ??= TIPOS_INC[2]; i.muro ??= (S.muros.find(m => m.sede === i.sede && i.t.includes(m.zona)) || S.muros.find(m => m.sede === i.sede))?.id;
    if (i.estado === 'Cerrado') { i.causa ??= CAUSAS[0]; i.accion ??= 'Pieza reemplazada y zona revisada'; i.verifico ??= 'Seguridad'; }
  });
}
