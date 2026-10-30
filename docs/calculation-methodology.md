# Cálculo de pérdidas ópticas

La calculadora estima **una única ruta óptica GPON seleccionada**, no una certificación de red. Los valores predeterminados de los componentes reproducen el ejemplo de aula (ecuaciones (2)–(3) y figura 1 del documento de requisitos del proyecto). No son mediciones de campo ni límites exigidos.

## Terminología

- **ODN** (red óptica de distribución): «árbol de fibras ópticas … con splitters, filtros u otros dispositivos ópticos pasivos» (UIT-T G.984.1, 3.2.6).
- **Trayecto óptico:** todos los elementos en serie entre los puntos S y R (UIT-T G.Sup39, 6.4); la G.984.2 (8.2.7) trata el «trayecto óptico» entre la OLT y la ONU. La escena de la aplicación es una **ilustración de un trayecto de la ODN**, no un diagrama de topología de red.
- **Diagrama de bloques:** la figura 2 de la UIT-T G.984.1 es la «configuración de referencia» del GPON; la FIG. 02 de la aplicación sigue ese enfoque.
- **Presupuesto de potencia / presupuesto óptico:** se usa en la G.984.2 («presupuestos ópticos mejorados B+, C+ y D», A.4 «presupuesto del enlace»), la G.Sup39 y el FTTH Handbook. El presupuesto es lo que el enlace permite (potencia del transmisor menos sensibilidad del receptor); la **pérdida** es lo que consume el trayecto. La aplicación compara una con otra.

## Libro de pérdidas físicas

| Mecanismo                     | Fórmula                   | Unidades                 |
| ----------------------------- | ------------------------- | ------------------------ |
| Fibra                         | Lf = Σ Dj αj              | km × dB/km = dB          |
| Pares de conectores acoplados | Lc = Σ Nk lk              | pares × dB/par           |
| Empalmes por fusión           | Ls = Σ Nm lm              | empalmes × dB/empalme    |
| Divisores atravesados         | Lsplit = Σ Li             | dB, una salida por etapa |
| Total                         | L = Lf + Lc + Ls + Lsplit | dB                       |
| Margen restante               | M = Bmax − L − R          | dB                       |

`calculate` valida la entrada desconocida antes de calcular. No redondea las sumas intermedias. El redondeo a dos decimales en pantalla no cambia la clasificación. Todos los registros tienen identificadores únicos, una ubicación y una cadena de fuente. Los identificadores duplicados se rechazan entre mecanismos. Identificadores distintos no pueden demostrar que un operador no haya introducido dos veces el mismo componente real: los usuarios deben auditar su inventario físico.

Cada registro contribuye una sola vez a los totales por mecanismo y por ubicación. Una carcasa, un poste, un bucle de reserva, una roseta o una ONT no introducen una pérdida fija independiente. La longitud del alimentador incluye su bucle. La fibra interior incluye los cordones de conexión. Cuente cada **par acoplado**, no cada extremo de conector. Si las especificaciones del divisor ya incluyen conectores, no vuelva a introducir esas pérdidas de conector.

## Ejemplo resuelto

Cuatro segmentos de fibra suman 10 km con la atenuación supuesta de 0.35 dB/km a 1490 nm. Así, 3.50 + (2 × 0.50) + (6 × 0.10) + 17.00 = **22.10 dB**. Con Bmax = 28 y R = 3, M = **2.90 dB**. Es el ejemplo exacto del documento de requisitos. La distribución por segmentos (8, 1.8, 0.15, 0.05 km) es un supuesto de implementación que conserva su total.

Los demás coeficientes de atenuación ilustrativos se almacenan de forma independiente: 0.40 a 1310 nm y 0.25 a 1550 nm. Son supuestos educativos editables, no valores inferidos de G.652/G.657. La ventana de pérdida se calcula para el sentido elegido (descendente a 1490 nm o ascendente a 1310 nm) y el enlace de potencia evalúa ambos; se rechazan la superposición a 1550 nm y las importaciones con sentido y longitud de onda incongruentes. No se afirma cumplimiento bidireccional simultáneo.

## Límites y clasificación

G.984.2 (08/2019), Anexo A, Tabla A.2 (p. 27 impresa), da una pérdida de ODN B+ de 13–28 dB a 1490 y 1310 nm. El Apéndice V, Tabla V.3 (p. 39 impresa), da C+ 17–32 dB; ese apéndice **no forma parte integral** de la recomendación. Estos perfiles no son emparejamientos validados de productos OLT/ONT. En esta implementación no se ha calificado ningún emparejamiento de transceptores de un fabricante.

Orden de clasificación: datos inválidos; pérdida física por debajo del mínimo; pérdida por encima del máximo; dentro del intervalo pero M < 0; dentro del intervalo con M ≥ 0. Se permite la igualdad en los límites. La reserva no corrige una violación de la pérdida mínima. Los límites personalizados son supuestos del usuario y deben contrastarse con las hojas de datos exactas de los equipos. La reserva no debe haberse descontado ya del presupuesto máximo introducido.

La calificación completa requiere además potencia de lanzamiento, sensibilidad/sobrecarga, FEC, penalizaciones ópticas, ORL, alcance, distancia diferencial, dispersión y pruebas de campo. El dB es una relación; el dBm es potencia absoluta respecto a 1 mW. La pérdida de trayecto (dB) nunca se etiqueta como potencia: la potencia recibida (dBm) se calcula aparte como `Prx = Ptx − L`.

## Enlace bidireccional y potencias (dBm)

Desde la decisión [0006](decisions/0006-bidirectional-power-link.md) la calculadora evalúa **los dos sentidos sobre los mismos registros físicos**:

| Sentido                     | Longitud de onda | Transmisor | Receptor | Atenuación de la fibra |
| --------------------------- | ---------------- | ---------- | -------- | ---------------------- |
| Descendente (OLT → ONU/ONT) | 1490 nm          | OLT (SFP)  | ONU/ONT  | α a 1490 nm            |
| Ascendente (ONU/ONT → OLT)  | 1310 nm          | ONU/ONT    | OLT      | α a 1310 nm            |

Las pérdidas de conectores, empalmes y divisores no dependen de la longitud de onda en este modelo; la de la fibra sí (Σ Dj αj(λ)). Por eso el total ascendente y el descendente pueden diferir.

Para cada sentido: `Prx = Ptx − L` (dBm = dBm − dB).

- **Caso peor:** `Prx_min = Ptx_min − L`; debe cumplir `Prx_min ≥ sensibilidad + penalización de camino` y, con la reserva, `margen = Prx_min − sensibilidad − penalización − R ≥ 0`.
- **Caso mejor:** `Prx_max = Ptx_max − L`; debe cumplir `Prx_max ≤ sobrecarga`. Por encima de la sobrecarga el BER objetivo deja de garantizarse (se corrige con un atenuador; por eso B+ tiene un mínimo de 13 dB: 5 − 13 = −8 dBm).

Valores por defecto (UIT-T G.984.2, 08/2019): B+ (Anexo A, Tabla A.1, p. 27) OLT Tx +1,5…+5 dBm, ONU Tx +0,5…+5 dBm, OLT Rx −28/−8 dBm, ONU Rx **−27**/−8 dBm, penalización 0,5/0,5 dB. C+ (Apéndice V, Tabla V.1, p. 38; no forma parte integral) OLT Tx +3…+7, OLT Rx −32/−12, ONU Rx −30/−8, penalización 1/0,5. La sensibilidad se especifica en el punto de referencia del receptor; la penalización de camino (dispersión, reflexiones…) se asigna aparte y se suma a la sensibilidad. Con estos valores el margen descendente de B+ coincide con `Bmax − L − R` (1,5 − (−27) − 0,5 = 28) y el ascendente (0,5 − (−28) − 0,5 = 28), lo que confirma la coherencia con la ventana de 28 dB.

Clase D (informativa, G.984.2 Apéndice V, Tablas V.2 y V.4): OLT Tx +6…+10 dBm, OLT Rx −35/−15 dBm, ONU Tx +0,5…+5, ONU Rx −30/−8, penalización 1/0,5 dB, ODN 20–35 dB. Las sensibilidades de C+ y D suponen FEC RS(255,239) con BER previo 10⁻⁴; B+ se especifica para BER ≤ 10⁻¹⁰.

Los valores son editables solo en la clase «personalizado». Verifica siempre la hoja de datos del SFP y de la ONT concretos.

### Módulos SFP: qué son y qué tipos hay

El **SFP** («Small Form-factor Pluggable») es un transceptor óptico enchufable; SFF-8472 (Rev. 12.5a, §2.1) cita su origen en el INF-8074 del SFP MSA (14 de septiembre de 2000). SFP+ es la variante de 10 Gbit/s (SFF-8431) y no se usa en GPON. En un enlace GPON hay dos módulos y de ellos salen los parámetros de potencia de la aplicación:

| Módulo             | Transmite                    | Recibe                           | Notas verificadas                                                                                                                                                                                                                          |
| ------------------ | ---------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **OLT (SFP GPON)** | 1490 nm, modo continuo (DFB) | 1310 nm, **modo ráfaga** con APD | UIT-T G.984.2 §8.3.2: el receptor del OLT debe tener alta sensibilidad y gran rango dinámico en ráfaga. Hojas de datos (FS.com, NADDOD, Precision OT): receptáculo SC/UPC, pin RX_RESET, 0–70 °C (comercial) o −40–85 °C (industrial), DDM |
| **ONU / ONT**      | 1310 nm, en **ráfaga**       | 1490 nm, continuo                | Integrado en la ONT o «stick» SFP enchufable (p. ej. FS GPON-ONU-34-20BI, SC/APC, industrial, DDM)                                                                                                                                         |

- **Una fibra (BiDi):** el WDM va dentro del módulo; descendente 1480–1500 nm y ascendente 1260–1360 nm (G.984.2 §8.2.5); las hojas de datos dan los valores nominales 1490/1310 nm.
- **Clases:** B+ (Anexo A, normativa), C+ y D (Apéndice V, informativa). «C++» no es una clase UIT-T. **Misma clase no es el mismo módulo:** FS.com, NADDOD y Precision OT publican los mismos límites B+ (Tx +1,5/+5 dBm, sensibilidad −28 dBm, sobrecarga −8 dBm) con la columna «típico» vacía, pero difieren en temperatura, rango dinámico de ráfaga y otras opciones.
- **Qué leer en la hoja de datos:** potencia de transmisión media mínima y máxima, sensibilidad mínima, sobrecarga mínima y penalización (G.984.2, Tabla A.1); longitud de onda de operación; **tasa de extinción** (OLT > 8,2 dB, Tabla 2c; ONU > 10 dB, Tabla 2f-1); clase; temperatura; DDM; conector.
- **Conectores:** la UIT-T no exige UPC ni APC. Las hojas de datos del SFP de la OLT indican SC/UPC y la del stick de ONU de FS indica SC/APC. El FTTH Handbook (pp. 70, 118, 159) señala que en FTTH se usan en general conectores APC por su pérdida de retorno y que un APC no puede acoplarse con un PC; la G.984.2 (Tablas 2c y 2f-1) exige una ORL del ODN superior a 32 dB.
- **ONU y ONT:** una ONT es «un único dispositivo de abonado» que termina un extremo de la ODN y es un caso particular de ONU (G.984.1, §3.2.8).

### Modos: conservador, nominal y medido

| Modo                      | Transmisión usada                                              | Receptor                                | Para qué sirve                                                                |
| ------------------------- | -------------------------------------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------- |
| Conservador (por defecto) | mínimo garantizado (y máximo para sobrecarga)                  | sensibilidad + penalización − reserva   | Diseño: lo que se puede garantizar                                            |
| Nominal                   | potencia típica introducida (dentro del intervalo garantizado) | igual                                   | Estimar el comportamiento esperado; el fabricante no publica valores típicos  |
| Medido                    | lecturas Tx y Rx del enlace existente                          | sensibilidad + penalización; sobrecarga | Comparar la pérdida medida (Tx − Rx) con la calculada y localizar diferencias |

Los límites de la norma son valores de peor caso que incluyen temperatura, humedad y **envejecimiento** (G.984.2, 8.2): por eso el cálculo conservador usa el mínimo, y por eso la reserva de ingeniería (≈ 3 dB según la FOA) cubre la degradación del enlace y no debe volver a contar el envejecimiento del transceptor. Las lecturas de un equipo (DDM/OMCI) tienen una exactitud de ±2–3 dB (G.984.2 Anexo B; SFF-8472): sirven para tendencias; para certificar se usa un medidor calibrado (≈ ±0,5 dB). Si la pérdida medida supera a la calculada más allá de la incertidumbre, el FTTH Handbook (pp. 204 y 264) señala conectores sucios o dañados y curvaturas como causas habituales.

**«C++» no es una clase de la UIT-T.** G.984.2 define A, B, C, B+, C+ y D; los fabricantes usan «C++» con rangos distintos. Para esos módulos se usa la clase «personalizado». Y **32 dB** (pérdida máxima de C+) **no es −32 dBm** (sensibilidad del OLT C+): una es una razón (dB) y la otra una potencia absoluta (dBm).

### Qué cuenta como conexión

- **0,5 dB es la pérdida de un par acoplado** (conector–adaptador–conector), no de cada conector (FTTH Council Europe, 2021, p. 62). Dos conectores enfrentados en un adaptador son 1 par = 0,5 dB, no 1 dB.
- El conector del puerto óptico del SFP forma parte de la potencia de lanzamiento especificada del transceptor; los puntos S/R de la UIT-T G.984.1 (Fig. 2) quedan inmediatamente después del conector del equipo (G.983.1, 8.2.6.3 y 8.2.8.1). La ventana de 13–28 dB cuenta los pares desde el ODF hasta el ONT. Quien prefiera un criterio más conservador puede añadir un par en «Central» (la FOA recomienda incluir los conectores de los extremos cuando no se sabe cómo se especificó el sistema).

### EDFA y extensores de alcance

Un EDFA convencional amplifica la banda C (1530–1565 nm; UIT-T G.Sup39 §5.2). El GPON usa 1490 nm (descendente) y 1310 nm (ascendente), fuera de esa banda; en GPON el amplificador óptico solo aparece en la superposición de vídeo a 1550 nm. Para alargar el alcance, la UIT-T G.984.6 define un **extensor a mitad de tramo** (amplificador óptico, en la práctica SOA, o regenerador OEO) con puntos S'/R' y R'/S' propios. En la aplicación se dibuja como bloque opcional informativo; con un extensor el presupuesto se divide en dos tramos y no se modela.

## Ecuaciones desarrolladas en la aplicación

El bloque didáctico en línea debajo de la red lee los totales byMechanism y el total/margen del cálculo existente; no introduce un segundo motor de cálculo. La tarjeta de la etapa seleccionada lee byLocation y muestra los registros reales de fibra, conexión y divisor en esa ubicación. Las siete secciones físicas siguen siendo, por tanto, cuatro mecanismos físicos. Las fórmulas se muestran con la fuente Sora mediante la variable `--font-formula`.

Para el diseño documentado, la sustitución mostrada es 3.50+1.00+0.60+17.00=22.10 dB y 28.00−22.10−3.00=2.90 dB. Al editar las entradas, estas expresiones se actualizan. Los borradores inválidos o incompletos muestran símbolos sin NaN ni resultados inventados. Las asignaciones adicionales de CTO y de acometida/roseta/ONT que aparecen en la infografía original no se copian deliberadamente, porque esos componentes ya están cubiertos por el libro de pérdidas.
