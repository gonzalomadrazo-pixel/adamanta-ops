/* Documentos imprimibles: vista previa en el modal; al imprimir solo sale #doc */
function documento(html) {
  $('#doc').innerHTML = `<div class="cover">${html}</div>`;
  modal(`<div class="row" style="margin-bottom:14px"><button class="pri" id="print">Imprimir o guardar PDF</button></div>${$('#doc').innerHTML}`);
  $('#print').onclick = () => window.print();
}
const encabezado = (titulo, folio) => `<div class="dochead"><div class="who">${logo}<div><h2>Adamanta</h2><small>Documento de demostración</small></div></div><div class="num"><h2>${titulo}</h2><b>${folio}</b><br>${fecha(hoy())}</div></div>`;
const datos = l => `<div class="facts">${l.map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join('')}</div>`;
const firmas = (a, b) => `<div class="firmas"><span>${a}</span><span>${b}</span></div>`;
const renglon = (c, v, cls = '') => `<tr class="${cls}"><td>${c}</td><td class="num">${v}</td></tr>`;

function recibo(id) {
  const e = S.emps.find(x => x.id === id), c = calc(e), d = new Date(), q = d.getDate() <= 15;
  const ini = new Date(d.getFullYear(), d.getMonth(), q ? 1 : 16), fin = new Date(d.getFullYear(), d.getMonth() + (q ? 0 : 1), q ? 15 : 0);
  documento(`${encabezado('Recibo de nómina', `${e.id}-${iso(fin)}`)}
  ${datos([['Nombre', e.nombre], ['Puesto', e.puesto], ['Sede', e.sede], ['Periodo', `${fecha(iso(ini))} al ${fecha(iso(fin))}`], ['Fecha de ingreso', fecha(e.alta)], ['Sueldo bruto mensual', mxn(c.mensual)]])}
  ${table(['Percepciones', 'Importe'], [renglon('Sueldo quincenal', mxn(c.base)), renglon('Bono por desempeño', mxn(c.bono)), ...(c.extra > 0 ? [renglon('Horas extra y bonos', mxn(c.extra))] : []), renglon('Total percepciones', mxn(c.base + c.bono + Math.max(0, c.extra)), 'total')])}
  ${table(['Deducciones', 'Importe'], [renglon('Descuento por retardos', mxn(c.desc)), renglon('ISR', mxn(c.isr)), renglon('IMSS', mxn(c.imss)), ...(c.extra < 0 ? [renglon('Faltas sin goce', mxn(-c.extra))] : []), ...(c.prestamo ? [renglon('Préstamo', mxn(c.prestamo))] : []), renglon('Total deducciones', mxn(c.desc + c.isr + c.imss + c.prestamo + Math.max(0, -c.extra)), 'total')])}
  <p class="neto">Neto a pagar <b>${mxn(c.neto)}</b></p><p><small>Cálculo ilustrativo. No es un CFDI ni tiene validez fiscal.</small></p>
  ${firmas('Recursos humanos', 'Firma de la persona empleada')}`);
}

function ordenCompra(id) {
  const r = S.reqs.find(x => x.id === id), p = S.provs.find(x => x.id === r.prov), c = tipo(r.tipo), sub = r.cant * precioReq(r);
  documento(`${encabezado('Orden de compra', r.id.replace('RQ', 'OC'))}
  ${datos([['Proveedor', p.razon], ['RFC (ficticio)', p.rfc], ['Contacto', p.contacto], ['Correo', p.mail], ['Entregar en', `Sede ${r.sede}`], ['Condiciones', `Crédito a ${p.dias} días`], ['Requisición', `${r.id} del ${fecha(r.f)}`], ['Estado', r.estado], ...(r.entrega ? [['Entrega prometida', fecha(r.entrega)]] : []), ...(r.aprobo ? [['Aprobó', r.aprobo]] : [])])}
  ${table(['Artículo', 'Cantidad', 'Precio unitario', 'Importe'], [`<tr><td>${c.n}</td><td class="num">${r.cant}</td><td class="num">${mxn(precioReq(r))}</td><td class="num">${mxn(sub)}</td></tr>`])}
  <table class="totales"><tbody>${renglon('Subtotal', mxn(sub))}${renglon('IVA 16%', mxn(sub * .16))}${renglon('Total MXN', mxn(sub * 1.16), 'total')}</tbody></table>
  ${firmas('Solicita · Seguridad', 'Autoriza · Administración')}`);
}
