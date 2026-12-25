const tipo = id => CATALOGO.find(c => c.id === id);
const activos = () => enSede(S.emps.filter(e => !e.baja));
const tecnicos = sede => S.emps.filter(e => !e.baja && e.area === 'Seguridad' && e.sede === sede);
function responsable(sede, key) {
  const t = tecnicos(sede).length ? tecnicos(sede) : S.emps.filter(e => !e.baja && e.area === 'Seguridad');
  return t.length ? t[hash(key) % t.length] : { nombre: 'Sin asignar', id: '-' };
}
function estadoEq(e) {
  const c = tipo(e.tipo);
  if (e.estado === 'Retirado') return ['Retirado', ''];
  if (dias(e.compra) >= c.vida) return ['Vida útil vencida', 'bad'];
  if (dias(e.ultima) > c.rota) return ['Rotación vencida', 'bad'];
  if (dias(e.ultima) > c.rota * .8) return ['Rotar pronto', 'warn'];
  return ['En servicio', 'ok'];
}
const stock = (sede, id) => S.eq.filter(e => e.sede === sede && e.tipo === id && e.estado !== 'Retirado' && dias(e.compra) < tipo(id).vida).length;

/* Si el stock útil baja del mínimo y no hay requisición abierta, se crea una sola */
function autoReq() {
  let nuevas = 0;
  SEDES.forEach(sede => CATALOGO.forEach(c => {
    const hay = stock(sede, c.id), abierta = S.reqs.find(r => r.sede === sede && r.tipo === c.id && r.estado !== 'Recibida');
    if (hay >= c.min) return;
    const cant = c.min - hay + Math.ceil(c.min * .25);
    if (abierta) { if (abierta.estado === 'Pendiente') abierta.cant = cant; return; }
    S.reqs.unshift({ id: 'RQ-' + String(S.reqs.length + 1).padStart(4, '0'), f: hoy(), sede, tipo: c.id, cant, prov: S.provs[c.prov].id, estado: 'Pendiente' });
    nuevas++;
  }));
  return nuevas;
}

const ICON = {
  cuerda: '<circle cx="60" cy="40" r="26"/><circle cx="60" cy="40" r="19"/><circle cx="60" cy="40" r="12"/><path d="M82 54l20 16"/>',
  arnes: '<path d="M30 20h60v12H30zM45 32l-8 34M75 32l8 34"/><ellipse cx="40" cy="55" rx="16" ry="9"/><ellipse cx="80" cy="55" rx="16" ry="9"/>',
  mosqueton: '<path d="M45 15h20q20 0 20 22v14q0 18-20 18H50q-14 0-14-16V30"/><path d="M36 30l9-15"/>',
  asegurador: '<rect x="38" y="18" width="44" height="46" rx="18"/><circle cx="60" cy="38" r="9"/><path d="M75 25l16-12"/>',
  autobelay: '<rect x="35" y="10" width="50" height="40" rx="14"/><circle cx="60" cy="30" r="9"/><path d="M60 50v18m-7 0h14v8H53z"/>',
  cinta: '<circle cx="60" cy="18" r="10"/><path d="M55 28v24M65 28v24"/><circle cx="60" cy="62" r="10"/>',
  casco: '<path d="M30 52q0-36 30-36t30 36z"/><path d="M24 52h72M36 55l12 18h24l12-18"/>',
  zapato: '<path d="M28 30h24l14 18 28 8q8 14-8 14H34q-12-4-6-40z"/>',
  colchon: '<rect x="20" y="36" width="80" height="28" rx="8"/><path d="M47 36v28M73 36v28"/>'
};
const ilustra = id => `<svg class="thumb" viewBox="0 0 120 80" fill="none" stroke="#E78424" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${ICON[id]}</svg>`;
const wallArt = m => {
  let h = hash(m.id);
  const r = n => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return (h >>> 8) % n; };
  const col = ['#E78424', '#5E8C4A', '#B9432F', '#3E78B2', '#D94F8C'], x = 20 + r(80), y = 130 + r(60);
  return `<svg class="thumb" viewBox="0 0 240 120" preserveAspectRatio="xMidYMid slice"><rect width="240" height="120" fill="#F1EDE0"/><path d="M0 120 ${x} 0h${30 + r(50)}L${x + r(70)} 120Z" fill="#8D846F"/><path d="M${y} 0l${r(60) - 30} 120h${20 + r(30)}L${y + 30 + r(20)} 0Z" fill="#F9C873"/><path d="M${x} 0 ${y} ${30 + r(70)} 240 ${r(60)}V0Z" fill="#E7842455"/>${Array.from({ length: 34 }, () => `<ellipse cx="${r(240)}" cy="${r(120)}" rx="${3 + r(5)}" ry="${2 + r(3)}" fill="${col[r(5)]}"/>`).join('')}</svg>`;
};

VIEWS.muros = {
  html() {
    const ms = enSede(S.muros);
    return head('Seguridad de muros', 'Inspección semanal por zona, con foto y responsable', '<button class="pri" id="inc">Reportar incidente</button>') +
      `<div class="grid g3">${ms.map(m => {
        const atras = dias(m.ultima) > m.cada, r = responsable(m.sede, m.id);
        return `<div class="card">${m.foto ? `<img class="thumb" src="${m.foto}" alt="">` : wallArt(m)}<h3>${m.zona} · ${m.sede}</h3><p>${m.alto} m · ${pill(atras ? 'Inspección atrasada' : 'Al día', atras ? 'bad' : 'ok')}</p><p>Última: ${fecha(m.ultima)}</p><div class="who">${avatar(r)}<div>${esc(r.nombre)}<small>Responsable</small></div></div><div class="row" style="margin-top:10px"><button class="sm pri" data-insp="${m.id}">Registrar inspección</button><label class="btn sm">Subir foto<input type="file" accept="image/*" data-foto="${m.id}" hidden></label></div></div>`;
      }).join('')}</div><div class="card"><h2>Bitácora de incidentes</h2>${table(['Fecha', 'Sede', 'Incidente', 'Severidad', 'Estado', ''], enSede(S.incidentes).map(i => `<tr><td>${fecha(i.f)}</td><td>${esc(i.sede)}</td><td>${esc(i.t)}</td><td>${pill(i.sev, i.sev === 'Alta' ? 'bad' : 'warn')}</td><td>${pill(i.estado, i.estado === 'Abierto' ? 'warn' : 'ok')}</td><td>${i.estado === 'Abierto' ? `<button class="sm" data-cerrar="${S.incidentes.indexOf(i)}">Cerrar</button>` : ''}</td></tr>`))}</div>`;
  },
  bind() {
    document.querySelectorAll('[data-insp]').forEach(b => b.onclick = () => {
      const m = S.muros.find(x => x.id === b.dataset.insp);
      modal(`<h2>Inspección · ${m.zona}, ${m.sede}</h2>${['Anclajes y placas sin juego ni corrosión', 'Presas y volúmenes apretados', 'Paneles sin fisuras', 'Colchonetas sin huecos ni costuras abiertas', 'Señalización visible'].map(t => `<label class="check"><input type="checkbox">${t}</label>`).join('')}<br><button class="pri" id="ok">Firmar inspección</button>`);
      $('#ok').onclick = () => {
        if ([...document.querySelectorAll('#modal input')].some(i => !i.checked)) return toast('Faltan puntos. Si algo falla, reporta un incidente.');
        m.ultima = hoy(); anotar('Muros', `Inspección ${m.zona}, ${m.sede}`); save(); modal(); render(); toast('Inspección registrada.');
      };
    });
    document.querySelectorAll('[data-foto]').forEach(i => i.onchange = () => foto(i, d => S.muros.find(m => m.id === i.dataset.foto).foto = d));
    document.querySelectorAll('[data-cerrar]').forEach(b => b.onclick = () => { S.incidentes[b.dataset.cerrar].estado = 'Cerrado'; save(); render(); });
    $('#inc').onclick = () => {
      modal(`<h2>Reportar incidente</h2><form id="f" class="form"><label>Sede<select name="sede">${SEDES.map(s => `<option ${s === SEDE ? 'selected' : ''}>${s}</option>`).join('')}</select></label><label>Severidad<select name="sev"><option>Baja</option><option>Media</option><option>Alta</option></select></label><label>Descripción<input name="t" required></label><button class="pri">Guardar</button></form>`);
      $('#f').onsubmit = e => { e.preventDefault(); S.incidentes.unshift({ ...Object.fromEntries(new FormData(e.target)), f: hoy(), estado: 'Abierto' }); save(); modal(); render(); };
    };
  }
};

let TIPO = 'cuerda';
VIEWS.equipo = {
  html() {
    const c = tipo(TIPO), items = enSede(S.eq).filter(e => e.tipo === TIPO && e.estado !== 'Retirado').sort((a, b) => dias(b.ultima) - dias(a.ultima));
    const sedes = SEDE === 'Todas' ? SEDES : [SEDE];
    return head('Equipo y rotación', `Rotación cada ${c.rota} días · vida útil ${Math.round(c.vida / 30.4)} meses · mínimo ${c.min} por sede (parámetros de demostración)`) +
      `<div class="tabs">${CATALOGO.map(x => `<button data-tipo="${x.id}" class="${x.id === TIPO ? 'on' : ''}">${x.n}</button>`).join('')}</div>
      <div class="grid g3">${sedes.map(s => { const h = stock(s, TIPO); return `<div class="card">${ilustra(TIPO)}<h3>${s}</h3><p><b>${h}</b> útiles / mínimo ${c.min} ${pill(h < c.min ? 'Bajo mínimo' : 'Suficiente', h < c.min ? 'bad' : 'ok')}</p>${bar(100 * h / (c.min + 6), h < c.min ? 'bad' : 'ok')}</div>`; }).join('')}</div>
      <div class="card">${table(['Serie', 'Sede', 'Compra', 'Última rotación', 'Estado', 'Encargado', ''], items.map(e => {
        const [t, k] = estadoEq(e);
        return `<tr><td><button class="link" data-eq="${e.id}">${e.id}</button></td><td>${e.sede}</td><td>${fecha(e.compra)}</td><td>${fecha(e.ultima)}<small>hace ${dias(e.ultima)} días</small></td><td>${pill(t, k)}</td><td>${esc(responsable(e.sede, e.id).nombre)}</td><td class="row"><button class="sm" data-rotar="${e.id}">Rotar</button><button class="sm" data-retirar="${e.id}">Retirar</button></td></tr>`;
      }))}</div>`;
  },
  bind() {
    const get = id => S.eq.find(e => e.id === id);
    document.querySelectorAll('[data-tipo]').forEach(b => b.onclick = () => { TIPO = b.dataset.tipo; render(); });
    document.querySelectorAll('[data-rotar]').forEach(b => b.onclick = () => { get(b.dataset.rotar).ultima = hoy(); anotar('Equipo', `${b.dataset.rotar} rotado`); save(); render(); toast(`${b.dataset.rotar} rotado y revisado.`); });
    document.querySelectorAll('[data-retirar]').forEach(b => b.onclick = () => {
      if (!confirm(tr(`¿Retirar ${b.dataset.retirar} de servicio?`))) return;
      get(b.dataset.retirar).estado = 'Retirado'; anotar('Equipo', `${b.dataset.retirar} retirado`);
      const n = autoReq(); save(); render(); toast(n ? 'Stock bajo mínimo: requisición creada automáticamente.' : 'Equipo retirado.');
    });
  }
};

const FLUJO = { Pendiente: 'Aprobada', Aprobada: 'OC enviada', 'OC enviada': 'Recibida' };
VIEWS.compras = {
  html() {
    const rs = enSede(S.reqs);
    const total = rs.filter(r => r.estado !== 'Recibida').reduce((t, r) => t + r.cant * tipo(r.tipo).costo, 0);
    return head('Requisiciones de equipo', 'Se generan solas cuando el inventario útil baja del mínimo') +
      `<div class="grid g4">${['Pendiente', 'Aprobada', 'OC enviada'].map(e => kpi(e, rs.filter(r => r.estado === e).length)).join('')}${kpi('Monto abierto', mxn(total))}</div>
      <div class="card">${table(['Folio', 'Fecha', 'Sede', 'Artículo', 'Cant.', 'Importe', 'Proveedor', 'Estado', ''], rs.map(r => `<tr><td><b>${r.id}</b></td><td>${fecha(r.f)}</td><td>${r.sede}</td><td>${tipo(r.tipo).n}</td><td class="num">${r.cant}</td><td class="num">${mxn(r.cant * tipo(r.tipo).costo)}</td><td>${esc(S.provs.find(p => p.id === r.prov).razon)}</td><td>${pill(r.estado, r.estado === 'Recibida' ? 'ok' : 'warn')}</td><td class="row">${r.estado !== 'Pendiente' ? `<button class="sm" data-oc="${r.id}">Ver OC</button>` : ''}${FLUJO[r.estado] ? `<button class="sm pri" data-av="${r.id}">${{ Pendiente: 'Aprobar', Aprobada: 'Enviar OC', 'OC enviada': 'Recibir' }[r.estado]}</button>` : ''}</td></tr>`))}</div>`;
  },
  bind() {
    document.querySelectorAll('[data-oc]').forEach(b => b.onclick = () => ordenCompra(b.dataset.oc));
    document.querySelectorAll('[data-av]').forEach(b => b.onclick = () => {
      const r = S.reqs.find(x => x.id === b.dataset.av); r.estado = FLUJO[r.estado]; anotar('Compras', `${r.id}: ${r.estado}`);
      if (r.estado === 'Recibida') for (let i = 0; i < r.cant; i++) S.eq.push({ id: `${r.tipo.slice(0, 3).toUpperCase()}-${r.id.slice(3)}-${i + 1}`, tipo: r.tipo, sede: r.sede, compra: hoy(), ultima: hoy(), estado: 'En servicio' });
      autoReq(); save(); render(); toast(`${r.id}: ${r.estado}${r.estado === 'Recibida' ? ', inventario actualizado' : ''}.`);
    });
  }
};
