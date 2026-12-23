<p align="center">
  <a href="https://pivotek.mx"><img src="assets/pivotek-logo.svg" alt="PIVOTEK" width="200"></a>
</p>

<p align="center">
  <img src="assets/banner.svg" alt="plazos·mx: when is your deadline? Official non-working days of Mexico's federal judiciary, Supreme Court, Federal Administrative Court, tax authority and IMPI, each with its source" width="100%">
</p>

<p align="center">
  <a href="https://github.com/BEG-lag/plazos-mx/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/BEG-lag/plazos-mx/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/BEG-lag/plazos-mx/actions/workflows/deploy.yml"><img alt="Deploy" src="https://github.com/BEG-lag/plazos-mx/actions/workflows/deploy.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-cfff45?labelColor=0a0c10"></a>
  <img alt="No tracking" src="https://img.shields.io/badge/tracking-none-7fd8ff?labelColor=0a0c10">
</p>

<p align="center"><b>English</b> · <a href="README.es.md">Español</a></p>

<!-- demo:start -->
<p align="center">
  <img src="assets/demo.gif" alt="Recording of the live app: an annulment complaint before the TFJA served on 27 March 2026 is due Tuesday 19 May, with the breakdown of Holy Week and 1, 4 and 5 May from Agreement SS/2/2026; a trademark opposition before IMPI is due 10 April, counted from when service takes effect (LFPPI art. 221); and an amparo appeal is due 9 April, with the stricter reading of 8 April." width="100%">
</p>
<p align="center"><sub>Real recording of <a href="https://beg-lag.github.io/plazos-mx/">the live app</a> made with <a href="scripts/screenshots.ts"><code>scripts/screenshots.ts</code></a>. <a href="assets/demo.mp4">MP4 version</a>.</sub></p>
<!-- demo:end -->

# plazos·mx

**When is your deadline?** A calculator for Mexican procedural and administrative deadlines that uses each authority's official non-working days. Enter the notice date, how you were served and the term; the app applies that authority's rule on when service takes effect, counts day by day, and tells you why every skipped day was skipped, with its legal basis and a link to where it was published (the *Diario Oficial de la Federación* or the authority's own agreement).

**Use it:** https://beg-lag.github.io/plazos-mx/ (the interface is in Spanish).

> [!IMPORTANT]
> **Not legal advice.** Always check the deadline against the authority's agreement and the case file. If an official publication says something different, the publication wins. Anything that could not be confirmed with a source is shown in the app as **[BRECHA DE DATO]** (data gap) or **[SUPUESTO]** (assumption).

| Desktop: annulment complaint before the TFJA | Phone: the form | Phone: the result | Phone: the breakdown |
|---|---|---|---|
| <img src="assets/screenshots/desktop.png" alt="Desktop view: annulment complaint before the TFJA served on 27 March 2026, due Tuesday 19 May 2026; it flags the data gap and the non-working days of specific chambers" width="420"> | <img src="assets/screenshots/mobile-form.png" alt="Phone view of the form: federal judiciary, 10-day amparo appeal with its article and link to the statute, service by list under art. 31 of the Amparo Law" width="200"> | <img src="assets/screenshots/mobile-result.png" alt="Phone view of the result: due Thursday 9 April 2026; the stricter reading of art. 31 gives Wednesday 8 April" width="200"> | <img src="assets/screenshots/mobile-breakdown.png" alt="Phone view of the breakdown: every day from service to deadline, which counts, which does not and why" width="200"> |

## Coverage (v1)

| Authority | Base rule | When service takes effect | 2026 calendar | Status |
|---|---|---|---|---|
| **Federal judiciary (PJF)**: District Courts and Circuit Courts (amparo) | Amparo Law arts. 19 and 22; LOPJF arts. 226 and 229 | Amparo Law art. 31 and, for the complaint, the law of the challenged act (art. 18) | OAJ official page (circulars 3, 7 and 8 of 2026); court vacations under art. 16 Decies of the 2023 CJF agreement | 🟡 YELLOW: the full text of the OAJ circulars is not published |
| **Supreme Court (SCJN)** | Amparo Law arts. 19 and 22; LOPJF arts. 3 and 229; General Agreement 18/2013 | Amparo Law art. 31 | The Court's 2026 non-working-days calendar (GA 18/2013, first point) | 🟡 YELLOW: the Court's portal blocks automated checks; confirm it there |
| **Federal Administrative Court (TFJA)** | LFPCA arts. 13, 65, 70 and 74 | Next working day; Bulletin, second working day (third before 10/06/2026); for the complaint, the law of the challenged act | Agreement SS/2/2026 (DOF 12/01/2026), SS/22/2025, 28 regional-chamber agreements and 3 from the Governing Board | 🟢 GREEN |
| **Tax authority (SAT)** | Federal Tax Code (CFF) arts. 12, 134 and 135 | Personal, tax mailbox opened, tax mailbox not opened | 2026 Miscellaneous Tax Resolution rule 2.1.6 and its 1st, 4th and 5th amendments | 🟢 GREEN |
| **Industrial Property Institute (IMPI)** | LFPPI arts. 18 and 21; LFPA arts. 28, 29 and 38 | Gazette, personal, electronic | IMPI agreements in the DOF (13 agreements, 14/10/2025 to 05/11/2026) | 🟡 YELLOW: force-majeure suspensions are published days later |

**Catalog of filings:** pick what you are filing (amparo complaint, appeals, annulment complaint before the TFJA, tax appeal, paying a tax assessment, trademark opposition and others, 27 in all) and the app fills in the term, the usual way of service and the article, linked to the statute. Every term was checked against the statute in force. You can also enter any other term.

**To your calendar:** download the deadline as an `.ics` file (Google Calendar, Outlook, Apple Calendar) with reminders 5 and 2 days before and at 9:00 on the day; if there is a stricter reading, a second event marks that date. The case number you type only goes into the file.

Terms can be in working days, calendar days, months or years. For the SAT there are two extra options: filing or payment deadlines (general vacation days count as working days, CFF art. 12) and bank payments due on a Friday.

## How it decides

- **Safe deadline.** A day whose non-working status is not confirmed by an official source is marked "to verify" and is **not** skipped. The app shows separately where the deadline would move if it is confirmed, so a doubtful day never pushes the main date back. When a stricter reading of the law exists, or service may take effect the same day, the app shows that earlier date separately.
- **Single-venue days.** Suspensions that apply only to one regional chamber, judicial circuit, IMPI office, the online-trial system, or a court's staggered vacation only count if you tick them. The app warns you when one falls inside your term.
- **Direct amparo.** The working days are those of the responsible authority, not of the circuit court: you say which one it is and when it was closed. Without that, every day not excluded by Amparo Law art. 19 is counted, and the app says so.
- **Who served the notice.** For initial claims, the notice takes effect on the next working day of the authority that served it, not of the court. If you do not say who it was, the next weekday is used. "SAT" means only the SAT: INFONAVIT, for example, publishes its own days. With IMPI, service takes effect the same day (LFPPI Regulations, arts. 26 and 27), except the Gazette, which takes effect on the next working day (LFPPI art. 18).
- **Years without a calendar.** When the term runs into a year whose calendar is not yet published, only statutory days are skipped and a **[BRECHA DE DATO]** is shown.
- **Stricter reading.** Where the law allows a reading that would bring the deadline forward (the Amparo Law's "next day", the tax mailbox days, when month terms start), the app computes it and shows it next to the result.
- **Full breakdown.** Every day from notice to deadline, with its role (takes effect, day 7, skipped, due) and its source.

The legal review of every rule, with a status light and its basis, is in **[docs/reglas-a-validar.md](docs/reglas-a-validar.md)** (Spanish).

## Worked example

Generated by [`scripts/readme-example.ts`](scripts/readme-example.ts) with the engine itself; a test fails if this block drifts. The output is in Spanish, as in the app.

<!-- example:start (generated by scripts/readme-example.ts, do not edit) -->
Demanda de nulidad ante el TFJA (30 días, LFPCA art. 13, fr. I, inciso a) contra una resolución notificada el viernes 27 de marzo de 2026. [Ábrelo en la app](https://beg-lag.github.io/plazos-mx/#a=tfja&p=tfja-demanda&n=tfja-general&f=2026-03-27&c=30&u=habiles).

| Paso | Fecha | Fundamento |
|---|---|---|
| Notificación | viernes 27 de marzo de 2026 | Fecha en que se hizo la notificación |
| Surte efectos | lunes 30 de marzo de 2026 | LFPCA, art. 70: las notificaciones surten sus efectos el día hábil siguiente a aquel en que fueren hechas. Día hábil según: lunes a viernes, porque no se indicó una autoridad con calendario en la app |
| Primer día del plazo | martes 31 de marzo de 2026 | LFPCA, art. 74, fr. I: los plazos empiezan a correr a partir del día siguiente a aquel en que surte efectos la notificación |
| **Vencimiento** | **martes 19 de mayo de 2026** | LFPCA, art. 74, fr. II: si están fijados en días, se computan solo los hábiles, es decir, aquellos en que abren al público las Salas |

Días que no cuentan, además de sábados y domingos:

| Día | Motivo | Fuente |
|---|---|---|
| mié 01/04/2026 | Semana Santa | [DOF 12/01/2026](https://dof.gob.mx/nota_detalle.php?codigo=5778118&fecha=12/01/2026): Acuerdo SS/2/2026 por el que se determina el calendario oficial de suspensión de labores para el año 2026 |
| jue 02/04/2026 | Semana Santa | [DOF 12/01/2026](https://dof.gob.mx/nota_detalle.php?codigo=5778118&fecha=12/01/2026): Acuerdo SS/2/2026 por el que se determina el calendario oficial de suspensión de labores para el año 2026 |
| vie 03/04/2026 | Semana Santa | [DOF 12/01/2026](https://dof.gob.mx/nota_detalle.php?codigo=5778118&fecha=12/01/2026): Acuerdo SS/2/2026 por el que se determina el calendario oficial de suspensión de labores para el año 2026 |
| vie 01/05/2026 | Día del Trabajo | [DOF 12/01/2026](https://dof.gob.mx/nota_detalle.php?codigo=5778118&fecha=12/01/2026): Acuerdo SS/2/2026 por el que se determina el calendario oficial de suspensión de labores para el año 2026 |
| lun 04/05/2026 | Día de suspensión de labores | [DOF 12/01/2026](https://dof.gob.mx/nota_detalle.php?codigo=5778118&fecha=12/01/2026): Acuerdo SS/2/2026 por el que se determina el calendario oficial de suspensión de labores para el año 2026 |
| mar 05/05/2026 | Batalla de Puebla | [DOF 12/01/2026](https://dof.gob.mx/nota_detalle.php?codigo=5778118&fecha=12/01/2026): Acuerdo SS/2/2026 por el que se determina el calendario oficial de suspensión de labores para el año 2026 |

Del surtimiento al vencimiento corrieron 30 días hábiles; 22 días no contaron (sábados, domingos e inhábiles).
<!-- example:end -->

## Data

One file per authority and year in [`data/`](data), checked against [`schema/calendario.schema.json`](schema/calendario.schema.json) and by `npm run check:data`:

```json
{
  "fecha": "2026-12-02",
  "motivo": "Suspensión de actividades jurisdiccionales por causa de fuerza mayor; no corren plazos",
  "tipo": "fuerza_mayor",
  "fuente": "n5807561",
  "ambito": "Salas Regionales en Baja California"
}
```

Each `fuente` in the file has a title and a link to where it was published: the DOF note with its date or, when the authority does not publish there (OAJ circulars, the Supreme Court's calendar), its official page. Validation requires a complete calendar to include every day the law fixes by date, no date on a weekend or in another year, and every source to be used.

## New entries: from the DOF to a pull request, with human review

```mermaid
flowchart LR
  A["dof-diario<br/>daily DOF index"] --> B["scripts/proponer-altas.ts<br/>every Monday"]
  B -- "titles with inhábil, suspension,<br/>vacation, RMF" --> C["propuestas/pendientes.md<br/>with text excerpt (SIDOF)"]
  C --> D["Pull request"]
  D --> E{"Human review"}
  E -- "applies" --> F["transcribed into data/"]
  E -- "does not apply" --> G["propuestas/descartadas.json"]
```

[`propuestas.yml`](.github/workflows/propuestas.yml) runs every Monday. It reads the last 21 days of the DOF index archived by [dof-diario](https://github.com/BEG-lag/dof-diario), filters by agency (TFJA, IMPI, OAJ, SCJN, SAT and the Finance Ministry) and keywords, drops what is already cited in `data/` or dismissed, pulls the operative paragraphs from the public SIDOF API and opens a pull request that changes **only** `propuestas/pendientes.md`. It never writes to `data/`: a person reads the agreement and transcribes the days, or dismisses it.

While it was being built, the script found four agreements the manual review had missed (three from IMPI, one from the TFJA); they are now in the data.

## Development

Requires Node 22.18 or later.

```bash
npm ci
npm run dev           # http://localhost:5176/plazos-mx/
npm test              # Vitest
npm run check         # typecheck, lint, no em dash, data, coverage, build
npm run propuestas -- --dias 30 --texto
npm run readme:sync   # regenerates the README example
```

No server, no accounts, no analytics. The share link keeps the inputs after the `#`, which browsers do not send.

## Limitations

- **It does not tell you whether a remedy is available or which term applies.** It counts the term you pick; the procedure, admissibility and exceptions (self-executing rules, criminal or agrarian matters) are the lawyer's call.
- **Five federal authorities only.** It does not cover local courts (Mexico City and the states), labor courts, criminal matters, the National Civil and Family Procedure Code or other administrative agencies.
- **Terms that run from service.** It does not compute terms that run from a rule's entry into force, the CFF art. 69-B procedure or the authority's own deadlines to decide, nor terms counted in hours.
- **It depends on what you tick.** A court's own vacation and single-chamber suspensions only count if you tick them.
- **Gaps in the sources.** The OAJ circulars' full text is not published and three rules still need case law; all of that is shown as [BRECHA DE DATO] or [SUPUESTO]. If the authority's agreement says otherwise, the agreement wins.

## Disclaimer

Not legal or tax advice. Not an official source: only the DOF and each authority's agreements are. This project is not affiliated with the federal judiciary, the TFJA, the SAT or the IMPI.

## Author

Made by **Benjamín Esponda García** at [PIVOTEK](https://pivotek.mx). Are you a lawyer? [Con Criterio](https://concriterio.mx) brings AI tools to your practice.

Code under the [MIT license](LICENSE).
