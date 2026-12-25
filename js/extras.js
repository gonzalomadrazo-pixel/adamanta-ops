/* ---------- Gráficas del tablero: una serie, un tono, valor directo ---------- */
const barras = (titulo, datos, fmt = v => v) => {
  const max = Math.max(...datos.map(d => d[1]), 1);
  return `<div class="card"><h2>${titulo}</h2>${datos.map(([n, v]) => `<div class="hbar" title="${n}: ${fmt(v)}"><span>${n}</span><div><i style="width:${70 * v / max}%"></i><b>${fmt(v)}</b></div></div>`).join('')}</div>`;
};
const tableroBase = VIEWS.tablero.html;
VIEWS.tablero.html = () => {
  const sedes = SEDE === 'Todas' ? SEDES : [SEDE], emps = activos();
  return tableroBase() + `<div class="grid g2">${barras('Nómina quincenal por sede', sedes.map(s => [s, emps.filter(e => e.sede === s).reduce((t, e) => t + calc(e).neto, 0)]), v => '$' + Math.round(v / 1000) + ' mil')}${barras('Equipo por atender por sede', sedes.map(s => [s, S.eq.filter(e => e.sede === s && estadoEq(e)[1] === 'bad').length]))}</div>`;
};

/* ---------- Mapa de muros ---------- */
const ZONAS = [[20, 20, '20,20 250,20 235,95 20,110'], [270, 20, '270,20 500,20 500,120 300,95'], [20, 140, '20,135 170,125 190,230 20,230'], [300, 135, '290,130 500,150 500,230 275,230']];
const mapa = sede => `<div class="card"><h3>Plano · ${sede}</h3><svg viewBox="0 0 520 250" class="plano">${S.muros.filter(m => m.sede === sede).map((m, i) => {
  const atras = dias(m.ultima) > m.cada, pronto = !atras && dias(m.ultima) >= m.cada - 2;
  const [, , pts] = ZONAS[i % 4], xy = pts.split(' ').map(p => p.split(',').map(Number));
  const cx = xy.reduce((t, p) => t + p[0], 0) / 4, cy = xy.reduce((t, p) => t + p[1], 0) / 4;
  return `<g data-zona="${m.id}" tabindex="0" class="${m.cerrada || atras ? 'bad' : pronto ? 'warn' : 'ok'}"><title>${m.zona}: última inspección ${fecha(m.ultima)}</title><polygon points="${pts}"/><text x="${cx}" y="${cy - 4}">${m.zona}</text><text x="${cx}" y="${cy + 14}" class="sub">${m.cerrada ? '✕ Cerrada' : atras ? '! Atrasada' : pronto ? '• Toca pronto' : '✓ Al día'}</text></g>`;
}).join('')}</svg></div>`;
const murosBase = VIEWS.muros.html, murosBind = VIEWS.muros.bind;
VIEWS.muros.html = () => murosBase().replace('<div class="grid g3">', `<div class="grid g2">${(SEDE === 'Todas' ? SEDES : [SEDE]).map(mapa).join('')}</div><div class="grid g3">`);
VIEWS.muros.bind = () => {
  murosBind();
  document.querySelectorAll('[data-zona]').forEach(g => {
    g.onclick = () => document.querySelector(`[data-insp="${g.dataset.zona}"]`).click();
    g.onkeydown = e => { if (e.key === 'Enter') g.onclick(); };
  });
};

/* ---------- Vacaciones: solicitudes, aprobación y calendario ---------- */
function sembrarSolicitudes() {
  if (S.sols) return;
  S.sols = [3, 17, 34, 52, 71, 88].map((n, i) => ({ id: i + 1, emp: S.emps[n].id, a: ago(-(5 + i * 3)), b: ago(-(8 + i * 3 + i % 3)), estado: 'Pendiente' }));
}
const largo = s => Math.round((new Date(s.b) - new Date(s.a)) / DAY) + 1;
/* Compañeros de la misma sede y área que ya están fuera en esas fechas */
const empalmes = (e, a, b) => S.emps.filter(x => x !== e && !x.baja && x.sede === e.sede && x.area === e.area && x.vac && x.vac[0] <= b && x.vac[1] >= a);
VIEWS.vacaciones = {
  html() {
    const sols = S.sols.filter(s => s.estado === 'Pendiente').map(s => [s, S.emps.find(e => e.id === s.emp)]).filter(([, e]) => !e.baja && (SEDE === 'Todas' || e.sede === SEDE));
    const cal = Array.from({ length: 30 }, (_, i) => ago(-i));
    const fuera = activos().filter(e => e.vac && e.vac[0] <= cal[29] && e.vac[1] >= cal[0]).sort((a, b) => a.vac[0].localeCompare(b.vac[0]));
    return head('Vacaciones', 'Solicitudes por aprobar y calendario de los próximos 30 días') +
      `<div class="card" style="margin-bottom:18px"><h2>Por aprobar (${sols.length})</h2>${table(['Persona', 'Fechas', 'Días', 'Saldo', 'Cobertura', ''], sols.map(([s, e]) => {
        const c = empalmes(e, s.a, s.b);
        return `<tr><td><div class="who">${avatar(e)}<div>${esc(e.nombre)}<small>${esc(e.puesto)} · ${e.sede}</small></div></div></td><td>${fecha(s.a)} – ${fecha(s.b)}</td><td>${largo(s)}</td><td>${Math.max(0, vacDerecho(e) - e.vacUsados)}</td><td>${c.length ? pill(`${c.length} del área fuera`, 'warn') : pill('Sin empalmes', 'ok')}</td><td class="row"><button class="sm pri" data-si="${s.id}">Aprobar</button><button class="sm" data-no="${s.id}">Rechazar</button></td></tr>`;
      }))}</div><div class="card scroll"><h2>Calendario</h2><div class="cal"><span></span>${cal.map(d => `<small>${+d.slice(8)}</small>`).join('')}${fuera.map(e => `<span>${esc(e.nombre.split(' ').slice(0, 2).join(' '))}</span>${cal.map(d => `<i class="${d >= e.vac[0] && d <= e.vac[1] ? 'on' : ''}" title="${esc(e.nombre)} · ${fecha(d)}"></i>`).join('')}`).join('')}</div></div>`;
  },
  bind() {
    const resolver = (id, ok) => {
      const s = S.sols.find(x => x.id === +id), e = S.emps.find(x => x.id === s.emp);
      if (ok) {
        if (largo(s) > vacDerecho(e) - e.vacUsados) return toast('Saldo insuficiente.');
        if (e.vac && e.vac[1] >= hoy()) return toast('Ya tiene vacaciones programadas.');
        e.vac = [s.a, s.b]; e.vacUsados += largo(s);
      }
      s.estado = ok ? 'Aprobada' : 'Rechazada'; anotar('Vacaciones', `Solicitud de ${e.id}: ${s.estado}`); save(); render(); toast(`Solicitud ${s.estado.toLowerCase()}.`);
    };
    document.querySelectorAll('[data-si]').forEach(b => b.onclick = () => resolver(b.dataset.si, true));
    document.querySelectorAll('[data-no]').forEach(b => b.onclick = () => resolver(b.dataset.no, false));
  }
};

/* ---------- Cuentas por pagar: facturas de ejemplo + órdenes recibidas ---------- */
function cuentas() {
  S.cxp ||= [[0, 18450, 38], [8, 6200, 33], [7, 12900, 12], [2, 84000, 41], [10, 9800, 3], [9, 4350, 27]].map(([p, m, d], i) => ({ id: 'F-' + (1001 + i), prov: S.provs[p].id, monto: m, f: ago(d), pagada: null }));
  S.reqs.filter(r => r.estado === 'Recibida' && !S.cxp.some(c => c.oc === r.id)).forEach(r => S.cxp.push({ id: 'F-' + (1001 + S.cxp.length), oc: r.id, prov: r.prov, monto: (r.ok ?? r.cant) * precioReq(r) * 1.16, f: hoy(), pagada: null }));
  return S.cxp.map(c => {
    const p = S.provs.find(x => x.id === c.prov), resta = p.dias - dias(c.f);
    return { ...c, p, resta, vence: iso(new Date(new Date(c.f + 'T12:00').getTime() + p.dias * DAY)) };
  });
}
VIEWS.pagos = {
  html() {
    const l = cuentas().sort((a, b) => !!a.pagada - !!b.pagada || a.resta - b.resta), ab = l.filter(c => !c.pagada);
    const suma = f => mxn(ab.filter(f).reduce((t, c) => t + c.monto, 0));
    return head('Cuentas por pagar', 'Cada orden de compra recibida genera su factura · todas las sedes') +
      `<div class="grid g4">${kpi('Vencido', suma(c => c.resta < 0))}${kpi('Vence en 7 días', suma(c => c.resta >= 0 && c.resta <= 7))}${kpi('Por vencer después', suma(c => c.resta > 7))}</div>
      <div class="card">${table(['Factura', 'Proveedor', 'Origen', 'Vence', 'Importe', 'Estado', ''], l.map(c => `<tr><td><b>${c.id}</b></td><td>${esc(c.p.razon)}</td><td>${c.oc || 'Gasto recurrente'}</td><td>${fecha(c.vence)}</td><td class="num">${mxn(c.monto)}</td><td>${c.pagada ? pill('Pagada', 'ok') : c.resta < 0 ? pill(`Vencida ${-c.resta} d`, 'bad') : pill(`En ${c.resta} d`, c.resta <= 7 ? 'warn' : '')}</td><td>${c.pagada ? '' : `<button class="sm" data-pagar="${c.id}">Marcar pagada</button>`}</td></tr>`))}</div>`;
  },
  bind() {
    document.querySelectorAll('[data-pagar]').forEach(b => b.onclick = () => {
      const c = S.cxp.find(x => x.id === b.dataset.pagar), p = S.provs.find(x => x.id === c.prov);
      if (p.estado !== 'Activo') return toast('El proveedor está en revisión: completa su expediente antes de pagar.');
      c.pagada = hoy(); anotar('Pagos', `${c.id} pagada`); save(); render();
    });
  }
};
