/* ---------- Equipo: hoja de vida, inspección al rotar, traslado y etiqueta ---------- */
const TEXTIL = ['Tejido sin cortes ni desgaste', 'Costuras completas', 'Sin rigidez ni decoloración'];
const METAL = ['Sin deformación ni filos', 'Cierre y seguro funcionan', 'Sin corrosión'];
const OTRO = ['Estructura sin daño', 'Todas sus partes completas', 'Limpio y listo para usar'];
const PUNTOS = { cuerda: TEXTIL, arnes: TEXTIL, cinta: TEXTIL, mosqueton: METAL, asegurador: METAL, autobelay: METAL };
const eqPor = id => S.eq.find(e => e.id === id);
function mover(e, t, nota = '') {
  e.u0 ??= e.ultima; /* conserva la historia previa a tus cambios */
  (S.movs[e.id] ??= []).unshift({ f: hoy(), t, nota, por: ROL });
}
function historia(e) {
  const c = tipo(e.tipo), l = [...(S.movs[e.id] || [])];
  let d = e.u0 || e.ultima;
  for (let i = 0; i < 5 && d > e.compra; i++, d = masDias(d, -c.rota)) l.push({ f: d, t: 'Rotación e inspección', nota: '', por: responsable(e.sede, e.id).nombre });
  return [...l, { f: e.compra, t: 'Compra', nota: '', por: S.provs[c.prov].razon }];
}
function fichaEq(id) {
  const e = eqPor(id), c = tipo(e.tipo), [t, k] = estadoEq(e), usada = Math.min(100, Math.round(100 * dias(e.compra) / c.vida)), fuera = e.estado === 'Retirado';
  modal(`<div class="who">${ilustra(e.tipo).replace('thumb', 'mini')}<div><h2 style="margin:0">${e.id}</h2>${c.n} · ${e.sede}<br>${pill(t, k)}</div></div>
  ${datos([['Compra', fecha(e.compra)], ['Fin de vida útil', fecha(masDias(e.compra, c.vida))], ['Última rotación', fecha(e.ultima)], ['Próxima rotación', fuera ? '—' : fecha(masDias(e.ultima, c.rota))], ['Encargado', responsable(e.sede, e.id).nombre], ['Costo de reposición', mxn(c.costo)]])}
  <p>Vida útil usada: ${usada}%</p>${bar(usada, usada >= 100 ? 'bad' : usada > 80 ? '' : 'ok')}
  <h3 style="margin-top:18px">Hoja de vida</h3><div class="time">${historia(e).map(h => `<p><b>${fecha(h.f)}</b> · <span>${h.t}</span><br><span>${esc(h.por)}</span>${h.nota ? `<br><span>${esc(h.nota)}</span>` : ''}</p>`).join('')}</div>
  <div class="row">${fuera ? '' : `${usada >= 100 ? '' : '<button class="pri" id="ei">Rotar e inspeccionar</button>'}<button id="et">Trasladar</button><button id="er">Retirar</button>`}<button id="ee">Imprimir etiqueta</button></div>`);
  $('#ee').onclick = () => etiqueta(e);
  if (fuera) return;
  if ($('#ei')) $('#ei').onclick = () => inspeccionEq(id);
  $('#er').onclick = () => inspeccionEq(id, true);
  $('#et').onclick = () => formulario(`Trasladar ${id}`, `<label>Sede de destino<select name="sede">${opciones(SEDES.filter(s => s !== e.sede))}</select></label>`, d => {
    mover(e, 'Traslado', `${e.sede} → ${d.sede}`); e.sede = d.sede; anotar('Equipo', `${id} trasladado`);
    toast(autoReq() ? 'Traslado hecho. La sede de origen quedó bajo mínimo: requisición creada.' : 'Traslado hecho.');
  });
}
function inspeccionEq(id, soloRetiro) {
  const e = eqPor(id), c = tipo(e.tipo);
  modal(`<h2>${soloRetiro ? 'Retirar de servicio' : 'Rotación e inspección'} · ${id}</h2><p>${c.n} · ${e.sede}</p>${soloRetiro ? '' : (PUNTOS[e.tipo] || OTRO).map(t => `<label class="check"><input type="checkbox">${t}</label>`).join('')}<label style="display:block;margin:14px 0">Observaciones<input id="en" style="width:100%" maxlength="140"></label><div class="row">${soloRetiro ? '' : '<button class="pri" id="apto">Apto: rotar</button>'}<button id="noapto">No apto: retirar</button></div>`);
  const fin = t => { save(); modal(); render(); toast(t); };
  if (!soloRetiro) $('#apto').onclick = () => {
    if ([...document.querySelectorAll('#modal [type=checkbox]')].some(x => !x.checked)) return toast('Si un punto falla, la pieza no es apta: retírala.');
    mover(e, 'Rotación e inspección', $('#en').value.trim()); e.ultima = hoy(); anotar('Equipo', `${id} rotado`); fin(`${id} rotado y revisado.`);
  };
  $('#noapto').onclick = () => {
    const nota = $('#en').value.trim(); if (!nota) { $('#en').focus(); return toast('Escribe el motivo del retiro.'); }
    mover(e, 'Retirado de servicio', nota); e.estado = 'Retirado'; anotar('Equipo', `${id} retirado`);
    fin(autoReq() ? 'Stock bajo mínimo: requisición creada automáticamente.' : 'Equipo retirado.');
  };
}
/* Código de barras Code 39: lo lee cualquier lector y escribe la serie en el buscador */
const C39 = Object.fromEntries('0nnnwwnwnn 1wnnwnnnnw 2nnwwnnnnw 3wnwwnnnnn 4nnnwwnnnw 5wnnwwnnnn 6nnwwwnnnn 7nnnwnnwnw 8wnnwnnwnn 9nnwwnnwnn Awnnnnwnnw Bnnwnnwnnw Cwnwnnwnnn Dnnnnwwnnw Ewnnnwwnnn Fnnwnwwnnn Gnnnnnwwnw Hwnnnnwwnn Innwnnwwnn Jnnnnwwwnn Kwnnnnnnww Lnnwnnnnww Mwnwnnnnwn Nnnnnwnnww Ownnnwnnwn Pnnwnwnnwn Qnnnnnnwww Rwnnnnnwwn Snnwnnnwwn Tnnnnwnwwn Uwwnnnnnnw Vnwwnnnnnw Wwwwnnnnnn Xnwnnwnnnw Ywwnnwnnnn Znwwnwnnnn -nwnnnnwnw *nwnnwnwnn'.split(' ').map(x => [x[0], x.slice(1)]));
function barras39(t) {
  let x = 10, s = '';
  for (const ch of `*${t}*`) { [...C39[ch]].forEach((w, i) => { const a = w === 'w' ? 3 : 1; if (i % 2 === 0) s += `<rect x="${x}" width="${a}" height="50"/>`; x += a; }); x++; }
  return `<svg class="c39" viewBox="0 0 ${x + 9} 50" preserveAspectRatio="none" shape-rendering="crispEdges" role="img" aria-label="${t}"><rect width="${x + 9}" height="50" fill="#fff"/><g fill="#000">${s}</g></svg>`;
}
const etiqueta = e => documento(`<div class="etiqueta"><div class="who">${logo}<div><b>${tipo(e.tipo).n}</b><small>${e.sede}</small></div></div>${barras39(e.id)}<h2>${e.id}</h2><p><span>Fin de vida útil</span> <b>${fecha(masDias(e.compra, tipo(e.tipo).vida))}</b></p></div>`);
const equipoBind = VIEWS.equipo.bind;
VIEWS.equipo.bind = () => { equipoBind(); al('[data-eq]', x => fichaEq(x.dataset.eq)); al('[data-rotar]', x => inspeccionEq(x.dataset.rotar)); al('[data-retirar]', x => inspeccionEq(x.dataset.retirar, true)); };

/* ---------- Caja: movimientos de efectivo y corte con arqueo ---------- */
const FONDO = 2000, BILLETES = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
function turnoCaja(sede) {
  const vs = ventasHoy(sede).filter(v => !v.corte), t = m => vs.filter(v => v.met === m).reduce((a, v) => a + v.total, 0);
  const movs = S.movcaja.filter(m => m.sede === sede && !m.corte), mov = movs.reduce((a, m) => a + (m.tipo === 'Retiro' ? -1 : 1) * m.monto, 0);
  return { vs, movs, mov, tarjeta: t('Tarjeta'), efectivo: t('Efectivo'), esperado: FONDO + t('Efectivo') + mov };
}
function hojaCorte(c) {
  documento(`${encabezado('Corte de caja', c.id)}${datos([['Sede', c.sede], ['Fecha', `${fecha(c.f)} ${c.h}`], ['Tickets', c.tickets], ['Realizó', c.rol]])}
  ${table(['Concepto', 'Importe'], [renglon('Fondo inicial', mxn(FONDO)), renglon('Ventas en efectivo', mxn(c.efectivo)), renglon('Retiros y depósitos', mxn(c.mov)), renglon('Efectivo esperado', mxn(c.esperado), 'total'), renglon('Efectivo contado', mxn(c.contado)), renglon('Diferencia', mxn(c.dif), 'total'), renglon('Ventas con tarjeta', mxn(c.tarjeta))])}${c.nota ? `<p><b>Explicación</b> <span>${esc(c.nota)}</span></p>` : ''}${firmas('Recepción', 'Gerencia de sede')}`);
}
const estadoCorte = c => !c.dif ? ['Cuadrado', 'ok'] : c.rev ? ['Diferencia revisada', ''] : [c.dif < 0 ? 'Faltante' : 'Sobrante', 'bad'];
function hacerCorte(sede) {
  const t = turnoCaja(sede);
  modal(`<h2>Corte de caja · ${sede}</h2><p>Cuenta el efectivo, incluido el fondo de ${mxn(FONDO)}.</p><form id="f"><div class="billetes">${BILLETES.map(b => `<label><b>$${b}</b><input type="number" min="0" step="1" inputmode="numeric" data-b="${b}" placeholder="0"></label>`).join('')}</div>
  <div class="facts"><div><small>Efectivo esperado</small><b>${mxn(t.esperado)}</b></div><div><small>Efectivo contado</small><b id="cc"></b></div><div><small>Diferencia</small><b id="cd"></b></div></div>
  <label id="cn" style="display:block;margin-bottom:14px">Explica la diferencia<input name="nota" style="width:100%" maxlength="140"></label><button class="pri">Cerrar corte</button></form>`);
  const contar = () => [...document.querySelectorAll('[data-b]')].reduce((a, i) => a + i.dataset.b * Math.max(0, Math.floor(+i.value || 0)), 0);
  const pinta = () => { const n = contar(), d = n - t.esperado; $('#cc').textContent = mxn(n); $('#cd').textContent = mxn(d); $('#cd').style.color = d ? 'var(--bad)' : ''; $('#cn').hidden = !d; $('#cn').style.display = d ? 'block' : 'none'; };
  $('#f').oninput = pinta; pinta();
  $('#f').onsubmit = e => {
    e.preventDefault(); const contado = contar(), dif = contado - t.esperado, nota = dif ? e.target.nota.value.trim() : '';
    if (dif && !nota) return toast('Explica la diferencia para cerrar.');
    const c = { id: 'CC-' + String(S.cortes.length + 1).padStart(4, '0'), f: hoy(), h: ahora(), sede, rol: ROL, tickets: t.vs.length, tarjeta: t.tarjeta, efectivo: t.efectivo, mov: t.mov, esperado: t.esperado, contado, dif, nota };
    [...t.vs, ...t.movs].forEach(x => x.corte = c.id); S.cortes.unshift(c); anotar('Caja', `Corte ${c.id} en ${sede}`); save(); render(); hojaCorte(c);
  };
}
const cajaBase = { ...VIEWS.caja };
VIEWS.caja = {
  html() {
    const sede = sedeOp(), t = turnoCaja(sede);
    return cajaBase.html().replace('<button id="corte">', '<button id="mov">Retiro o depósito</button><button id="corte">') +
      `<div class="card"><h2>Cortes de caja</h2><p><span>Efectivo esperado ahora en caja</span> <b>${mxn(t.esperado)}</b></p><br>${table(['Folio', 'Fecha', 'Tickets', 'Esperado', 'Contado', 'Diferencia', 'Estado', ''], S.cortes.filter(c => c.sede === sede).slice(0, 10).map(c => `<tr><td><button class="link" data-corte="${c.id}">${c.id}</button></td><td>${fecha(c.f)} ${c.h}</td><td>${c.tickets}</td><td class="num">${mxn(c.esperado)}</td><td class="num">${mxn(c.contado)}</td><td class="num">${mxn(c.dif)}</td><td>${pill(...estadoCorte(c))}${c.nota ? `<small>${esc(c.nota)}</small>` : ''}</td><td>${c.dif && !c.rev && ROL !== 'Recepción' ? `<button class="sm" data-rev="${c.id}">Marcar revisada</button>` : ''}</td></tr>`))}</div>`;
  },
  bind() {
    cajaBase.bind(); const sede = sedeOp();
    $('#corte').onclick = () => hacerCorte(sede);
    $('#mov').onclick = () => formulario('Retiro o depósito de efectivo', `<label>Tipo<select name="tipo"><option>Retiro</option><option>Depósito</option></select></label><label>Monto<input type="number" name="monto" min="1" step="1" required></label><label>Motivo<input name="motivo" required maxlength="140"></label>`, d => {
      if (d.tipo === 'Retiro' && +d.monto > turnoCaja(sede).esperado) { toast('No hay tanto efectivo en caja.'); return false; }
      S.movcaja.push({ ...d, monto: +d.monto, sede, f: hoy(), h: ahora() }); anotar('Caja', `${d.tipo} de ${mxn(+d.monto)} en ${sede}`); toast('Guardado.');
    });
    al('[data-corte]', x => hojaCorte(S.cortes.find(c => c.id === x.dataset.corte)));
    al('[data-rev]', x => { S.cortes.find(c => c.id === x.dataset.rev).rev = true; anotar('Caja', `Diferencia revisada ${x.dataset.rev}`); save(); render(); });
  }
};

/* ---------- Turnos: descansos y propuesta de cobertura ---------- */
const trabaja = t => t === 'M' || t === 'T';
const semana = (e, get = turnoDe) => DIAS.map((_, i) => get(e, i));
function reglas(sede) {
  return S.emps.filter(e => !e.baja && e.sede === sede).flatMap(e => {
    const s = semana(e), r = [];
    if (s.every(trabaja)) r.push([e, 'Sin día de descanso']);
    s.forEach((t, i) => { if (t === 'T' && s[i + 1] === 'M') r.push([e, `Cierra ${DIAS[i]} y abre ${DIAS[i + 1]}`]); });
    return r;
  });
}
/* Primero mueve a quien sobra en el otro turno; si no hay, llama a quien descansa y trabaja menos días. Nunca deja a nadie sin descanso ni cerrando y abriendo al día siguiente. */
function proponer(sede) {
  const l = S.emps.filter(e => !e.baja && e.sede === sede), tmp = {}, get = (e, i) => tmp[`${e.id}|${i}`] || turnoDe(e, i), cambios = [], faltan = [];
  const n = (i, t) => l.filter(e => get(e, i) === t).length, dt = e => semana(e, get).filter(trabaja).length;
  const cabe = (e, i, t) => !(t === 'M' && i && get(e, i - 1) === 'T') && !(t === 'T' && i < 6 && get(e, i + 1) === 'M');
  for (let i = hoyIdx(); i < 7; i++) for (const t of ['M', 'T']) while (n(i, t) < MIN_TURNO) {
    const o = t === 'M' ? 'T' : 'M', menos = (a, b) => dt(a) - dt(b);
    const e = (n(i, o) > MIN_TURNO && l.filter(x => get(x, i) === o && cabe(x, i, t)).sort(menos)[0]) || l.filter(x => get(x, i) === 'D' && dt(x) < 6 && cabe(x, i, t)).sort(menos)[0];
    if (!e) { faltan.push([i, t, MIN_TURNO - n(i, t)]); break; }
    cambios.push({ e, i, de: get(e, i), a: t }); tmp[`${e.id}|${i}`] = t;
  }
  return { cambios, faltan };
}
const NOMT = { M: 'Matutino', T: 'Vespertino', D: 'Descanso', V: 'Vacaciones' };
const turnosBase = { ...VIEWS.turnos };
VIEWS.turnos = {
  html() {
    const sede = sedeOp(), r = reglas(sede), h = huecos(sede);
    return turnosBase.html().replace('<div class="row"></div>', `<div class="row"><button id="imp">Imprimir horario</button><button class="pri" id="prop" ${h ? '' : 'disabled'}>${h ? 'Proponer cobertura' : 'Semana cubierta'}</button></div>`) +
      `<div class="card"><h2>Descansos por revisar</h2>${r.map(([e, t]) => `<div class="check"><span>${esc(e.nombre)}</span><small>${pill(t, 'warn')}</small></div>`).join('') || '<p>Todos tienen descanso suficiente.</p>'}</div>`;
  },
  bind() {
    turnosBase.bind(); const sede = sedeOp();
    $('#imp').onclick = () => documento(`${encabezado('Horario semanal', sede)}${table(['Persona', ...DIAS.map((d, i) => `${d} ${+masDias(lunes(), i).slice(8)}`)], S.emps.filter(e => !e.baja && e.sede === sede).map(e => `<tr><td>${esc(e.nombre)}</td>${semana(e).map(t => `<td>${t}</td>`).join('')}</tr>`))}<p><span>M matutino, T vespertino, D descanso, V vacaciones</span></p>`);
    $('#prop').onclick = () => {
      const { cambios, faltan } = proponer(sede);
      modal(`<h2>Propuesta de cobertura · ${sede}</h2><p>Respeta un día de descanso y evita cerrar y abrir al día siguiente.</p>${cambios.map((c, k) => `<label class="check"><input type="checkbox" checked data-k="${k}"><b>${DIAS[c.i]}</b> <span>${esc(c.e.nombre)}</span><small><span>${NOMT[c.de]}</span> → <span>${NOMT[c.a]}</span></small></label>`).join('') || '<p>No hay cambios posibles sin romper los descansos.</p>'}${faltan.length ? `<h3 style="margin-top:18px">Sin solución con el personal de la sede</h3><p>Pide apoyo a otra sede o abre una vacante.</p>${faltan.map(([i, t, n]) => `<div class="check"><b>${DIAS[i]}</b> <span>${NOMT[t]}</span><small>${pill(n === 1 ? 'Falta 1 persona' : `Faltan ${n} personas`, 'bad')}</small></div>`).join('')}` : ''}${cambios.length ? '<br><button class="pri" id="apl">Aplicar cambios</button>' : ''}`);
      if (cambios.length) $('#apl').onclick = () => {
        const si = [...document.querySelectorAll('[data-k]')].filter(x => x.checked).map(x => cambios[x.dataset.k]);
        si.forEach(c => S.turnos[`${c.e.id}|${c.i}`] = c.a); anotar('Turnos', `${si.length} cambios de turno en ${sede}`); save(); modal(); render(); toast('Turnos actualizados.');
      };
    };
  }
};

/* ---------- Nómina: incidencias y autorización que congela el periodo ---------- */
const periodo = () => hoy().slice(0, 8) + (+hoy().slice(8) <= 15 ? 'Q1' : 'Q2');
const NOVEDADES = {
  'Horas extra': ['Horas', (e, n) => e.bruto / 240 * 2 * n],
  'Bono especial': ['Monto', (e, n) => n],
  'Falta sin goce': ['Días', (e, n) => -e.bruto / 30 * n],
  'Préstamo': ['Monto', (e, n) => n, true]
};
const novedades = e => (S.noved || []).filter(x => x.emp === e.id && x.per === periodo());
/* gravable: suma o resta antes de impuestos; prestamo: se descuenta del neto */
function extrasNom(e) {
  const r = { extra: 0, prestamo: 0 };
  novedades(e).forEach(x => { const [, f, neto] = NOVEDADES[x.tipo]; r[neto ? 'prestamo' : 'extra'] += f(e, x.n); });
  return r;
}
const nomActual = () => S.nominas?.[periodo()] || { estado: 'Borrador' };
const PASOS = ['Borrador', 'En revisión', 'Autorizada', 'Pagada'];
const AUTORIZA = ['Dirección', 'Finanzas'];
const nominaBase = { ...VIEWS.nomina };
VIEWS.nomina = {
  html() {
    const n = nomActual(), k = PASOS.indexOf(n.estado), borr = k === 0, aut = AUTORIZA.includes(ROL), todos = S.emps.filter(e => !e.baja), ns = S.noved.filter(x => x.per === periodo() && activos().some(e => e.id === x.emp));
    const revisar = todos.map(e => [e, calc(e)]).flatMap(([e, c]) => [c.neto <= 0 && [e, 'Neto en cero o negativo'], Math.abs(c.extra) > c.base * .2 && [e, 'Incidencias mayores al 20% del sueldo'], dias(e.alta) < 15 && [e, 'Ingreso reciente: revisa días trabajados']]).filter(Boolean);
    const boton = [`<button class="pri" data-paso="1">Enviar a revisión</button>`, aut ? '<button data-paso="0">Devolver</button><button class="pri" data-paso="2">Autorizar nómina</button>' : '<p>Espera la autorización de Dirección o Finanzas.</p>', aut ? '<button data-paso="0">Reabrir</button><button class="pri" data-paso="3">Marcar como pagada</button>' : '', ''][k];
    const panel = `<div class="card"><div class="pasos">${PASOS.map((p, i) => `<span class="${i < k ? 'ya' : i === k ? 'on' : ''}">${p}</span>`).join('')}</div><p>${k >= 2 ? 'Los importes quedaron congelados: cambios de sueldo o de incidencias ya no los mueven.' : 'La autorización cubre todas las sedes y congela los importes.'}</p>${n.f ? `<p><small><span>${esc(n.rol)}</span> · <span>${fecha(n.f)}</span></small></p>` : ''}<div class="row" style="margin-top:12px">${boton}</div></div>
      <div class="grid g2" style="margin-top:18px"><div class="card"><div class="head" style="margin-bottom:8px"><h2>Incidencias del periodo</h2>${borr ? '<button class="sm pri" id="nn">Agregar</button>' : ''}</div>${ns.map(x => { const e = S.emps.find(y => y.id === x.emp), v = NOVEDADES[x.tipo][1](e, x.n) * (x.tipo === 'Préstamo' ? -1 : 1); return `<div class="check"><div><span>${esc(e.nombre)}</span><small style="margin:0"><span>${x.tipo}</span>${x.tipo === 'Horas extra' ? ` · <span>${x.n} horas</span>` : x.tipo === 'Falta sin goce' ? ` · <span>${x.n === 1 ? '1 día' : `${x.n} días`}</span>` : ''}</small></div><b style="margin-left:auto">${mxn(v)}</b>${borr ? `<button class="sm" data-qn="${S.noved.indexOf(x)}">Quitar</button>` : ''}</div>`; }).join('') || '<p>Sin incidencias.</p>'}</div>
      <div class="card"><h2>Por revisar antes de autorizar</h2>${revisar.slice(0, 8).map(([e, t]) => `<div class="check"><span>${esc(e.nombre)}</span><small>${pill(t, 'warn')}</small></div>`).join('') || '<p>Todo en orden.</p>'}</div></div>`;
    return nominaBase.html().replace('<div class="grid g4">', () => panel + '<div class="grid g4" style="margin-top:18px">');
  },
  bind() {
    nominaBase.bind();
    al('[data-paso]', x => {
      const i = +x.dataset.paso, p = periodo(), c = i >= 2 ? S.nominas[p].c || Object.fromEntries(S.emps.filter(e => !e.baja).map(e => [e.id, calc(e)])) : undefined;
      S.nominas[p] = { estado: PASOS[i], rol: ROL, f: hoy(), c }; anotar('Nómina', `Nómina: ${PASOS[i]}`); save(); render(); toast(`Nómina: ${PASOS[i]}.`);
    });
    al('[data-qn]', x => { S.noved.splice(x.dataset.qn, 1); save(); render(); });
    if ($('#nn')) $('#nn').onclick = () => {
      formulario('Agregar incidencia', `<label>Persona<select name="emp">${activos().map(e => `<option value="${e.id}">${esc(e.nombre)} · ${e.id}</option>`).join('')}</select></label><label>Tipo<select name="tipo">${opciones(Object.keys(NOVEDADES))}</select></label><label><span id="nu">Horas</span><input type="number" name="n" min="0.5" step="0.5" required></label>`, d => {
        const n = +d.n;
        if (d.tipo === 'Horas extra' && n > 18) { toast('Máximo 18 horas extra dobles por quincena.'); return false; }
        if (d.tipo === 'Falta sin goce' && n > 15) { toast('La quincena tiene máximo 15 días.'); return false; }
        S.noved.push({ emp: d.emp, tipo: d.tipo, n, per: periodo() }); anotar('Nómina', `Incidencia agregada a ${d.emp}`); toast('Guardado.');
      });
      $('#f').tipo.onchange = e => $('#nu').replaceChildren(NOVEDADES[e.target.value][0]);
    };
  }
};

/* Datos iniciales; también completa las demos guardadas antes de esta versión */
function prepararControl() {
  S.movs ??= {}; S.movcaja ??= []; S.nominas ??= {};
  S.noved ??= [['AD-007', 'Horas extra', 6], ['AD-021', 'Bono especial', 800], ['AD-034', 'Falta sin goce', 1], ['AD-052', 'Préstamo', 500]].filter(x => S.emps.some(e => e.id === x[0] && !e.baja)).map(([emp, tipo, n]) => ({ emp, tipo, n, per: periodo() }));
  S.cortes ??= [1, 2, 3].flatMap(d => SEDES.map((sede, i) => {
    const h = hash(sede + d), efectivo = 1200 + h % 90 * 35, dif = d === 1 && i === 1 ? -120 : d === 2 && i === 4 ? 50 : 0;
    return { f: ago(d), h: `21:${10 + h % 45}`, sede, rol: 'Recepción', tickets: 14 + h % 20, tarjeta: 6000 + h % 70 * 110, efectivo, mov: 0, esperado: FONDO + efectivo, contado: FONDO + efectivo + dif, dif, nota: dif < 0 ? 'Cambio mal entregado en un ticket' : dif ? 'Cliente dejó propina en caja' : '' };
  })).map((c, i, l) => ({ id: 'CC-' + String(l.length - i).padStart(4, '0'), ...c }));
}
