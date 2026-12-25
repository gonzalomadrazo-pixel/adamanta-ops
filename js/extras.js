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
/* Contorno simplificado de México [longitud, latitud] para el localizador; las sedes van a nivel de colonia */
const MEXICO = [-117.1,32.5,-114.7,32.7,-111.1,31.3,-108.2,31.3,-108.2,31.8,-106.5,31.8,-104.9,30.6,-104.4,29.6,-103.2,29,-102.4,29.8,-101.4,29.8,-100.3,28.3,-99.5,27.5,-99.1,26.4,-97.2,25.9,-97.7,24.5,-97.8,22.3,-97.2,20.7,-96.1,19.2,-95,18.6,-94.4,18.2,-92.5,18.6,-91.4,18.6,-90.7,19.3,-90.4,20.9,-88.2,21.6,-87,21.5,-87.4,20.2,-87.6,19,-88.2,18.4,-89.2,17.8,-91,17.8,-91,17.2,-91.4,17.2,-90.5,16.1,-91.7,16,-92.2,14.6,-94,16.1,-95.2,16.2,-96.6,15.7,-98.6,16.3,-99.9,16.8,-101.7,17.7,-103.5,18.3,-105.6,20.3,-105.3,21.5,-106.4,23.2,-108,25,-109.4,26.2,-111,28,-112.2,29,-113.1,31.2,-114.8,31.8,-114.6,30,-112.8,28.4,-112.3,27.2,-111.3,26,-110.7,24.5,-109.5,23.4,-110,22.9,-110.3,23.5,-112.1,24.7,-112.2,26,-113.6,26.7,-115,27.8,-114.1,28.1,-115.7,29.7,-116.1,30.9];
const UBICA = { 'Escandón': [-99.18, 19.40, 'Ciudad de México'], 'Del Valle': [-99.17, 19.375, 'Ciudad de México'], 'Santa Fe': [-99.26, 19.36, 'Ciudad de México'], 'Satélite': [-99.235, 19.51, 'Estado de México'], 'Puebla': [-98.2, 19.04, 'Puebla'], 'Monterrey': [-100.31, 25.67, 'Nuevo León'] };
const geo = (lon, lat) => [(24 + (lon + 117.1) * 4.6).toFixed(1), (258 + (32.8 - lat) * 5).toFixed(1)];
function localizador(sede) {
  const aqui = UBICA[sede], punto = ([x, y], on, r) => `<circle cx="${x}" cy="${y}" r="${on ? r + 1.5 : r}" class="${on ? 'aqui' : 'otra'}"/>`, orden = SEDES.filter(s => UBICA[s]).sort((a, b) => (a === sede) - (b === sede));
  const contorno = MEXICO.reduce((p, v, i) => i % 2 ? p : [...p, geo(v, MEXICO[i + 1]).join(' ')], []).join('L'), [vx, vy] = geo(-99.2, 19.42), valle = aqui[0] > -99.3 && aqui[0] < -99.1;
  const lupa = valle ? `<path d="M${vx} ${vy}L212 278M${vx} ${vy}L212 338" class="guia"/><circle cx="222" cy="308" r="33" class="lupa"/>${orden.filter(s => UBICA[s][0] > -99.3 && UBICA[s][0] < -99.1).map(s => punto([222 + (UBICA[s][0] + 99.215) * 420, 308 - (UBICA[s][1] - 19.435) * 300], s === sede, 3)).join('')}` : '';
  return `<g class="loc" role="img" aria-label="Localizador"><path d="M${contorno}Z" class="pais"/>${orden.map(s => punto(geo(...UBICA[s]), s === sede, 2)).join('')}${lupa}<text x="272" y="300" class="lugar">${sede}</text><text x="272" y="315" class="sub izq">${aqui[2]}</text><text x="272" y="338" class="sub izq">Ilustrativo, sin escala</text></g>`;
}
const rosa = `<g class="rosa" transform="translate(462 306)" role="img" aria-label="Rosa de los vientos"><circle r="27"/>${[45, 135, 225, 315].map(a => `<path d="M0-22 4-4 0 0-4-4Z" transform="rotate(${a})" class="menor"/>`).join('')}${[0, 90, 180, 270].map(a => `<g transform="rotate(${a})"><path d="M0-31 6-6 0 0Z" class="osc"/><path d="M0-31-6-6 0 0Z" class="cla"/></g>`).join('')}<text y="-35" class="norte">N</text><text x="39" y="4">E</text><text y="44">S</text><text x="-39" y="4">O</text></g>`;
const mapa = sede => `<div class="card"><h3>Plano · ${sede}</h3><svg viewBox="0 0 520 356" class="plano">${S.muros.filter(m => m.sede === sede).map((m, i) => {
  const atras = dias(m.ultima) > m.cada, pronto = !atras && dias(m.ultima) >= m.cada - 2;
  const [, , pts] = ZONAS[i % 4], xy = pts.split(' ').map(p => p.split(',').map(Number));
  const cx = xy.reduce((t, p) => t + p[0], 0) / 4, cy = xy.reduce((t, p) => t + p[1], 0) / 4;
  return `<g data-zona="${m.id}" tabindex="0" class="${m.cerrada || atras ? 'bad' : pronto ? 'warn' : 'ok'}"><title>${m.zona}: última inspección ${fecha(m.ultima)}</title><polygon points="${pts}"/><text x="${cx}" y="${cy - 4}">${m.zona}</text><text x="${cx}" y="${cy + 14}" class="sub">${m.cerrada ? '✕ Cerrada' : atras ? '! Atrasada' : pronto ? '• Toca pronto' : '✓ Al día'}</text></g>`;
}).join('')}<path d="M20 245H500" class="corte"/>${localizador(sede)}${rosa}</svg></div>`;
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
        return `<tr><td><div class="who">${avatar(e)}<div>${esc(e.nombre)}<small>${esc(e.puesto)} · ${e.sede}</small></div></div></td><td>${fecha(s.a)} – ${fecha(s.b)}</td><td>${largo(s)}</td><td>${Math.max(0, vacDerecho(e) - e.vacUsados)}</td><td>${areaVacia(e, s.a, s.b) ? pill('Área sin nadie', 'bad') : c.length ? pill(`${c.length} del área fuera`, 'warn') : pill('Sin empalmes', 'ok')}</td><td class="row"><button class="sm pri" data-si="${s.id}">Aprobar</button><button class="sm" data-no="${s.id}">Rechazar</button></td></tr>`;
      }))}</div><div class="card scroll"><h2>Calendario</h2><div class="cal"><span></span>${cal.map(d => `<small>${+d.slice(8)}</small>`).join('')}${fuera.map(e => `<span>${esc(e.nombre.split(' ').slice(0, 2).join(' '))}</span>${cal.map(d => `<i class="${d >= e.vac[0] && d <= e.vac[1] ? 'on' : ''}" title="${esc(e.nombre)} · ${fecha(d)}"></i>`).join('')}`).join('')}</div></div>`;
  },
  bind() {
    const resolver = (id, ok) => {
      const s = S.sols.find(x => x.id === +id), e = S.emps.find(x => x.id === s.emp);
      if (ok) {
        if (largo(s) > vacDerecho(e) - e.vacUsados) return toast('Saldo insuficiente.');
        if (areaVacia(e, s.a, s.b) && ROL !== 'Dirección') return toast('Nadie del área quedaría en la sede: lo debe aprobar Dirección.');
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
