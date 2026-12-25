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
