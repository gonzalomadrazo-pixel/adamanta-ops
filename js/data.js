/* Generador determinista de datos ficticios. Nada aquí corresponde a personas o empresas reales. */
let _s = 7;
const rnd = () => ((_s = (_s * 16807) % 2147483647) - 1) / 2147483646;
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = a => a[Math.floor(rnd() * a.length)];
const DAY = 864e5;
const iso = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const ago = n => iso(new Date(Date.now() - n * DAY));

const SEDES = ['Escandón', 'Del Valle', 'Santa Fe', 'Satélite', 'Puebla', 'Monterrey'];
const NOMBRES = 'Ximena Mateo Regina Santiago Valentina Leonardo Camila Emiliano Renata Diego Fernanda Sebastián Daniela Andrés Mariana Iker Paola Rodrigo Ana Bruno Lucía Julián Sofía Tadeo Itzel Damián Natalia Alonso Frida Gael'.split(' ');
const APELLIDOS = 'Robledo Quintanar Alcázar Berumen Cisneros Dávalos Elizondo Figueroa Gallardo Huerta Izaguirre Jáuregui Lozada Montiel Nájera Ochoa Pedraza Quiroz Rentería Saldívar Tovar Urquiza Villaseñor Zepeda Arriaga Bustamante Carranza Echeverría Fonseca Galindo'.split(' ');

/* puesto: [área, sueldo bruto mensual base, escalón previo] */
const PUESTOS = {
  'Gerente de sede': ['Operación', 38000, 'Supervisor de piso'],
  'Supervisor de piso': ['Operación', 22000, 'Coach'],
  'Jefe de seguridad en altura': ['Seguridad', 32000, 'Técnico de cuerdas'],
  'Técnico de cuerdas': ['Seguridad', 18500, 'Coach'],
  'Route setter': ['Route setting', 19500, 'Auxiliar de route setting'],
  'Auxiliar de route setting': ['Route setting', 12500, 'Recepción'],
  'Coach': ['Clases', 14500, 'Recepción'],
  'Instructor de yoga': ['Clases', 13500, 'Coach'],
  'Recepción': ['Atención', 10800, null],
  'Barista y tienda': ['Atención', 10200, null],
  'Limpieza y mantenimiento': ['Mantenimiento', 9800, null],
  'Analista administrativo': ['Administración', 18000, 'Recepción'],
  'Contador': ['Administración', 28000, 'Analista administrativo'],
  'Recursos humanos': ['Administración', 26000, 'Analista administrativo'],
  'Marketing y comunidad': ['Comercial', 21000, 'Recepción']
};
const PLANTILLA = { 'Gerente de sede': 6, 'Supervisor de piso': 10, 'Jefe de seguridad en altura': 2, 'Técnico de cuerdas': 8, 'Route setter': 9, 'Auxiliar de route setting': 6, 'Coach': 24, 'Instructor de yoga': 5, 'Recepción': 16, 'Barista y tienda': 5, 'Limpieza y mantenimiento': 4, 'Analista administrativo': 2, 'Contador': 1, 'Recursos humanos': 1, 'Marketing y comunidad': 1 };

const KPI_AREA = {
  'Operación': ['NPS de sede', 'Checklists completos (%)', 'Retención de socios (%)'],
  'Seguridad': ['Inspecciones a tiempo (%)', 'Equipo dentro de vida útil (%)', 'Incidentes evitados reportados'],
  'Route setting': ['Problemas renovados vs. plan (%)', 'Calificación de rutas', 'Revisión de presas (%)'],
  'Clases': ['Ocupación de clases (%)', 'Calificación de alumnos', 'Conversión intro → socio (%)'],
  'Atención': ['Ticket promedio vs. meta (%)', 'Tiempo de registro (puntaje)', 'Cartas responsivas completas (%)'],
  'Mantenimiento': ['Rutina de limpieza (%)', 'Órdenes cerradas a tiempo (%)', 'Calificación de limpieza'],
  'Administración': ['Cierre mensual a tiempo (%)', 'Nómina sin errores (%)', 'Pagos a proveedor a tiempo (%)'],
  'Comercial': ['Altas nuevas vs. meta (%)', 'Alcance de comunidad (%)', 'Eventos realizados (%)']
};

const CATALOGO = [
  { id: 'cuerda', n: 'Cuerda dinámica 40 m', min: 8, costo: 3200, vida: 365, rota: 30, prov: 0 },
  { id: 'arnes', n: 'Arnés de renta', min: 15, costo: 1150, vida: 1095, rota: 90, prov: 0 },
  { id: 'mosqueton', n: 'Mosquetón con seguro', min: 20, costo: 310, vida: 1825, rota: 180, prov: 1 },
  { id: 'asegurador', n: 'Asegurador asistido', min: 8, costo: 2400, vida: 1460, rota: 90, prov: 1 },
  { id: 'autobelay', n: 'Autoasegurador (auto-belay)', min: 4, costo: 42000, vida: 3650, rota: 30, prov: 2 },
  { id: 'cinta', n: 'Cinta express', min: 24, costo: 420, vida: 1460, rota: 90, prov: 1 },
  { id: 'casco', n: 'Casco de trabajo en altura', min: 6, costo: 1400, vida: 1825, rota: 180, prov: 3 },
  { id: 'zapato', n: 'Zapato de renta (par)', min: 30, costo: 980, vida: 540, rota: 30, prov: 4 },
  { id: 'colchon', n: 'Colchoneta de caída', min: 6, costo: 8600, vida: 2190, rota: 60, prov: 5 }
];

const PROVS = ['Cumbre Vertical Equipos', 'Herrajes Nudo Firme', 'Sistemas de Retención Altavista', 'Protección Industrial Peñasco', 'Calzado Técnico Grieta', 'Colchones Deportivos Aterriza', 'Presas y Volúmenes Canto Vivo', 'Limpieza Integral Brisa', 'Café de Altura Los Riscos', 'Impresos Magnesia', 'Servicios TI Anclaje', 'Seguros Línea de Vida'];
const BANCOS = ['Banco Ficticio del Centro', 'Banco Demo Norte', 'Financiera Ejemplo'];

function rfcDemo(nombre) {
  const l = nombre.normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 3);
  return `${l}${int(10, 22)}0${int(1, 9)}${int(10, 28)}XX0`; /* homoclave XX0 = ficticio */
}
const clabeDemo = () => '000' + Array.from({ length: 15 }, () => int(0, 9)).join(''); /* banco 000 no existe */

function seed() {
  _s = 7;
  const roles = Object.entries(PLANTILLA).flatMap(([p, n]) => Array(n).fill(p));
  const usados = new Set();
  const emps = roles.map((puesto, i) => {
    let nombre;
    do nombre = `${pick(NOMBRES)} ${pick(APELLIDOS)} ${pick(APELLIDOS)}`; while (usados.has(nombre));
    usados.add(nombre);
    const [area, base, previo] = PUESTOS[puesto];
    const dias = int(60, 2900);
    const bruto = Math.round(base * (0.94 + rnd() * 0.18) / 100) * 100;
    const hist = [{ f: ago(dias), puesto: previo && dias > 420 ? previo : puesto, bruto: Math.round(bruto * (dias > 420 ? 0.74 : 0.95) / 100) * 100, nota: 'Ingreso' }];
    if (previo && dias > 420) hist.push({ f: ago(int(90, dias - 200)), puesto, bruto: Math.round(bruto * 0.93 / 100) * 100, nota: 'Ascenso' });
    if (dias > 300) hist.push({ f: ago(int(5, 85)), puesto, bruto, nota: 'Ajuste salarial' });
    else hist[0].bruto = bruto;
    const sede = puesto === 'Gerente de sede' ? SEDES[i % 6] : SEDES[int(0, 5)];
    return {
      id: 'AD-' + String(i + 1).padStart(3, '0'), nombre, puesto, area, sede, bruto, hist, alta: ago(dias), baja: null,
      tel: `55 0000 ${String(1000 + i)}`, mail: `empleado${i + 1}@adamanta.example`, vacUsados: int(0, 9),
      vac: rnd() < 0.07 ? [ago(int(0, 3)), ago(-int(1, 8))] : null,
      kpis: KPI_AREA[area].map(k => ({ n: k, v: int(68, 104), m: 90 })), foto: null
    };
  });

  const eq = [];
  SEDES.forEach((sede, s) => CATALOGO.forEach(c => {
    const extra = (s === 0 && c.id === 'cuerda') || (s === 3 && c.id === 'arnes') ? -3 : int(0, 6);
    for (let k = 0; k < c.min + extra; k++) {
      const edad = int(10, Math.floor(c.vida * 0.92));
      eq.push({ id: `${c.id.slice(0, 3).toUpperCase()}-${s + 1}${String(k + 1).padStart(3, '0')}`, tipo: c.id, sede, compra: ago(edad), ultima: ago(int(0, Math.min(edad, Math.floor(c.rota * 1.08)))), estado: 'En servicio' });
    }
  }));

  const muros = SEDES.flatMap(sede => ['Boulder principal', 'Desplome 45°', 'Kids', ...(rnd() < 0.6 ? ['Vías con cuerda'] : ['Zona de entrenamiento'])]
    .map((zona, i) => ({ id: `M-${SEDES.indexOf(sede) + 1}${i + 1}`, sede, zona, alto: zona.includes('cuerda') ? 12 : 4.5, ultima: ago(int(0, 8)), cada: 7, foto: null })));

  const provs = PROVS.map((n, i) => ({
    id: 'P-' + String(i + 1).padStart(3, '0'), razon: `${n} Demo, S.A. de C.V.`, rfc: rfcDemo(n), contacto: `${pick(NOMBRES)} ${pick(APELLIDOS)}`,
    mail: `ventas@proveedor${i + 1}.example`, banco: pick(BANCOS), clabe: clabeDemo(), cuenta: String(int(1e9, 2e9)), dias: pick([15, 30, 45]),
    categoria: i < 7 ? 'Equipo técnico' : 'Servicios e insumos', estado: i === 11 ? 'En revisión' : 'Activo',
    docs: { 'Constancia de situación fiscal': true, 'Carátula bancaria': true, 'Opinión de cumplimiento': i !== 11, 'Contrato firmado': i < 10 }
  }));

  const incidentes = [
    { f: ago(3), sede: 'Santa Fe', t: 'Presa floja detectada en Desplome 45°', sev: 'Media', estado: 'Cerrado' },
    { f: ago(11), sede: 'Puebla', t: 'Desgaste en funda de cuerda, retirada de servicio', sev: 'Media', estado: 'Cerrado' },
    { f: ago(1), sede: 'Satélite', t: 'Costura de colchoneta abierta', sev: 'Baja', estado: 'Abierto' }
  ];
  return { emps, eq, muros, provs, incidentes, reqs: [], checks: {}, v: 1 };
}
