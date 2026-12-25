const KEY = 'adamanta-ops-demo-v1';
let S, SEDE = 'Todas';
const VIEWS = {}, $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mxn = n => n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
const fecha = d => new Date(d + 'T12:00').toLocaleDateString(LOC(), { day: '2-digit', month: 'short', year: 'numeric' });
const hoy = () => iso(new Date());
const dias = d => Math.round((new Date(hoy()) - new Date(d)) / DAY);
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const enSede = a => SEDE === 'Todas' ? a : a.filter(x => x.sede === SEDE);
const pill = (t, k = '') => `<span class="pill ${k}">${esc(t)}</span>`;
const bar = (p, k = '') => `<div class="bar"><i class="${k}" style="width:${Math.min(100, p)}%"></i></div>`;
const kpi = (l, v, sub = '') => `<div class="card kpi"><span>${l}</span><b>${v}</b><i>${sub}</i></div>`;
const head = (t, sub, actions = '') => `<div class="head"><div><h1>${t}</h1><p>${sub}</p></div><div class="row">${actions}</div></div>`;
const table = (cols, rows) => `<div class="scroll"><table><thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.join('') || `<tr><td colspan="${cols.length}">Sin registros.</td></tr>`}</tbody></table></div>`;

function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('No se pudo guardar en este navegador (almacenamiento lleno o bloqueado).'); } }
function toast(t) { const d = document.createElement('div'); d.textContent = t; $('#toast').append(d); setTimeout(() => d.remove(), 4200); }
function modal(html) { const m = $('#modal'); m.innerHTML = `<button class="x" onclick="modal()">Cerrar</button>${html || ''}`; if (!html) m.close(); else if (!m.open) m.showModal(); }

/* Reduce la foto antes de guardarla para no llenar localStorage */
function foto(input, done) {
  const file = input.files[0]; if (!file) return;
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const k = Math.min(1, 480 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url); done(c.toDataURL('image/jpeg', .8)); save(); render();
  };
  img.onerror = () => toast('Ese archivo no es una imagen.');
  img.src = url;
}

function avatar(e, cls = '') {
  if (e.foto) return `<img class="av ${cls}" src="${e.foto}" alt="">`;
  const h = hash(e.id + e.nombre), bg = ['#FBE1B1', '#F2F5D5', '#F6EBE4', '#DCE8E2', '#F9C873'][h % 5];
  const piel = ['#F1C9A5', '#D9A07A', '#B97A56', '#8D5A3C'][(h >>> 3) % 4], pelo = ['#2B2118', '#5A3A22', '#8A5A2B', '#1B1B1B', '#C47B39'][(h >>> 6) % 5];
  const corte = ['M17 27Q17 9 32 10t15 17q-8-9-30 0Z', 'M15 40Q10 8 32 9t17 31l-5-4V23Q32 25 22 18l-2 18Z', 'M18 24q-4-13 9-12 5-8 13 0 12 0 7 13-6-10-29-1Z'][(h >>> 9) % 3];
  return `<svg class="av ${cls}" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="${bg}"/><path d="M10 64q2-18 22-18t22 18" fill="#574D37"/><rect x="27" y="38" width="10" height="11" fill="${piel}"/><ellipse cx="32" cy="28" rx="14" ry="16" fill="${piel}"/><path d="${corte}" fill="${pelo}"/><circle cx="27" cy="29" r="1.6"/><circle cx="37" cy="29" r="1.6"/><path d="M27 36q5 4 10 0" fill="none" stroke="#3a2a1c" stroke-width="1.5"/></svg>`;
}

const logo = `<svg width="38" height="38" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="none" stroke="#E78424" stroke-width="2.5"/><path d="M11 29 20 10l9 19h-5l-4-9-4 9Z" fill="#E78424"/></svg>`;
const MENU = [['General'], ['tablero', 'Tablero'], ['Seguridad'], ['muros', 'Muros'], ['equipo', 'Equipo y rotación'], ['compras', 'Requisiciones'], ['Personas'], ['empleados', 'Empleados'], ['asistencia', 'Asistencia'], ['nomina', 'Nómina'], ['okrs', 'OKRs y KPIs'], ['Operación'], ['proveedores', 'Proveedores'], ['checklists', 'Checklists']];

function render() {
  let id = location.hash.slice(1) || 'tablero';
  if (!VIEWS[id] || !permitido(id)) id = MENU.find(m => m[1] && permitido(m[0]))[0];
  const v = VIEWS[id];
  const n = { compras: S.reqs.filter(r => r.estado === 'Pendiente').length };
  $('#nav').innerHTML = `<div class="brand">${logo}<div>Adamanta<small>Operación interna</small></div></div>` + MENU.filter(([a, t], i) => t ? permitido(a) : MENU.slice(i + 1, MENU.findIndex((m, j) => j > i && !m[1]) + 1 || undefined).some(m => m[1] && permitido(m[0]))).map(([a, t]) => t ? `<a href="#${a}" class="${a === id ? 'on' : ''}">${t}${n[a] ? `<span class="badge">${n[a]}</span>` : ''}</a>` : `<h4>${a}</h4>`).join('');
  $('#top').innerHTML = `<div class="row"><label for="sede"><b>Sede</b></label><select id="sede">${['Todas', ...SEDES].map(s => `<option ${s === SEDE ? 'selected' : ''}>${s}</option>`).join('')}</select></div><div class="row"><div class="lang" role="group" aria-label="Idioma / Language">${['es', 'en'].map(l => `<button class="sm ${l === LANG ? 'on' : ''}" data-lang="${l}" aria-pressed="${l === LANG}">${l.toUpperCase()}</button>`).join('')}</div><button class="sm" id="gs">Buscar ⌘K</button><label for="rol"><b>Ver como</b></label><select id="rol">${Object.keys(ROLES).map(r => `<option ${r === ROL ? 'selected' : ''}>${r}</option>`).join('')}</select><span class="fecha">${new Date().toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long' })}</span><button class="sm" id="reset">Restablecer demo</button></div>`;
  $('#sede').onchange = e => { SEDE = e.target.value; render(); };
  $('#rol').onchange = e => { ROL = e.target.value; render(); };
  $('#gs').onclick = buscar;
  al('[data-lang]', x => { idioma(x.dataset.lang); render(); });
  $('#reset').onclick = () => { if (confirm(tr('¿Borrar tus cambios y regenerar los datos de demostración?'))) { S = seed(); autoReq(); completar(); save(); render(); } };
  $('#view').innerHTML = v.html();
  v.bind?.();
}

VIEWS.tablero = {
  html() {
    const emps = activos(), eq = enSede(S.eq), muros = enSede(S.muros);
    const vencidos = eq.filter(e => estadoEq(e)[1] === 'bad').length, atras = muros.filter(m => dias(m.ultima) > m.cada).length;
    const presentes = emps.filter(e => ['A tiempo', 'Retardo'].includes(asistencia(e).estado)).length;
    const nom = emps.reduce((t, e) => t + calc(e).bruto, 0);
    const sedes = SEDE === 'Todas' ? SEDES : [SEDE];
    return head('Tablero de operación', 'Lo que necesita atención hoy') +
      `<div class="grid g4">${kpi('Personal activo', emps.length, `${presentes} presentes ahora`)}${kpi('Equipo por atender', vencidos, 'vencido o fuera de rotación')}${kpi('Requisiciones pendientes', enSede(S.reqs).filter(r => r.estado === 'Pendiente').length, 'generadas por stock mínimo')}${kpi('Nómina quincenal bruta', mxn(nom).replace(/\.\d+$/, ''), 'estimada con bonos')}</div>
      <div class="grid g2"><div class="card"><h2>Salud por sede</h2>${table(['Sede', 'Checklists hoy', 'Equipo vigente', 'Muros al día'], sedes.map(s => {
        const e = S.eq.filter(x => x.sede === s), m = S.muros.filter(x => x.sede === s);
        const c = avanceSede(s, hoy()), ok = Math.round(100 * e.filter(x => estadoEq(x)[1] !== 'bad').length / e.length), mu = Math.round(100 * m.filter(x => dias(x.ultima) <= x.cada).length / m.length);
        return `<tr><td><b>${s}</b></td><td>${c}% ${bar(c)}</td><td>${ok}% ${bar(ok, 'ok')}</td><td>${mu}% ${bar(mu, 'ok')}</td></tr>`;
      }))}</div>
      <div class="card"><h2>Alertas</h2>${[
        ...enSede(S.reqs).filter(r => r.estado === 'Pendiente').map(r => `<p>${pill('Stock', 'bad')} ${esc(r.sede)}: faltan ${r.cant} · ${tipo(r.tipo).n} <a href="#compras">revisar</a></p>`),
        atras ? `<p>${pill('Muros', 'warn')} ${atras} zonas con inspección atrasada <a href="#muros">ver</a></p>` : '',
        ...enSede(S.incidentes).filter(i => i.estado === 'Abierto').map(i => `<p>${pill('Incidente', 'warn')} ${esc(i.sede)}: ${esc(i.t)}</p>`)
      ].filter(Boolean).join('<br>') || 'Todo en orden.'}</div></div>`;
  }
};

function start() {
  idioma(LANG);
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch { S = null; }
  if (!S || S.v !== 1) S = seed();
  autoReq(); completar(); save();
  addEventListener('hashchange', () => { modal(); render(); });
  render();
}
