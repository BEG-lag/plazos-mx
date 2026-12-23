# Validación jurídica de las reglas de cómputo

> **Advertencia.** Este análisis no constituye opinión legal ni asesoría fiscal. Lo hizo la
> herramienta con el texto vigente de cada ley y los acuerdos de cada autoridad. Las
> interpretaciones dudosas deben confirmarse con la autoridad competente o con la jurisprudencia
> aplicable. Etiquetas: **[SUPUESTO]** premisa no confirmada; **[BRECHA DE DATO]** información
> que falta conseguir.

Revisión del 14 de diciembre de 2026, corregida tras la auditoría del 23 de diciembre de 2026. Para cada regla: qué hace la app, el dictamen y el riesgo de
que la autoridad la lea distinto. Cuando la ley admite una lectura más estricta que adelantaría el
vencimiento, la app ahora la calcula y la muestra junto al resultado ("Lectura más estricta de la
ley"), para que el usuario decida si presenta antes.

## Tabla de contenido

| # | Regla | Semáforo |
|---|---|---|
| G1 | Vencimiento seguro (los días por verificar no se descuentan) | 🟢 VERDE |
| G2 | Días de una sola sede, solo si se marcan | 🟢 VERDE |
| G3 | Suspensiones por horas no se descuentan como día completo | 🟡 AMARILLO |
| G4 | Años sin calendario: días que fija la ley y brecha | 🟢 VERDE |
| G5 | Plazos por meses o años desde el día siguiente al surtimiento | 🟡 AMARILLO |
| G6 | Prórroga al día hábil siguiente | 🟢 VERDE |
| G7 | Notificación hecha en día inhábil | 🟢 VERDE |
| A1 | Amparo, lista o personal: surte el día hábil siguiente | 🟡 AMARILLO |
| A2 | Amparo, electrónica en día inhábil | 🟢 VERDE (criterio del Pleno) |
| A3 | Demanda de amparo: surtimiento conforme a la ley del acto (art. 18) | 🟡 AMARILLO (ajustada; calendario del surtimiento por validar) |
| A4 | Circulares 3, 7 y 8/2026 del OAJ | 🟡 AMARILLO |
| A5 | Lunes del art. 74 LFT en el PJF | 🟢 VERDE |
| A6 | 5 de febrero y 20 de noviembre, inhábiles en amparo | 🟢 VERDE |
| A7 | 12 de octubre y 25 de diciembre, inhábiles en amparo | 🟢 VERDE |
| A8 | Vacaciones de juzgados: no corren plazos | 🟢 VERDE (fuente nueva) |
| A9 | Días del Mundial por circuito | 🟡 AMARILLO |
| A10 | Recesos de la SCJN | 🟢 VERDE (fuente nueva) |
| A11 | Días adicionales de la SCJN | 🟡 AMARILLO (sin cotejar de nuevo) |
| A12 | Amparo directo: días de la autoridad responsable | 🟡 AMARILLO (criterio por validar) |
| A13 | Amparo, electrónica sin consultar a tiempo | 🟡 AMARILLO (solo se avisa) |
| T1 | TFJA: surte el día hábil siguiente | 🟢 VERDE |
| T6 | TFJA: Boletín Jurisdiccional, segundo día hábil | 🟡 AMARILLO (transitorio por validar) |
| T7 | TFJA: demanda; surtimiento conforme a la ley del acto | 🟡 AMARILLO (ajustada; calendario del surtimiento por validar) |
| T2 | TFJA: 1 de enero de 2026 | 🟢 VERDE |
| T3 | TFJA: 2027 | 🔴 ROJO (sin calendario) |
| T4 | TFJA: Acuerdo SS/11/2026 no suspende plazos | 🟢 VERDE |
| T5 | TFJA: Justicia en Línea, 18 a 25 de mayo | 🟢 VERDE |
| S1 | SAT: días del buzón tributario como hábiles | 🟡 AMARILLO |
| S2 | SAT: el plazo corre desde el día siguiente al surtimiento | 🟢 VERDE |
| S3 | SAT: en declaraciones y pagos, solo las vacaciones son hábiles | 🟡 AMARILLO |
| S4 | SAT: pago en banco que vence en viernes | 🟢 VERDE |
| S5 | SAT: 1 de diciembre cada seis años | 🟢 VERDE |
| S6 | SAT: segundo periodo vacacional 2026 | 🟢 VERDE (DOF 17-12-2026) |
| I1 | IMPI: Gaceta surte el día hábil siguiente | 🟢 VERDE |
| I2 | IMPI: el plazo empieza el día hábil siguiente | 🟢 VERDE |
| I3 | IMPI: oposición de marcas (art. 221) | 🟢 VERDE (ajustada) |
| I4 | IMPI: 5 de febrero y 20 de noviembre | 🟡 AMARILLO |
| I5 | IMPI: 1 de septiembre | 🟢 VERDE |
| I6 | IMPI: notificación personal surte el mismo día | 🟢 VERDE |
| I7 | IMPI: notificación electrónica (Reglamento, art. 26) | 🟡 AMARILLO (falta el acuerdo) |

## Reglas generales

**G1. Vencimiento seguro. 🟢 Se confirma.** En plazos perentorios el error tolerable es presentar
antes, nunca después. Un día sin fuente oficial no se descuenta y la fecha alternativa se muestra
aparte.

**G2. Días de una sola sede. 🟢 Se confirma.** Las suspensiones por fuerza mayor de una Sala o
circuito solo rigen para los asuntos de ese órgano (LFPCA art. 74, fr. II: hábiles son los días en
que abren "las Salas del Tribunal"; LA art. 19: suspensión "en el órgano jurisdiccional ante el cual
se tramite").

**G3. Suspensiones por horas. 🟡 Se confirma con reserva.** Si la oficialía cierra solo una parte
del día y ese es el último día del plazo, el art. 74, fr. III LFPCA y el art. 12 CFF prorrogan cuando
las oficinas "permanecen cerradas durante el horario normal de labores"; un cierre parcial puede
bastar. La app no lo descuenta (conservador) y lo marca "por verificar". Riesgo bajo: solo importa
si el último día coincide con la suspensión.

**G4. Años sin calendario. 🟢 Se confirma.** Los días que la ley fija por fecha no dependen de que
la autoridad publique su calendario.

**G5. Meses y años. 🟡 Se confirma con reserva; ahora se muestra la lectura estricta.** La LFPCA
(art. 74, frs. I y IV) y el CFF (art. 12) dicen que el plazo "se inició" el día siguiente al
surtimiento y vence "el mismo día del mes posterior a aquel en que se inició". Por texto, la regla
de la app es la correcta. Pero hay normas especiales que cuentan desde el surtimiento mismo (LFPPI
art. 221) y criterios que fijan el vencimiento en el día equivalente al del surtimiento. La diferencia
es un día. **Ajuste aplicado:** cuando esa lectura adelanta el vencimiento, la app la muestra.
[BRECHA DE DATO] Falta citar la jurisprudencia vigente sobre el día de arranque en plazos por meses.

**G6. Prórroga. 🟢 Se confirma.** CFF art. 12, párr. 5; LFPA art. 29; LFPCA art. 74, fr. III. En
amparo no hay regla expresa para plazos por años (art. 17, frs. II y III), pero la prórroga al hábil
siguiente es el principio general y la consecuencia del art. 19.

**G7. Notificación en día inhábil. 🟢 Se confirma.** Si se capturó una notificación hecha en día
inhábil, la app la deja en esa fecha y la hace surtir el hábil siguiente. Si la autoridad la tuviera
por hecha el hábil siguiente, el vencimiento real sería un día después del de la app: el error va
del lado seguro.

## Amparo (PJF y SCJN)

**A1. Lista o personal. 🟡 Se confirma con reserva; ahora se muestra la lectura estricta.** El art.
31, fr. II LA dice que surte "desde el día siguiente". La práctica judicial y la lógica del art. 19
LA y del art. 229 LOPJF (en días inhábiles "no se practicarán actuaciones judiciales") llevan a que
surta el día **hábil** siguiente: una lista del viernes surte el lunes. Si un órgano tomara el día
natural (sábado), el plazo empezaría el lunes y vencería un día antes. **Ajuste aplicado:** la app
calcula y muestra esa fecha cuando difiere. [BRECHA DE DATO] Falta citar la tesis aplicable a la Ley
de Amparo vigente.

**A2. Electrónica en día inhábil. 🟢 Se confirma.** El art. 31, fr. III LA fija el surtimiento al
generarse la constancia de consulta. Si se genera en día inhábil, los efectos empiezan el día hábil
siguiente: lo resolvió el Pleno de la SCJN en la contradicción de criterios 15/2026, para personas
quejosas y terceras interesadas ([boletín de mayo de 2026](https://www.scjn.gob.mx/sites/default/files/boletin-mensual-resoluciones-pleno/2026-06/boletin-mensual-resoluciones-pleno-mayo-2026.pdf)).
Una versión anterior de este documento decía, por error, que ese criterio era sobre el buzón del SAT.
[BRECHA DE DATO] Falta el registro digital de la tesis.

**A3. Ley del acto. 🟡 Ajustada; un punto por validar.** El art. 18 LA manda que el plazo de la demanda corra desde que
surte efectos la notificación "conforme a la ley del acto". **Ajuste aplicado:** dos opciones nuevas
de notificación para la demanda, "conforme a la ley del acto, surte el día hábil siguiente" (CFF art.
135, LFPCA art. 70) y "surte el mismo día" (LFPA art. 38). El "día hábil siguiente"
es el de la autoridad que notificó, porque el surtimiento se rige por su ley; el usuario la indica y,
si no la sabe, se toma el siguiente día de lunes a viernes. El conteo posterior es en días hábiles del
órgano de amparo en el indirecto (LA arts. 19 y 22); en el directo, ver A12. [SUPUESTO] No se localizó
tesis que resuelva expresamente con qué calendario se cuenta el surtimiento; se lee del texto del art. 18.
"SAT" es solo el SAT: el INFONAVIT, por ejemplo, publica sus propios días. El IMPI tiene dos opciones:
lo personal, por correo, por mensajería o electrónico surte el mismo día (Reglamento de la LFPPI, arts.
26 y 27; LFPA art. 38) y solo la Gaceta surte al día hábil siguiente (LFPPI art. 18).

**A4. Circulares 3, 7 y 8/2026 del OAJ. 🟡 Fuente oficial indirecta.** Las circulares no se publican
en el DOF, en el Semanario ni en el Sistema de Consulta de la Normativa del OAJ (revisados el 14 de
diciembre de 2026). Los días vienen de la página oficial de días inhábiles del OAJ, que las cita por
número y fecha, y coinciden con los que la SCJN declaró para sí. El fundamento de fondo es el art. 19
LA (no corren plazos los días en que se suspenden las labores del órgano). [BRECHA DE DATO] Texto
íntegro de las circulares.

**A5. Lunes del art. 74 LFT. 🟢 Se confirma.** Para el PJF, art. 6, fr. III del Acuerdo General del
CJF que reglamenta su organización (vigente por el transitorio décimo noveno de la LOPJF). Son días
de descanso, es decir, sin labores en el órgano, y el art. 19 LA los vuelve inhábiles. Para la SCJN,
el AG 18/2013, punto primero, inciso c) lo dice expresamente para el cómputo de plazos.

**A6 y A7. Días fijos del art. 19 LA. 🟢 Se confirman.** El art. 19 LA es la norma especial del
amparo y prevalece sobre el art. 229 LOPJF, que no menciona el 12 de octubre ni el 25 de diciembre, y
sobre la etiqueta "inhábil pero laborable" del OAJ. **Ojo:** fuera del amparo (procesos federales
civiles o mercantiles ante juzgados de distrito) rigen otras reglas que la app no cubre.

**A8. Vacaciones de juzgados. 🟢 Se confirma con fuente nueva.** Art. 16 Decies del Acuerdo General
del CJF sobre vacaciones de los Juzgados de Distrito (Semanario, registro digital 5895, septiembre de
2023): "Se suspenden los plazos y términos en los Juzgados de Distrito cuando se encuentren de
vacaciones", salvo los de la guardia; en los demás juzgados corren normalmente. La quincena de cada
juzgado está en el aviso del OAJ de 2026. [BRECHA DE DATO] Tribunales Colegiados: el art. 16 Decies
habla solo de juzgados.

**A9. Días del Mundial. 🟡 Fuente oficial indirecta.** Mismo caso que A4 (Circulares 7 y 8/2026). El
OAJ los declaró "inhábiles, laborables a distancia"; según la circular citada por la prensa, no
corren plazos (art. 19 LA).

**A10 y A11. SCJN. 🟢 Se confirman con fuente nueva.** La SCJN publica su Calendario de días
inhábiles 2026 con fundamento en el AG 18/2013, punto primero: lunes de descanso (inciso c), Semana
Santa, 4 de mayo, 11, 24 y 30 de junio, 15 de septiembre y 2 de noviembre (inciso n, días que
determina el Pleno), y los recesos del 16 al 31 de julio y del 16 al 31 de diciembre (LOPJF art. 3).
[SUPUESTO] El calendario está en el portal de transparencia, pero el punto primero del AG 18/2013
rige el cómputo de plazos procesales; por eso se usa para ellos. **Ojo práctico:** el AG 18/2013
también dice que cuentan los días inhábiles del tribunal ante el que se interpone el recurso. El
recurso de revisión se presenta ante el órgano que dictó la resolución (LA art. 86): para ese plazo
usa el calendario del PJF, no el de la Corte.

**A12. Amparo directo. 🟡 Ajustada; criterio por validar.** La demanda se presenta por conducto de la
autoridad responsable (LA art. 176). El Pleno resolvió en la contradicción de tesis 257/2020 (sesión
del 16-08-2021, cuya acta cita la 2a./J. 36/2018) que se descuentan los días del art. 19 y aquellos en
que la responsable suspendió labores, y que los que solo suspendió el tribunal colegiado sí se
computan. **Ajuste aplicado:** el amparo directo tiene su propia entrada; el usuario indica la
responsable y sus días. Sin ese dato, la app cuenta todos los días que no
excluye el art. 19 y muestra aparte la que
resultaría si la responsable también suspendió los días del PJF. [BRECHA DE DATO] Registro digital de
la tesis.

**A13. Electrónica sin consultar a tiempo. 🟡 Se avisa, no se calcula.** El art. 30, fr. II LA da dos
días para consultar (24 horas en el incidente de suspensión); después, la notificación se tiene por
hecha. La app no conoce la fecha de envío, así que lo advierte junto al resultado.

## TFJA

**T6. Boletín Jurisdiccional. 🟡 Ajustada; transitorio por validar.** El art. 65 LFPCA es la regla
especial: surte efectos el **segundo** día hábil siguiente a la publicación (reforma DOF 09-06-2026;
antes, el tercero). El transitorio Tercero difiere 240 días naturales, hacia el 4 de febrero de 2027
[ESTIMADO], los "plazos máximos" de varios artículos, entre ellos el 65; no es claro si incluye el
surtimiento. **Ajuste aplicado:** opción propia con el segundo día (el tercero en
lo publicado antes del 10-06-2026), la lectura más estricta (art. 70,
día hábil siguiente) y, hasta esa fecha, la del tercer día.

**T7. Demandas. 🟡 Ajustada; el surtimiento usa el calendario de quien notificó (ver A3).** El art. 13, fr. I, inciso a) LFPCA remite a la ley del acto. Si se rige
por la LFPA, la notificación personal surte el mismo día (art. 38). **Ajuste aplicado:** opción nueva,
y aviso con la fecha anterior cuando se usa el día hábil siguiente.

**T1. 🟢** LFPCA art. 70, para las notificaciones que no van por Boletín (T6). **T2. 🟢** El 1 de enero es
descanso obligatorio (LFT art. 74, fr. I) y las Salas no abren (LFPCA art. 74, fr. II). **T3. 🔴** Sin
calendario de 2027; la app descuenta los días del art. 74 LFT como "por verificar" y lo avisa.
**T4. 🟢** El punto sexto del Acuerdo SS/11/2026 dice que los plazos siguen corriendo. **T5. 🟢**
G/JGA/58/2026 y 59/2026; el 25 de mayo la suspensión terminó a las 08:29, así que ese día corre.

## SAT

**S1. Buzón tributario. 🟡 Se confirma con reserva; ahora se muestra la lectura estricta.** El art.
134, fr. I CFF da "tres días" para abrir y tiene por hecha la notificación "al cuarto día"; el art.
12 CFF manda no contar inhábiles en los "plazos fijados en días". Por texto, son hábiles. La
diferencia con la lectura en naturales puede ser de varios días si hay vacaciones de por medio.
**Ajuste aplicado:** la app muestra la fecha con días naturales cuando es anterior.

**S2. 🟢** El art. 121 CFF (revocación) dice "dentro de los treinta días siguientes a aquél en que
haya surtido efectos su notificación".

**S3. Declaraciones y pagos. 🟡 Se confirma con reserva.** El art. 12, párr. 2 CFF solo vuelve
hábiles los días de "vacaciones generales" para declaraciones y pagos. El 2 y 3 de abril y el 2 de
noviembre no son vacaciones sino días inhábiles declarados en la regla 2.1.6, así que la app los deja
inhábiles. Riesgo: si el SAT los tratara como vacaciones, un pago vencería antes. Recomendación
práctica: no dejar un pago para esos días.

**S4. 🟢** Art. 12, párr. 5 CFF. **S5. 🟢** Desde 2024 la transmisión del Ejecutivo es el 1 de
octubre (CPEUM art. 83); el 1 de diciembre del CFF ya no "corresponde". Revisar antes de 2030 por si
se reforma el CFF o la LFT. **S6. 🟢** Del 18 de diciembre de 2026 al 4 de enero de 2027: Quinta Resolución de Modificaciones a la RMF 2026, regla 2.1.6., fracción IV (DOF 17-12-2026).

## IMPI

**I1. 🟢** LFPPI art. 18. **I2. 🟢** LFPPI art. 21, segundo párrafo, aplica a todos los plazos,
incluidos los de meses.

**I3. Oposición. 🟢 Ajustada.** El art. 221 LFPPI es norma especial: el mes se cuenta "a partir de
la fecha en que surta efectos" la publicación, no desde el día hábil siguiente (art. 21). **Ajuste
aplicado:** al elegir "Oposición a una solicitud de marca" en el catálogo, el vencimiento principal se
cuenta desde el surtimiento. En los demás plazos por meses del IMPI la app muestra esa fecha como
lectura más estricta cuando es anterior.

**I4. 5 de febrero y 20 de noviembre. 🟡 Se confirma la solución conservadora.** El art. 28 LFPA
(supletorio) los fija por fecha y un acuerdo administrativo no puede quitarles ese carácter; pero el
IMPI abre esos días y recibe promociones. Contarlos como hábiles da la fecha más temprana. Si el
vencimiento cae justo después, la app muestra la fecha alternativa.

**I5. 🟢** LFPA art. 28 ("1o. y 16 de septiembre") y acuerdo del IMPI.

**I6. 🟢 Confirmada.** Los arts. 367 a 371 LFPPI regulan cómo notificar en las declaraciones
administrativas, no cuándo surte efectos; aplica el art. 38 LFPA (surte el día en que se realiza).

**I7. Electrónica. 🟡 Nueva.** El art. 26 del Reglamento de la LFPPI (DOF 28-04-2026, en vigor sesenta
días hábiles después) dice que surte efectos el mismo día en que la persona usuaria se notifica y que,
si no revisa el tablero los días 15 y último de cada mes, se tiene por hecha el día hábil siguiente. La
app calcula lo primero y advierte lo segundo. [BRECHA DE DATO] El acuerdo del IMPI que lo detalla.

## Catálogo de actos

Las 27 entradas del catálogo (`src/core/actos.ts`) se cotejaron en diciembre de 2026 con el texto
vigente: Ley de Amparo, CFF y LFPPI en leyes-mx; la LFPCA con el texto de la Cámara de Diputados que
incluye la reforma del DOF 09-06-2026. La ampliación de la demanda (art. 17) y el recurso de reclamación
(art. 59) son de **10 días** en la vía ordinaria; en la sumaria son de **5** (arts. 58-6 y 58-8), y
también son 5 contra medidas cautelares en cualquier vía (art. 62). La contestación en vía sumaria es
de 15 días (art. 58-4).
La demanda en vía sumaria es de **30 días** (art. 58-2, penúltimo párrafo). No se incluyen plazos que
corren desde un hecho distinto de una notificación (norma autoaplicativa, EFOS del art. 69-B CFF,
restablecimiento de derechos del IMPI), porque el motor cuenta desde una notificación.
