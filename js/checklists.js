const LISTAS = {
  'Apertura': ['Encender luces y ventilación', 'Recorrido visual de muros y colchonetas', 'Probar terminal de cobro y sistema de acceso', 'Revisar botiquín y teléfono de emergencia', 'Contar equipo de renta disponible'],
  'Seguridad diaria': ['Prueba de retracción de cada autoasegurador', 'Revisar cuerdas instaladas (funda y alma)', 'Verificar mosquetones y seguros', 'Colchonetas unidas y sin huecos', 'Zonas de caída despejadas'],
  'Recepción': ['Cartas responsivas del día completas', 'Explicar reglamento a primeras visitas', 'Sanitizar zapatos de renta', 'Registrar objetos perdidos'],
  'Limpieza': ['Aspirar colchonetas', 'Limpiar baños y vestidores', 'Cepillar presas de la zona en turno', 'Sacar basura y reciclaje'],
  'Cierre': ['Guardar y contar equipo de renta', 'Retirar cuerdas de autoaseguradores', 'Corte de caja', 'Apagar equipos y activar alarma']
};
let LISTA = 'Apertura';
/* Historia simulada para días y listas que nadie ha tocado */
function marcado(sede, f, lista, i) {
  const k = `${sede}|${f}|${lista}|${i}`;
  if (k in S.checks) return S.checks[k];
  const h = hash(k) % 100, limite = f === hoy() ? { 'Apertura': 88, 'Seguridad diaria': 70, 'Recepción': 45, 'Limpieza': 35, 'Cierre': 0 }[lista] : 90;
  if (h >= limite) return null;
  const hora = `${String(7 + Object.keys(LISTAS).indexOf(lista) * 3).padStart(2, '0')}:${String(h % 60).padStart(2, '0')}`;
  if (f === hoy() && hora > ahora()) return null; /* nadie marca tareas del futuro */
  const staff = S.emps.filter(e => !e.baja && e.sede === sede);
  return staff.length ? { quien: staff[h % staff.length].nombre, hora } : null;
}
function avanceSede(sede, f, lista) {
  const ls = lista ? [lista] : Object.keys(LISTAS);
  const all = ls.flatMap(l => LISTAS[l].map((_, i) => marcado(sede, f, l, i)));
  return Math.round(100 * all.filter(Boolean).length / all.length);
}

VIEWS.checklists = {
  html() {
    const sede = SEDE === 'Todas' ? SEDES[0] : SEDE;
    const ult = Array.from({ length: 14 }, (_, i) => ago(13 - i));
    return head('Checklists diarios', `${sede} · procesos genéricos de demostración`) +
      `<div class="tabs">${Object.keys(LISTAS).map(l => `<button data-l="${l}" class="${l === LISTA ? 'on' : ''}">${l} · ${avanceSede(sede, hoy(), l)}%</button>`).join('')}</div>
      <div class="grid g2"><div class="card"><h2>${LISTA}</h2>${LISTAS[LISTA].map((t, i) => { const m = marcado(sede, hoy(), LISTA, i); return `<label class="check"><input type="checkbox" data-i="${i}" ${m ? 'checked' : ''}>${t}<small>${m ? `${esc(m.quien)} · ${m.hora}` : ''}</small></label>`; }).join('')}</div>
      <div class="card"><h2>Cumplimiento, últimos 14 días</h2><div class="heat">${(SEDE === 'Todas' ? SEDES : [SEDE]).map(s => `<span>${s}</span>` + ult.map(f => { const p = avanceSede(s, f); return `<b style="opacity:${Math.max(.12, (p - 50) / 50)}" title="${fecha(f)}: ${p}%"></b>`; }).join('')).join('')}</div></div></div>`;
  },
  bind() {
    const sede = SEDE === 'Todas' ? SEDES[0] : SEDE;
    document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { LISTA = b.dataset.l; render(); });
    document.querySelectorAll('[data-i]').forEach(c => c.onchange = () => {
      S.checks[`${sede}|${hoy()}|${LISTA}|${c.dataset.i}`] = c.checked ? { quien: 'Tú (demo)', hora: new Date().toTimeString().slice(0, 5) } : null;
      save(); render();
    });
  }
};
