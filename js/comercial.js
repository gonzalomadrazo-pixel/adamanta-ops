/* ---------- Socios, acceso, punto de venta y clases ---------- */
const sedeOp = () => SEDE === 'Todas' ? SEDES[0] : SEDE;
const avisoSede = () => sedeOp();
const ahora = () => new Date().toTimeString().slice(0, 5);
const opciones = (l, sel) => l.map(o => `<option ${o === sel ? 'selected' : ''}>${esc(o)}</option>`).join('');
const al = (sel, fn, ev = 'onclick') => document.querySelectorAll(sel).forEach(x => x[ev] = e => fn(x, e));
function anotar(modulo, t) { S.log.unshift({ f: hoy(), h: ahora(), rol: ROL, modulo, t }); S.log.length = Math.min(S.log.length, 300); }
function formulario(titulo, campos, ok) {
  modal(`<h2>${titulo}</h2><form id="f" class="form">${campos}<button class="pri">Guardar</button></form>`);
  $('#f').onsubmit = e => { e.preventDefault(); if (ok(Object.fromEntries(new FormData(e.target))) !== false) { save(); modal(); render(); } };
}

const PLANES = { Mensual: [1250, 30], Trimestral: [3400, 91], Anual: [12000, 365], Estudiante: [950, 30] };
const estadoSocio = s => s.pausa ? ['Pausada', ''] : dias(s.vence) > 0 ? ['Vencida', 'bad'] : dias(s.vence) > -7 ? ['Por vencer', 'warn'] : ['Activa', 'ok'];
const vigente = s => !s.pausa && dias(s.vence) <= 0;
const riesgo = s => vigente(s) && dias(s.visita) > 21;
const masDias = (d, n) => iso(new Date(new Date(d + 'T12:00').getTime() + n * DAY));

function vender(sede, items, met, socio) {
  const v = { id: 'T-' + String(S.ventas.length + 1).padStart(5, '0'), f: hoy(), h: ahora(), sede, items, total: items.reduce((t, i) => t + i.precio * i.c, 0), met, socio };
  S.ventas.unshift(v); anotar('Caja', `${v.id} por ${mxn(v.total)} en ${sede}`); return v;
}
function ticket(v) {
  documento(`${encabezado('Ticket de venta', v.id)}${datos([['Sede', v.sede], ['Hora', v.h], ['Pago', v.met], ['Socio', v.socio || 'Público general']])}
  ${table(['Concepto', 'Cantidad', 'Importe'], v.items.map(i => `<tr><td>${esc(i.n)}</td><td class="num">${i.c}</td><td class="num">${mxn(i.precio * i.c)}</td></tr>`))}<p class="neto">Total <b>${mxn(v.total)}</b></p>`);
}
function fichaSocio(id) {
  const s = S.socios.find(x => x.id === id), [t, k] = estadoSocio(s);
  modal(`<div class="who">${avatar(s, 'lg')}<div><h2 style="margin:0">${esc(s.nombre)}</h2>${s.plan} · ${s.sede}<br>${pill(t, k)} ${pill(s.resp ? 'Responsiva firmada' : 'Sin responsiva', s.resp ? 'ok' : 'bad')} ${riesgo(s) ? pill('Riesgo de baja', 'warn') : ''}</div></div>
  ${datos([['ID', s.id], ['Socio desde', fecha(s.alta)], ['Vence', fecha(s.vence)], ['Última visita', fecha(s.visita)], ['Visitas del mes', s.visitas], ['Nivel', 'V' + s.nivel]])}
  ${seguimiento(s)}<br><div class="row"><button class="pri" id="ren">Cobrar renovación ${mxn(PLANES[s.plan][0])}</button><button id="con">Contactar</button><button id="pau">${s.pausa ? 'Reactivar' : 'Pausar'}</button>${s.resp ? '' : '<button id="resp">Firmar responsiva</button>'}</div>`);
  const listo = () => { save(); render(); fichaSocio(id); };
  $('#con').onclick = () => contactar(id);
  $('#ren').onclick = () => {
    s.vence = masDias(dias(s.vence) > 0 ? hoy() : s.vence, PLANES[s.plan][1]); s.pausa = false; s.ren = hoy();
    vender(s.sede, [{ n: `Membresía ${s.plan}`, precio: PLANES[s.plan][0], c: 1 }], 'Tarjeta', s.nombre); listo(); toast('Membresía renovada y cobrada.');
  };
  $('#pau').onclick = () => { if (s.pausa) { if (s.pausaDe) s.vence = masDias(s.vence, dias(s.pausaDe)); s.pausaDe = null; } else s.pausaDe = hoy(); /* los días en pausa no se pierden */
    s.pausa = !s.pausa; anotar('Socios', `${s.id} ${s.pausa ? 'pausada' : 'reactivada'}`); listo(); };
  if (!s.resp) $('#resp').onclick = () => { s.resp = true; anotar('Socios', `Responsiva firmada ${s.id}`); listo(); };
}

let QS = '', FS = 'Todos';
const FILTROS = { Todos: () => true, Activas: vigente, 'Por vencer': s => estadoSocio(s)[0] === 'Por vencer', Vencidas: s => estadoSocio(s)[0] === 'Vencida', 'Riesgo de baja': riesgo, 'Sin responsiva': s => !s.resp };
const tablaSocios = () => {
  const l = enSede(S.socios).filter(s => FILTROS[FS](s) && `${s.nombre} ${s.id}`.toLowerCase().includes(QS.toLowerCase()));
  return `<p>${l.length} socios${l.length > 50 ? ', se muestran 50' : ''}</p>` + table(['Socio', 'Plan', 'Sede', 'Vence', 'Última visita', 'Estado'], l.slice(0, 50).map(s => `<tr class="click" data-socio="${s.id}"><td><div class="who">${avatar(s)}<div>${esc(s.nombre)}<small>${s.id}</small></div></div></td><td>${s.plan}</td><td>${s.sede}</td><td>${fecha(s.vence)}</td><td>hace ${dias(s.visita)} d</td><td>${pill(...estadoSocio(s))}</td></tr>`));
};
const bindSocios = () => al('[data-socio]', x => fichaSocio(x.dataset.socio));
VIEWS.socios = {
  html() {
    const l = enSede(S.socios), n = f => l.filter(FILTROS[f]).length;
    return head('Socios y membresías', 'Vigencias, retención y cartas responsivas', `<input id="qs" placeholder="Buscar socio" value="${esc(QS)}"><button class="pri" id="as">Alta de socio</button>`) +
      `<div class="grid g4">${kpi('Activas', n('Activas'))}${kpi('Por vencer', n('Por vencer'), 'próximos 7 días')}${kpi('Riesgo de baja', n('Riesgo de baja'), 'más de 21 días sin venir')}${kpi('Sin responsiva', n('Sin responsiva'), 'no pueden escalar')}</div>
      <div class="tabs">${Object.keys(FILTROS).map(f => `<button data-fs="${f}" class="${f === FS ? 'on' : ''}">${f}</button>`).join('')}</div><div class="card" id="ts">${tablaSocios()}</div>`;
  },
  bind() {
    bindSocios();
    $('#qs').oninput = e => { QS = e.target.value; $('#ts').innerHTML = tablaSocios(); bindSocios(); };
    al('[data-fs]', x => { FS = x.dataset.fs; render(); });
    $('#as').onclick = () => formulario('Alta de socio', `<label>Nombre completo<input name="nombre" required></label><label>Plan<select name="plan">${opciones(Object.keys(PLANES))}</select></label><label>Sede<select name="sede">${opciones(SEDES, sedeOp())}</select></label>`, d => {
      const id = 'S-' + String(S.socios.length + 1).padStart(5, '0');
      S.socios.unshift({ id, ...d, alta: hoy(), vence: masDias(hoy(), PLANES[d.plan][1]), visita: hoy(), visitas: 0, nivel: 0, resp: false, pausa: false });
      vender(d.sede, [{ n: `Membresía ${d.plan}`, precio: PLANES[d.plan][0], c: 1 }], 'Tarjeta', d.nombre); toast('Socio dado de alta. Falta firmar su responsiva.');
    });
  }
};

/* ---------- Acceso ---------- */
const AFORO = 120;
const dentro = sede => S.accesos.filter(a => a.f === hoy() && a.sede === sede && !a.salida && a.h <= ahora());
let QA = '';
const buscarAcceso = () => QA.length < 2 ? '<p>Escribe al menos dos letras.</p>' : S.socios.filter(s => `${s.nombre} ${s.id}`.toLowerCase().includes(QA.toLowerCase())).slice(0, 6).map(s => `<div class="check"><div class="who">${avatar(s)}<div>${esc(s.nombre)}<small style="margin:0">${s.id} · ${s.plan}</small></div></div><span style="margin-left:auto">${pill(...estadoSocio(s))}</span><button class="sm pri" data-entra="${s.id}">Dar acceso</button></div>`).join('') || '<p>Sin resultados.</p>';
function bindAcceso() {
  al('[data-entra]', x => {
    const s = S.socios.find(y => y.id === x.dataset.entra), sede = sedeOp();
    const no = !vigente(s) ? 'membresía sin vigencia' : !s.resp ? 'falta carta responsiva' : S.accesos.some(a => a.f === hoy() && a.socio === s.id && !a.salida) ? 'ya está dentro' : dentro(sede).length >= AFORO ? 'aforo lleno' : '';
    if (no) { toast(`Acceso denegado: ${no}.`); if (!vigente(s) || !s.resp) fichaSocio(s.id); return; }
    S.accesos.unshift({ f: hoy(), h: ahora(), sede, socio: s.id, n: s.nombre }); s.visita = hoy(); s.visitas++; QA = '';
    anotar('Acceso', `Entrada ${s.id} en ${sede}`); save(); render(); toast(`Acceso permitido: ${s.nombre}.`);
  });
}
VIEWS.acceso = {
  html() {
    const l = dentro(sedeOp());
    return head('Control de acceso', `${avisoSede()} · valida vigencia, responsiva y aforo`) +
      `<div class="grid g2"><div class="card"><h2>Registrar entrada</h2><input id="qa" style="width:100%" placeholder="Nombre o ID del socio" value="${esc(QA)}"><div id="ra" style="margin-top:10px">${buscarAcceso()}</div></div>
      <div class="card"><h2>Aforo: ${l.length} de ${AFORO}</h2>${bar(100 * l.length / AFORO, l.length > AFORO * .85 ? 'bad' : 'ok')}<br>${SEDES.map(s => `<p>${s} <b style="float:right">${dentro(s).length}</b></p>`).join('')}</div></div>
      <div class="card"><h2>Dentro ahora</h2>${table(['Entrada', 'Socio', ''], l.slice(0, 40).map(a => `<tr><td>${a.h}</td><td>${esc(a.n)}</td><td><button class="sm" data-sale="${S.accesos.indexOf(a)}">Registrar salida</button></td></tr>`))}</div>`;
  },
  bind() {
    bindAcceso();
    $('#qa').oninput = e => { QA = e.target.value; $('#ra').innerHTML = buscarAcceso(); bindAcceso(); };
    al('[data-sale]', x => { S.accesos[x.dataset.sale].salida = ahora(); save(); render(); });
  }
};

/* ---------- Punto de venta ---------- */
const ventasHoy = sede => S.ventas.filter(v => v.f === hoy() && v.sede === sede && !v.cancelada && v.h <= ahora());
const PRODUCTOS = [['dia', 'Pase de día', 280], ['intro', 'Clase introductoria', 360], ['renta', 'Renta de equipo', 70], ['magnesia', 'Magnesia 200 g', 190, 1], ['bolsa', 'Bolsa de magnesia', 420, 1], ['cinta', 'Cinta para dedos', 85, 1], ['cepillo', 'Cepillo para presas', 140, 1], ['playera', 'Playera', 390, 1], ['cafe', 'Café', 55, 1], ['barra', 'Barra energética', 48, 1], ['agua', 'Agua mineral', 35, 1]].map(([id, n, precio, inv]) => ({ id, n, precio, inv }));
let CARRITO = {};
VIEWS.caja = {
  html() {
    const sede = sedeOp(), st = S.tienda[sede], ls = Object.entries(CARRITO).map(([id, c]) => [PRODUCTOS.find(p => p.id === id), c]), total = ls.reduce((t, [p, c]) => t + p.precio * c, 0);
    const vs = ventasHoy(sede), suma = m => vs.filter(v => !m || v.met === m).reduce((t, v) => t + v.total, 0);
    return head('Punto de venta', avisoSede(), '<button id="corte">Corte de caja</button>') +
      `<div class="grid g4">${kpi('Venta de hoy', mxn(suma()))}${kpi('Tickets', vs.length)}${kpi('Efectivo', mxn(suma('Efectivo')))}${kpi('Tarjeta', mxn(suma('Tarjeta')))}</div>
      <div class="grid g2"><div class="card"><h2>Productos</h2><div class="prods">${PRODUCTOS.map(p => `<button data-add="${p.id}" ${p.inv && st[p.id] <= (CARRITO[p.id] || 0) ? 'disabled' : ''}>${p.n}<br><b>${mxn(p.precio)}</b>${p.inv ? `<small>${st[p.id]} en tienda</small>` : ''}</button>`).join('')}</div></div>
      <div class="card"><h2>Cuenta</h2>${ls.map(([p, c]) => `<div class="check">${c} × ${p.n}<small>${mxn(p.precio * c)}</small><button class="sm" data-quita="${p.id}" aria-label="Quitar uno">−</button></div>`).join('') || '<p>Agrega productos para empezar.</p>'}<p class="neto" style="margin-top:12px">Total <b>${mxn(total)}</b></p>${total ? '<div class="row"><button class="pri" data-cobra="Tarjeta">Cobrar con tarjeta</button><button data-cobra="Efectivo">Efectivo</button></div>' : ''}</div></div>
      <div class="card"><h2>Tickets de hoy</h2>${table(['Folio', 'Hora', 'Conceptos', 'Pago', 'Total'], vs.map(v => `<tr class="click" data-tk="${v.id}"><td><b>${v.id}</b></td><td>${v.h}</td><td>${esc(v.items.map(i => `${i.c} ${i.n}`).join(', '))}</td><td>${v.met}</td><td class="num">${mxn(v.total)}</td></tr>`))}</div>`;
  },
  bind() {
    const sede = sedeOp();
    al('[data-add]', x => { CARRITO[x.dataset.add] = (CARRITO[x.dataset.add] || 0) + 1; render(); });
    al('[data-quita]', x => { if (!--CARRITO[x.dataset.quita]) delete CARRITO[x.dataset.quita]; render(); });
    al('[data-tk]', x => verTicket(S.ventas.find(v => v.id === x.dataset.tk)));
    al('[data-cobra]', x => {
      const items = Object.entries(CARRITO).map(([id, c]) => { const p = PRODUCTOS.find(q => q.id === id); return { id, n: p.n, precio: p.precio, c, inv: p.inv }; });
      if (items.some(i => i.inv && S.tienda[sede][i.id] < i.c)) return toast('No hay existencias suficientes en esta sede.');
      items.forEach(i => { if (i.inv) S.tienda[sede][i.id] -= i.c; });
      const v = vender(sede, items, x.dataset.cobra); CARRITO = {}; save(); render(); ticket(v);
    });
    $('#corte').onclick = () => {
      const vs = ventasHoy(sede), t = m => vs.filter(v => v.met === m).reduce((a, v) => a + v.total, 0);
      documento(`${encabezado('Corte de caja', sede)}${table(['Forma de pago', 'Importe'], [renglon('Tarjeta', mxn(t('Tarjeta'))), renglon('Efectivo', mxn(t('Efectivo'))), renglon('Total', mxn(t('Tarjeta') + t('Efectivo')), 'total')])}<p>${vs.length} tickets</p>${firmas('Recepción', 'Gerencia de sede')}`);
    };
  }
};

/* ---------- Clases ---------- */
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const hoyIdx = () => (new Date().getDay() + 6) % 7;
const ocup = c => c.base + c.res.length;
VIEWS.clases = {
  html() {
    const l = S.clases.filter(c => c.sede === sedeOp()), horas = [...new Set(l.map(c => c.hora))].sort();
    const oc = Math.round(100 * l.reduce((t, c) => t + Math.min(c.cupo, ocup(c)), 0) / l.reduce((t, c) => t + c.cupo, 0));
    return head('Clases y reservas', avisoSede()) + `<div class="grid g4">${kpi('Ocupación semanal', oc + '%')}${kpi('Clases por semana', l.length)}${kpi('Clases llenas', l.filter(c => ocup(c) >= c.cupo).length)}${kpi('Baja demanda', l.filter(c => ocup(c) < c.cupo * .4).length, 'menos de 40% de cupo')}</div>
      <div class="card scroll"><div class="semana"><span></span>${DIAS.map((d, i) => `<b class="${i === hoyIdx() ? 'hoy' : ''}">${d}</b>`).join('')}${horas.map(h => `<span>${h}</span>${DIAS.map((_, i) => { const c = l.find(x => x.dia === i && x.hora === h); return c ? `<button data-clase="${c.id}"><b>${c.n}</b><small>${ocup(c)}/${c.cupo} lugares</small>${bar(100 * ocup(c) / c.cupo, ocup(c) >= c.cupo ? 'bad' : 'ok')}</button>` : '<i></i>'; }).join('')}`).join('')}</div></div>`;
  },
  bind() {
    al('[data-clase]', x => {
      const c = S.clases.find(y => y.id === +x.dataset.clase), coach = S.emps.find(e => e.id === c.coach), nom = id => S.socios.find(s => s.id === id)?.nombre;
      modal(`<h2>${c.n} · ${DIAS[c.dia]} ${c.hora}</h2><div class="who">${avatar(coach)}<div>${esc(coach.nombre)}<small>${coach.baja ? 'Dado de baja: reasignar' : 'Coach'}</small></div></div><p style="margin:12px 0">${ocup(c)} de ${c.cupo} lugares · ${c.espera.length} en lista de espera</p>${[...c.res.map(id => [id, 'Reservado', 'ok']), ...c.espera.map(id => [id, 'En espera', 'warn'])].map(([id, t, k]) => `<div class="check">${esc(nom(id))}<small>${pill(t, k)}</small><button class="sm" data-canc="${id}">Cancelar</button></div>`).join('')}<form id="f" class="row" style="margin-top:14px"><input name="id" required placeholder="ID del socio, ej. S-00012"><button class="pri">${ocup(c) >= c.cupo ? 'Agregar a espera' : 'Reservar'}</button></form>`);
      const listo = () => { save(); render(); document.querySelector(`[data-clase="${c.id}"]`).click(); };
      $('#f').onsubmit = e => {
        e.preventDefault(); const s = S.socios.find(y => y.id === new FormData(e.target).get('id').trim().toUpperCase());
        if (!s) return toast('No existe ese socio.'); if (!vigente(s)) return toast('Su membresía no está vigente.');
        if ([...c.res, ...c.espera].includes(s.id)) return toast('Ya está registrado en esta clase.');
        (ocup(c) >= c.cupo ? c.espera : c.res).push(s.id); anotar('Clases', `${s.id} en ${c.n}`); listo();
      };
      al('[data-canc]', b => {
        const id = b.dataset.canc, tenia = c.res.includes(id);
        c.res = c.res.filter(y => y !== id); c.espera = c.espera.filter(y => y !== id);
        if (tenia && c.espera.length) { c.res.push(c.espera.shift()); toast('Lugar asignado a la lista de espera.'); }
        listo();
      });
    });
  }
};
