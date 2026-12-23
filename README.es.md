<p align="center">
  <a href="https://pivotek.mx"><img src="assets/pivotek-logo.svg" alt="PIVOTEK" width="200"></a>
</p>

<p align="center">
  <img src="assets/banner.svg" alt="plazos·mx: ¿cuándo vence tu plazo? Días inhábiles oficiales del PJF, la SCJN, el TFJA, el SAT y el IMPI, cada uno con su fuente" width="100%">
</p>

<p align="center">
  <a href="https://github.com/BEG-lag/plazos-mx/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/BEG-lag/plazos-mx/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/BEG-lag/plazos-mx/actions/workflows/deploy.yml"><img alt="Publicación" src="https://github.com/BEG-lag/plazos-mx/actions/workflows/deploy.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="Licencia MIT" src="https://img.shields.io/badge/license-MIT-cfff45?labelColor=0a0c10"></a>
  <img alt="Sin rastreo" src="https://img.shields.io/badge/rastreo-ninguno-7fd8ff?labelColor=0a0c10">
</p>

<p align="center"><a href="README.md">English</a> · <b>Español</b></p>

<!-- demo:start -->
<p align="center">
  <img src="assets/demo.gif" alt="Grabación de la app en vivo: una demanda de nulidad ante el TFJA notificada el 27 de marzo de 2026 vence el martes 19 de mayo, con el desglose de Semana Santa y del 1, 4 y 5 de mayo según el Acuerdo SS/2/2026; una oposición de marca ante el IMPI vence el 10 de abril contada desde el surtimiento (LFPPI art. 221); y un recurso de revisión en amparo vence el 9 de abril con la lectura más estricta del 8 de abril." width="100%">
</p>
<p align="center"><sub>Grabación real de <a href="https://beg-lag.github.io/plazos-mx/">la app en vivo</a> con <a href="scripts/screenshots.ts"><code>scripts/screenshots.ts</code></a>. <a href="assets/demo.mp4">Versión MP4</a>.</sub></p>
<!-- demo:end -->

# plazos·mx

**¿Cuándo vence tu plazo?** Calculadora de plazos procesales y administrativos en México con los días inhábiles oficiales de cada autoridad. Capturas la fecha de notificación, el tipo de notificación y el plazo; la app aplica la regla de surtimiento de efectos de esa autoridad, cuenta día por día y te dice por qué no contó cada día que descontó, con su fundamento y la liga a la publicación (el DOF o el acuerdo de la autoridad).

**Úsala:** https://beg-lag.github.io/plazos-mx/

> [!IMPORTANT]
> **No constituye opinión legal.** El plazo debe verificarse contra el acuerdo de la autoridad y las constancias del expediente. Si una publicación oficial dice algo distinto, manda la publicación. Lo que no se pudo confirmar con fuente aparece en la app como **[BRECHA DE DATO]** o **[SUPUESTO]**.

| Escritorio: demanda de nulidad ante el TFJA | Teléfono: el formulario | Teléfono: el resultado | Teléfono: el desglose |
|---|---|---|---|
| <img src="assets/screenshots/desktop.png" alt="Vista de escritorio: demanda de nulidad ante el TFJA notificada el 27 de marzo de 2026, vence el martes 19 de mayo de 2026; avisa la brecha de datos y los días inhábiles solo de ciertas salas" width="420"> | <img src="assets/screenshots/mobile-form.png" alt="Vista en teléfono del formulario: PJF, recurso de revisión de 10 días con su artículo y liga a la ley, notificación por lista con la regla del art. 31 de la Ley de Amparo" width="200"> | <img src="assets/screenshots/mobile-result.png" alt="Vista en teléfono del resultado: vence el jueves 9 de abril de 2026; la lectura más estricta del art. 31 da el miércoles 8 de abril" width="200"> | <img src="assets/screenshots/mobile-breakdown.png" alt="Vista en teléfono del desglose: cada día de la notificación al vencimiento, cuál cuenta, cuál no y por qué" width="200"> |

## Qué cubre (v1)

| Autoridad | Regla base | Surtimiento de efectos | Calendario 2026 | Estatus |
|---|---|---|---|---|
| **PJF**: Juzgados de Distrito y Tribunales de Circuito (amparo) | Ley de Amparo arts. 19 y 22; LOPJF arts. 226 y 229 | LA art. 31 y, para la demanda, la ley del acto (art. 18) | Página oficial del OAJ (circulares 3, 7 y 8 de 2026); vacaciones de juzgados por el art. 16 Decies del AG del CJF de 2023 | 🟡 AMARILLO: el texto de las circulares del OAJ no está publicado |
| **SCJN** | Ley de Amparo arts. 19 y 22; LOPJF arts. 3 y 229; AG 18/2013 | LA art. 31 | Calendario de días inhábiles 2026 de la SCJN (AG 18/2013, punto primero) | 🟡 AMARILLO: el portal de la Corte no permite cotejarlo de forma automática; confírmalo ahí |
| **TFJA** | LFPCA arts. 13, 65, 70 y 74 | Día hábil siguiente; Boletín, segundo día hábil (el tercero antes del 10/06/2026); para la demanda, la ley del acto | Acuerdo SS/2/2026 (DOF 12/01/2026), SS/22/2025, 28 acuerdos de Salas Regionales y 3 de la Junta de Gobierno | 🟢 VERDE |
| **SAT** | CFF arts. 12, 134 y 135 | Personal, buzón abierto, buzón sin abrir | RMF 2026 regla 2.1.6 y sus modificaciones 1a, 4a y 5a | 🟢 VERDE |
| **IMPI** | LFPPI arts. 18 y 21; LFPA arts. 28, 29 y 38 | Gaceta, personal, electrónica | Acuerdos del IMPI en el DOF (13 acuerdos, del 14/10/2025 al 05/11/2026) | 🟡 AMARILLO: las suspensiones por fuerza mayor se publican días después |

**Catálogo de actos:** eliges qué vas a presentar (demanda de amparo, queja, revisión, demanda de nulidad, ampliación, revocación, pago de un crédito fiscal, oposición de marca y otros, 27 en total) y la app pone el plazo, la notificación habitual y el artículo con liga al texto de la ley. Cada plazo se cotejó con el texto vigente. También puedes capturar cualquier otro plazo.

**A tu calendario:** el vencimiento se descarga como archivo `.ics` (Google Calendar, Outlook, Apple Calendar) con avisos 5 y 2 días antes y el mismo día a las 9:00; si hay una lectura más estricta, agrega un segundo evento con esa fecha. El número de expediente que escribas solo va al archivo.

Los plazos pueden ser en días hábiles, días naturales, meses o años. Para el SAT hay dos casillas: plazos para declaraciones o pagos (las vacaciones generales cuentan como hábiles, CFF art. 12) y pago en banco en viernes.

## Cómo decide

- **Vencimiento seguro.** Un día cuyo carácter inhábil no está confirmado con fuente oficial se marca "por verificar" y **no** se descuenta. La app muestra aparte la fecha a la que se movería el vencimiento si se confirma. Así un día dudoso nunca atrasa la fecha principal. Si hay una lectura más estricta de la ley, o si la notificación pudo surtir el mismo día, la app muestra aparte esa fecha, que es anterior.
- **Días de una sola sede.** Las suspensiones de una Sala Regional, un circuito, una oficina del IMPI, el sistema de Justicia en Línea o las vacaciones escalonadas de un juzgado solo cuentan si las marcas. Si hay alguna dentro de tu plazo, la app te avisa.
- **Amparo directo.** Se cuentan los días de la autoridad responsable, no los del tribunal colegiado: indicas cuál es y en qué días suspendió labores. Sin ese dato se cuentan todos los días que no excluye el art. 19 de la Ley de Amparo, y la app lo advierte.
- **Quién notificó.** En las demandas, la notificación surte efectos el siguiente día hábil de la autoridad que notificó, no del tribunal. Si no la indicas, se toma el siguiente día de lunes a viernes. "SAT" es solo el SAT: el INFONAVIT, por ejemplo, publica sus propios días. Con el IMPI la notificación surte el mismo día (Reglamento de la LFPPI, arts. 26 y 27), salvo la Gaceta, que surte al hábil siguiente (LFPPI, art. 18).
- **Años sin calendario.** Si el plazo entra a un año cuyo calendario la autoridad aún no publica, se descuentan los días que fija la ley y aparece **[BRECHA DE DATO]**.
- **Lectura más estricta.** Donde la ley admite una lectura que adelantaría el vencimiento (el "día siguiente" de la Ley de Amparo, los días del buzón tributario, el arranque de los plazos por meses), la app la calcula y la muestra junto al resultado.
- **Desglose completo.** Cada día, de la notificación al vencimiento, con su papel (surte efectos, día 7, no cuenta, vence) y su fuente.

La validación jurídica de cada regla, con semáforo y fundamento, está en **[docs/reglas-a-validar.md](docs/reglas-a-validar.md)**.

## Ejemplo resuelto

Lo genera [`scripts/readme-example.ts`](scripts/readme-example.ts) con el propio motor; una prueba falla si este bloque se desfasa.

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

## Datos

Un archivo por autoridad y año en [`data/`](data), validado contra [`schema/calendario.schema.json`](schema/calendario.schema.json) y por `npm run check:data`:

```json
{
  "fecha": "2026-12-02",
  "motivo": "Suspensión de actividades jurisdiccionales por causa de fuerza mayor; no corren plazos",
  "tipo": "fuerza_mayor",
  "fuente": "n5807561",
  "ambito": "Salas Regionales en Baja California"
}
```

Cada `fuente` del archivo trae título y liga a dónde se publicó: la nota del DOF con su fecha o, si la autoridad no lo publica ahí (circulares del OAJ, calendario de la SCJN), su página oficial. La validación exige que un calendario completo traiga todos los días que la ley fija por fecha, que ninguna fecha caiga en fin de semana o en otro año y que cada fuente se use.

## Altas nuevas: del DOF a un PR, con revisión humana

```mermaid
flowchart LR
  A["dof-diario<br/>sumario del DOF, diario"] --> B["scripts/proponer-altas.ts<br/>cada lunes"]
  B -- "títulos con inhábil, suspensión,<br/>vacaciones, RMF" --> C["propuestas/pendientes.md<br/>con extracto del texto (SIDOF)"]
  C --> D["Pull request"]
  D --> E{"Revisión humana"}
  E -- "aplica" --> F["se transcribe a data/"]
  E -- "no aplica" --> G["propuestas/descartadas.json"]
```

[`propuestas.yml`](.github/workflows/propuestas.yml) corre cada lunes. Lee los últimos 21 días del sumario que archiva [dof-diario](https://github.com/BEG-lag/dof-diario), filtra por dependencia (TFJA, IMPI, OAJ, SCJN, SAT y Hacienda) y por palabras clave, quita lo que ya está citado en `data/` o descartado, baja el extracto de los puntos resolutivos de la API pública del SIDOF y abre un PR que **solo** cambia `propuestas/pendientes.md`. Nunca escribe en `data/`: una persona lee el acuerdo y transcribe los días, o lo descarta.

Al armarlo, el script encontró cuatro acuerdos que la revisión manual había pasado por alto (tres del IMPI y uno del TFJA); ya están en los datos.

## Desarrollo

Requiere Node 22.18 o posterior.

```bash
npm ci
npm run dev           # http://localhost:5176/plazos-mx/
npm test              # Vitest
npm run check         # typecheck, lint, sin guion largo, datos, cobertura, build
npm run propuestas -- --dias 30 --texto
npm run readme:sync   # regenera el ejemplo de los README
```

```text
src/core/      motor: fechas, autoridades (reglas y fundamentos), agenda de días, cálculo, resumen
src/app/       la página: estado en el hash de la URL, vista, estilos
data/          calendarios por autoridad y año
scripts/       validación de datos, propuestas desde dof-diario, ejemplo y capturas del README
docs/          reglas a validar
```

Sin servidor, sin cuentas, sin analítica. El enlace para compartir lleva los datos después del `#`, que el navegador no envía.

## Limitaciones

- **No te dice si procede ni qué plazo aplica a tu caso.** Cuenta el plazo que elijas; la vía, la procedencia y las excepciones (norma autoaplicativa, materia penal o agraria) son criterio del abogado.
- **Solo cinco autoridades federales.** No cubre el fuero común (juzgados de la CDMX y de los estados), tribunales laborales, materia penal, el CNPCF ni otras autoridades administrativas.
- **Plazos que corren desde una notificación.** No calcula los que corren desde la entrada en vigor de una norma, el procedimiento del art. 69-B del CFF ni los plazos de la autoridad para resolver; tampoco plazos por horas.
- **Depende de lo que marques.** Las vacaciones de cada juzgado y las suspensiones de una sola sala solo cuentan si las marcas.
- **Fuentes con huecos.** El texto de las circulares del OAJ no está publicado y tres reglas esperan su tesis; todo eso se muestra como [BRECHA DE DATO] o [SUPUESTO]. Si el acuerdo de la autoridad dice otra cosa, manda el acuerdo.

## Aviso

No constituye opinión legal ni asesoría fiscal. No es fuente oficial: solo el DOF y los acuerdos de cada autoridad lo son. Este proyecto no está afiliado al Poder Judicial de la Federación, al TFJA, al SAT ni al IMPI.

## Autor

Hecho por **Benjamín Esponda García** en [PIVOTEK](https://pivotek.mx). ¿Eres abogado? [Con Criterio](https://concriterio.mx) trae herramientas de IA para tu práctica.

Código bajo la [licencia MIT](LICENSE).
