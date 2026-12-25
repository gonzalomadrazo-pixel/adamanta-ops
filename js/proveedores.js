const docsOk = p => Object.values(p.docs).filter(Boolean).length;

function fichaProv(id) {
  const p = S.provs.find(x => x.id === id);
  modal(`<h2>${esc(p.razon)}</h2><p>${pill(p.estado, p.estado === 'Activo' ? 'ok' : 'warn')} <span class="pill">${p.id}</span></p>
  <div class="facts">${[['RFC (ficticio)', p.rfc], ['Contacto', p.contacto], ['Correo', p.mail], ['Días de crédito', p.dias], ['Categoría', p.categoria], ['Entregas a tiempo', calif(p).t + '%'], ['Calidad de piezas', calif(p).q + '%'], ['Entregas evaluadas', calif(p).n]].map(([l, v]) => `<div><small>${l}</small><b>${esc(v)}</b></div>`).join('')}</div>
  <h3>Expediente</h3>${Object.entries(p.docs).map(([d, ok]) => `<label class="check"><input type="checkbox" data-doc="${esc(d)}" ${ok ? 'checked' : ''}>${esc(d)}</label>`).join('')}
  <br><h3>Carátula bancaria</h3><div class="cover"><h2>${esc(p.banco)}</h2><p>Carátula de estado de cuenta · ${fecha(hoy())}</p><br><p>Titular: <b>${esc(p.razon)}</b><br>RFC: ${esc(p.rfc)}<br>Cuenta: ${esc(p.cuenta)}<br>CLABE: <b>${esc(p.clabe)}</b><br>Moneda: MXN</p></div>
  <br><button class="pri" id="act">Aprobar proveedor</button>`);
  document.querySelectorAll('[data-doc]').forEach(i => i.onchange = () => { p.docs[i.dataset.doc] = i.checked; if (!i.checked) p.estado = 'En revisión'; save(); render(); fichaProv(id); });
  $('#act').onclick = () => {
    if (docsOk(p) < 4) return toast('Falta documentación para aprobar.');
    p.estado = 'Activo'; anotar('Proveedores', `${p.id} aprobado`); save(); render(); fichaProv(id); toast('Proveedor aprobado.');
  };
}

VIEWS.proveedores = {
  html: () => head('Proveedores', 'Alta, expediente fiscal y datos bancarios (todo ficticio)', '<button class="pri" id="np">Alta de proveedor</button>') +
    `<div class="card">${table(['Razón social', 'RFC', 'Categoría', 'Banco', 'Expediente', 'Calificación', 'Estado'], S.provs.map(p => `<tr class="click" data-prov="${p.id}"><td><b>${esc(p.razon)}</b><small>${esc(p.contacto)}</small></td><td>${esc(p.rfc)}</td><td>${esc(p.categoria)}</td><td>${esc(p.banco)}<small>CLABE ···${esc(p.clabe.slice(-4))}</small></td><td>${docsOk(p)}/4 ${bar(docsOk(p) * 25, 'ok')}</td><td>${calif(p).s}%</td><td>${pill(p.estado, p.estado === 'Activo' ? 'ok' : 'warn')}</td></tr>`))}</div>`,
  bind() {
    document.querySelectorAll('[data-prov]').forEach(r => r.onclick = () => fichaProv(r.dataset.prov));
    $('#np').onclick = () => {
      const campo = (l, n, extra = '') => `<label>${l}<input name="${n}" required ${extra}></label>`;
      modal(`<h2>Alta de proveedor</h2><p>Usa solo datos inventados: esta es una demo.</p><form id="f" class="form">${campo('Razón social', 'razon')}${campo('RFC', 'rfc', 'pattern="[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}" title="Formato de RFC en mayúsculas" placeholder="DEM200101XX0"')}${campo('Contacto', 'contacto')}${campo('Correo', 'mail', 'type="email" placeholder="ventas@ejemplo.example"')}${campo('Banco', 'banco')}${campo('Cuenta', 'cuenta', 'inputmode="numeric"')}${campo('CLABE (18 dígitos)', 'clabe', 'pattern="[0-9]{18}" placeholder="000000000000000000"')}${campo('Días de crédito', 'dias', 'type="number" min="0" value="30"')}<label>Categoría<select name="categoria"><option>Equipo técnico</option><option>Servicios e insumos</option></select></label><button class="pri">Registrar</button></form>`);
      $('#f').onsubmit = e => {
        e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
        if (S.provs.some(p => p.rfc === d.rfc)) return toast('Ya existe un proveedor con ese RFC.');
        const id = 'P-' + String(S.provs.length + 1).padStart(3, '0');
        S.provs.push({ id, ...d, estado: 'En revisión', docs: { 'Constancia de situación fiscal': false, 'Carátula bancaria': false, 'Opinión de cumplimiento': false, 'Contrato firmado': false } });
        save(); render(); fichaProv(id);
      };
    };
  }
};
