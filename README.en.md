# Adamanta Ops · Demo

[Español](README.md) · **English** · [Open the demo](https://gonzalomadrazo-pixel.github.io/adamanta-ops/?lang=en)

> **Demo.** Adamanta brand used with permission. All information is fictitious and does not reflect the company's actual operations.

An internal operations suite for a chain of climbing gyms in Mexico. **All data is fictitious**: people, salaries, suppliers, tax IDs, bank accounts, inventory and incidents are generated in the browser.

![Home](docs/en/inicio.png)

![Walls & safety area](docs/en/area.png)

| Employees | Gear & rotation |
|---|---|
| ![Employees](docs/en/empleados.png) | ![Gear](docs/en/equipo.png) |

| Finance | Classes |
|---|---|
| ![Finance](docs/en/finanzas.png) | ![Classes](docs/en/clases.png) |

## Modules
**Home**: a lobby with the five business areas, pending items that open the right module already filtered, and quick actions. Each area has its own menu.

**General**: dashboard, attention center, finance by location, activity log, global search (⌘K) and role-based views.

**Front desk & members**: access control (membership status, waiver and capacity), 3,200 members, point of sale with receipts and cash-up, classes with waiting lists, events and quality.

**Safety**: wall map and inspections, gear rotation by serial number, route setting, maintenance and daily checklists.

**People**: 100 employees, shifts with coverage, attendance, time off, payroll with printable payslips, OKRs, certifications and recruiting.

**Purchasing**: automatic requisitions, printable purchase orders, suppliers and accounts payable.

**Languages**: Spanish and English with the ES/EN switch. To link straight to English, use `?lang=en`. Records such as names and comments stay in Spanish.

**Controls**: a life sheet and barcode label for every gear item, cash-up with a physical count, shift suggestions that respect days off, and payroll with adjustments and an authorization step that freezes the period.

**Processes**: incidents with zone closure and investigation, preventive maintenance with deadlines, purchasing with quote comparison, authorization limits and partial deliveries, and member retention follow-up.

**Community and team**: classes with attendance lists and coach availability, vacancies and candidate scoring, events with expenses and results, absences that feed payroll, and OKRs calculated from each module's data.

**Routines and control**: signed checklists whose faults open work orders, complaints with an owner and satisfaction score, zone resets with suggested grades, certification courses, payments with authorization, and a financial simulator.

**Guided tour**: eight steps from the home screen covering the essentials, without changing any data.

### How it connects
- Stock below minimum → requisition → purchase order → inventory → account payable
- Incident → work order → incident closure
- Hired candidate → employee card → shifts and payroll
- Member renewal → sale at the front desk → access enabled
- Approved time off → shifts and attendance

## Running it
Plain HTML, CSS and JavaScript, with no dependencies and no build step (it only loads fonts from Google Fonts). Open `index.html` or run:

```bash
python3 -m http.server 4178
```

For GitHub Pages, upload these files and enable Pages on the main branch.

Changes are saved in `localStorage`; **Reset demo** regenerates the data.

## Scope
This is a demo: it has no user accounts and no server, and the role-based view only changes what is shown; it is not a security control. The payroll calculation is illustrative (Mexico's 2025 income tax table, without the employment subsidy, and approximate social security), and the gear rotation and service life parameters are not a safety standard.
