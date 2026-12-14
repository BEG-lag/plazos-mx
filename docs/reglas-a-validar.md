# Reglas de cómputo que debe validar un abogado

> No constituye opinión legal ni asesoría fiscal. Esta lista existe porque la calculadora tuvo que
> decidir algo donde la ley no es expresa o donde las fuentes chocan. Cada punto dice qué hace hoy
> el código y dónde vive, para cambiarlo si la validación dice otra cosa.

Etiquetas: **[SUPUESTO]** premisa no confirmada; **[BRECHA DE DATO]** información que falta conseguir.

## Reglas generales

| # | Regla | Qué hace hoy | Dónde |
|---|---|---|---|
| G1 | Vencimiento seguro | Los días "por verificar" **no** se descuentan; se muestra aparte el vencimiento que resultaría si se confirman. Así el resultado es siempre la fecha más temprana. | `src/core/calcular.ts` |
| G2 | Días de una sola sede | Las suspensiones de una sala, circuito, oficina o sistema (Justicia en Línea) solo cuentan si el usuario marca ese ámbito. | `src/core/calendario.ts` |
| G3 | Suspensiones por horas | Si un acuerdo suspende solo unas horas (p. ej. turno vespertino de oficialía), el día queda "por verificar": no se descuenta completo. [SUPUESTO] | `data/tfja/2026.json` |
| G4 | Años sin calendario | Se descuentan sábados, domingos y los días que la ley fija por fecha, y se muestra **[BRECHA DE DATO]**. | `src/core/autoridades.ts`, `leyFija` |
| G5 | Plazos por meses o años | Se cuentan "de fecha a fecha" a partir del **primer día del plazo** (el día siguiente al surtimiento), no del día del surtimiento. Si el día no existe, primer día hábil del mes siguiente. [SUPUESTO] sobre el día de arranque. | `computar()` |
| G6 | Prórroga | Si un plazo natural, por meses o años vence en inhábil, se recorre al hábil siguiente. Los plazos en días hábiles no se prorrogan porque nunca vencen en inhábil. | `computar()` |
| G7 | Notificación hecha en día inhábil | Solo la regla electrónica de amparo la mueve al hábil siguiente; en las demás, la fecha capturada se toma tal cual y el surtimiento cae en el hábil siguiente. | `autoridades.ts` |

## Amparo (PJF y SCJN)

| # | Regla | Qué hace hoy | Fundamento / duda |
|---|---|---|---|
| A1 | Surtimiento por lista o personal | Surte efectos el **día hábil** siguiente. | LA art. 31, fr. II dice "día siguiente". [SUPUESTO] que es hábil. |
| A2 | Surtimiento electrónico | Surte el día de la constancia de consulta; si es inhábil, el hábil siguiente. | LA art. 31, fr. III; criterio de la SCJN de mayo de 2026 sobre notificaciones electrónicas en día inhábil. [SUPUESTO] falta la tesis publicada. |
| A3 | Demanda de amparo y "ley del acto" | El art. 18 LA manda contar desde que surte efectos "conforme a la ley del acto"; la app usa las reglas del art. 31 LA. Para un acto administrativo o fiscal, conviene calcular el surtimiento con la autoridad de origen. | LA art. 18. |
| A4 | Días de Semana Santa, 4 de mayo, 15 de septiembre y 2 de noviembre | Inhábiles para los órganos que administra el OAJ por la Circular 3/2026, tomada de la página oficial del OAJ. | [BRECHA DE DATO] Falta el texto íntegro de la circular (no va al DOF). |
| A5 | 2 de febrero, 16 de marzo y 16 de noviembre | Inhábiles en el PJF por el art. 6, fr. III del Acuerdo General del CJF sobre su organización (lunes del art. 74 LFT), vigente por el transitorio décimo noveno de la LOPJF. | Validar que el art. 6 rija los plazos de amparo y no solo el descanso del personal. |
| A6 | 5 de febrero y 20 de noviembre | Inhábiles (LA art. 19 y LOPJF art. 229), aunque el OAJ los marca "inhábil pero laborable". | Correcto por LA art. 19; confirmar. |
| A7 | 25 de diciembre y 12 de octubre | Inhábiles por LA art. 19, aunque LOPJF art. 229 no los menciona. | LA art. 19. |
| A8 | Vacaciones de juzgados | Escalonadas: cada juzgado tiene su quincena (aviso del OAJ, 21-04-2026). El usuario la marca. | LOPJF art. 226. [BRECHA DE DATO] Tribunales Colegiados no aparecen en el calendario de vacaciones. |
| A9 | Días del Mundial (junio 2026) | Inhábiles solo en el Primer, Tercer y Cuarto Circuitos, por ámbito. | Circulares 7/2026 y 8/2026 del OAJ, vía página oficial. |
| A10 | SCJN: recesos | 16 a 31 de julio y 16 de diciembre a 3 de enero, por LOPJF arts. 3 y 225 y el aviso de conclusión del 15-12-2026. | Validar que el receso de la SCJN suspenda plazos de amparo ante la Corte. |
| A11 | SCJN: días adicionales | Semana Santa, lunes del art. 74 LFT, 4 de mayo, 15 de septiembre y 2 de noviembre quedan "por verificar". | [BRECHA DE DATO] No se localizó el acuerdo de la SCJN de 2026 (antes AG 18/2013). |

## TFJA

| # | Regla | Qué hace hoy | Fundamento / duda |
|---|---|---|---|
| T1 | Surtimiento | Día hábil siguiente a la notificación, para todo tipo de notificación. | LFPCA art. 70. Validar notificaciones del juicio en línea y por boletín. |
| T2 | 1 de enero de 2026 | Inhábil por LFT art. 74 aunque el Acuerdo SS/2/2026 no lo menciona. | [BRECHA DE DATO] Cotejar el Acuerdo SS/1/2025. |
| T3 | 2027 | Solo el 1 de enero está publicado; los lunes y días del art. 74 LFT quedan "por verificar". | [BRECHA DE DATO] |
| T4 | Acuerdo SS/11/2026 | No se registra: suspendió actividades presenciales, pero dice que los plazos siguen corriendo. | Punto sexto del acuerdo. |
| T5 | Justicia en Línea 2.0, 18 a 25 de mayo de 2026 | Ámbito propio; el 25 de mayo (suspensión hasta las 08:29) queda por verificar. | G/JGA/58/2026 y 59/2026. |

## SAT (CFF art. 12)

| # | Regla | Qué hace hoy | Fundamento / duda |
|---|---|---|---|
| S1 | Buzón tributario sin abrir | Los tres días para abrir y el "cuarto día" se cuentan como días **hábiles**. | CFF art. 134, fr. I. [SUPUESTO] |
| S2 | Inicio del plazo | Día siguiente al surtimiento. | El CFF no lo repite en el art. 12; regla general. [SUPUESTO] |
| S3 | Declaraciones y pagos | Con la casilla marcada, solo las **vacaciones generales** cuentan como hábiles; el 2 y 3 de abril y el 2 de noviembre (días inhábiles declarados en la RMF, no vacaciones) siguen inhábiles. | CFF art. 12, segundo párrafo; RMF 2026 regla 2.1.6. Validar. |
| S4 | Pago en banco en viernes | Se prorroga al hábil siguiente. | CFF art. 12, quinto párrafo. |
| S5 | 1 de diciembre cada seis años | No se aplica: desde 2024 la transmisión del Ejecutivo es el 1 de octubre y el CFF sigue diciendo 1 de diciembre. | CFF art. 12; art. 83 constitucional. Relevante hasta 2030. |
| S6 | Segundo periodo vacacional de 2026 | No publicado al 14-12-2026. | [BRECHA DE DATO] |

## IMPI

| # | Regla | Qué hace hoy | Fundamento / duda |
|---|---|---|---|
| I1 | Notificación por Gaceta | Surte el día hábil siguiente a la puesta en circulación, salvo que la Gaceta indique otra fecha. | LFPPI art. 18. |
| I2 | Inicio | Día **hábil** siguiente al surtimiento, también en plazos por meses. | LFPPI art. 21, segundo párrafo. |
| I3 | Oposición de marcas | La LFPPI art. 221 cuenta el mes "a partir de la fecha en que surta efectos" la publicación; la app usa el art. 21 (día hábil siguiente). Pueden diferir un día. | Validar cuál prevalece. |
| I4 | 5 de febrero y 20 de noviembre | El art. 28 LFPA (supletoria) los fija por fecha; el acuerdo del IMPI los trasladó a lunes. Quedan "por verificar". | LFPPI art. 2; LFPA art. 28. |
| I5 | 1 de septiembre | Inhábil (LFPA art. 28 y acuerdo del IMPI), aunque el personal labora. | Acuerdo IMPI DOF 14/10/2025, transitorio tercero. |
| I6 | Notificación personal | Surte el mismo día (LFPA art. 38). En declaraciones administrativas rige el Capítulo III del Título Sexto de la LFPPI. | [SUPUESTO] |
