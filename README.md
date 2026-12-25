# Adamanta Ops · Demo

> **Demostración.** Marca Adamanta usada con autorización. Toda la información es ficticia y no refleja la operación real de la empresa.

Suite de operación interna para una cadena de gimnasios de escalada. **Todos los datos son ficticios**: personas, sueldos, proveedores, RFC, cuentas, CLABE, inventario e incidentes se generan en el navegador.

![Tablero](docs/tablero.png)

| Empleados | Equipo y rotación |
|---|---|
| ![Empleados](docs/empleados.png) | ![Equipo](docs/equipo.png) |

## Módulos
- **Tablero** por sede con alertas
- **Seguridad de muros**: inspecciones, fotos, responsables e incidentes
- **Equipo y rotación**: inventario por serie, vida útil, stock mínimo
- **Requisiciones automáticas** al bajar del mínimo (aprobar → OC → recibir)
- **Recursos humanos**: 100 empleados, alta y baja, historial, vacaciones, asistencia
- **Nómina quincenal** con bonos, retardos, ISR, IMSS y exportación CSV
- **Documentos imprimibles**: recibo de nómina y orden de compra, con guardado a PDF
- **OKRs y KPIs**
- **Proveedores**: alta, expediente y carátula bancaria
- **Checklists diarios** con historial de cumplimiento

## Cómo correrlo
HTML, CSS y JavaScript sin dependencias ni compilación (solo carga tipografías de Google Fonts). Abre `index.html` o:

```bash
python3 -m http.server 4178
```

Para GitHub Pages: sube estos archivos y activa Pages sobre la rama principal.

Los cambios se guardan en `localStorage`; **Restablecer demo** regenera los datos.

## Alcance
Es una demostración: no tiene usuarios, permisos ni servidor. El cálculo de nómina es ilustrativo (tarifa ISR 2025, sin subsidio al empleo, IMSS aproximado) y los parámetros de rotación y vida útil del equipo no son una norma de seguridad.
