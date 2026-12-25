# Adamanta Ops · Demo

**Español** · [English](README.en.md) · [Ver la demo](https://gonzalomadrazo-pixel.github.io/adamanta-ops/)

> **Demostración.** Marca Adamanta usada con autorización. Toda la información es ficticia y no refleja la operación real de la empresa.

Suite de operación interna para una cadena de gimnasios de escalada. **Todos los datos son ficticios**: personas, sueldos, proveedores, RFC, cuentas, CLABE, inventario e incidentes se generan en el navegador.

![Inicio](docs/inicio.png)

![Área de muros y seguridad](docs/area.png)

| Empleados | Equipo y rotación |
|---|---|
| ![Empleados](docs/empleados.png) | ![Equipo](docs/equipo.png) |

| Finanzas | Clases |
|---|---|
| ![Finanzas](docs/finanzas.png) | ![Clases](docs/clases.png) |

## Módulos
**Inicio**: lobby con las cinco áreas de negocio, pendientes que abren el módulo ya filtrado y acciones rápidas. Cada área tiene su propio menú.

**General**: tablero, centro de atención, finanzas por sede, bitácora, buscador global (⌘K) y vista por rol.

**Clientes**: control de acceso (vigencia, responsiva y aforo), 3,200 socios, punto de venta con ticket y corte, clases con lista de espera, eventos y calidad.

**Seguridad**: mapa e inspección de muros, equipo y rotación por serie, route setting, mantenimiento y checklists diarios.

**Personas**: 100 empleados, turnos con cobertura, asistencia, vacaciones, nómina con recibo imprimible, OKRs, certificaciones y reclutamiento.

**Compras**: requisiciones automáticas, orden de compra imprimible, proveedores y cuentas por pagar.

**Idiomas**: español e inglés con el selector ES/EN. Para enlazar directo en inglés usa `?lang=en`.

**Controles**: hoja de vida y etiqueta con código de barras por pieza, corte de caja con arqueo, propuesta de turnos que respeta descansos y nómina con incidencias y autorización que congela el periodo.

**Procesos**: incidentes con cierre de zona e investigación, mantenimiento preventivo con plazos, compras con comparación de cotizaciones, límite de autorización y entregas parciales, y seguimiento de retención de socios.

**Comunidad y equipo**: clases con lista de asistencia y coach disponible, vacantes y evaluación de candidatos, eventos con gastos y resultado, faltas que pasan a nómina y OKRs calculados con los datos de cada módulo.

**Rutinas y control**: checklists con fallas que abren órdenes y firma, quejas con responsable y satisfacción, renovación de zonas con grados sugeridos, cursos de certificación, pagos con autorización y simulador financiero.

**Recorrido guiado**: ocho pasos desde el inicio para conocer lo principal, sin modificar datos.

### Cómo se conectan
- Stock bajo mínimo → requisición → orden de compra → inventario → cuenta por pagar
- Incidente → orden de mantenimiento → cierre del incidente
- Candidatura contratada → tarjeta de empleado → turnos y nómina
- Renovación de socio → ticket en caja → acceso habilitado
- Vacaciones aprobadas → turnos y asistencia

## Cómo correrlo
HTML, CSS y JavaScript sin dependencias ni compilación (solo carga tipografías de Google Fonts). Abre `index.html` o:

```bash
python3 -m http.server 4178
```

Para GitHub Pages: sube estos archivos y activa Pages sobre la rama principal.

Los cambios se guardan en `localStorage`; **Restablecer demo** regenera los datos.

## Alcance
Es una demostración: no tiene usuarios ni servidor, y la vista por rol solo cambia lo que se muestra; no es un control de seguridad. El cálculo de nómina es ilustrativo (tarifa ISR 2025, sin subsidio al empleo, IMSS aproximado) y los parámetros de rotación y vida útil del equipo no son una norma de seguridad.
