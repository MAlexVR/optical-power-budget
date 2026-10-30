# 0006 · Enlace bidireccional con potencias (dBm)

**Estado:** aceptada · 2026-10-30 · reemplaza a [0003](0003-sfp-power-out-of-scope.md)

## Contexto

Un instructor del programa pidió que el enlace use las potencias de transmisión y las sensibilidades de OLT y ONU, en sentido descendente (1490 nm) y ascendente (1310 nm), y que se valide el funcionamiento en ambos sentidos. La decisión 0003 había dejado esa mejora «como cambio de contrato futuro».

## Decisión

- El escenario admite un bloque opcional `power` (dBm para potencias, dB para penalizaciones). Los escenarios anteriores, sin `power`, siguen siendo válidos: para B+/C+ se usan los valores de la clase; para «personalizado» sin `power` no hay evaluación de potencia.
- Para B+ y C+ los valores deben coincidir con la UIT-T G.984.2 (como ya ocurre con los límites de pérdida). Solo «personalizado» permite valores libres.
- `calculateLink` evalúa **ambos sentidos sobre los mismos registros**: el descendente con α a 1490 nm y el transmisor del OLT; el ascendente con α a 1310 nm y el transmisor de la ONU. Potencia recibida: `Prx = Ptx − L`. Caso peor: `Ptx_min`; caso mejor: `Ptx_max`.
- Estado por sentido: `por debajo de la sensibilidad` si `Prx_min < sensibilidad + penalización`; `sobrecarga` si `Prx_max > sobrecarga`; `reserva baja` si el margen tras la reserva es negativo; si no, `cumple`.
- Cuatro mecanismos de pérdida, reserva separada y el resto de invariantes no cambian. La ventana de pérdida (13–28 dB / 17–32 dB) sigue comprobándose para el sentido elegido; el margen descendente coincide con `Bmax − L − R` porque la ventana B+ ya equivale a `Ptx_min − sensibilidad − penalización` (descendente 1,5 − (−27) − 0,5 = 28 dB; ascendente 0,5 − (−28) − 0,5 = 28 dB).

## Contraste con fuentes primarias

Valores B+ (UIT-T G.984.2 08/2019, Anexo A, Tabla A.1, p. 27): OLT Tx +1,5…+5 dBm; ONU Tx +0,5…+5 dBm; OLT Rx −28/−8 dBm; ONU Rx **−27**/−8 dBm; penalización 0,5/0,5 dB. C+ (Apéndice V, Tabla V.1, informativo): OLT Tx +3…+7; OLT Rx −32/−12; ONU Rx −30/−8; penalización 1/0,5.

Hallazgos que corrigen el material de partida:

1. La sensibilidad del receptor de la ONU en B+ es **−27 dBm**, no −28 dBm. La del OLT sí es −28 dBm.
2. «−8 … −28 dBm» no es un rango de potencia de transmisión: −28 dBm es la sensibilidad (mínimo) y −8 dBm la sobrecarga (máximo).
3. Un enlace de 29,2 dB supera el máximo B+ de 28 dB y no cumple en ningún sentido (descendente −27,7 dBm y ascendente −28,7 dBm frente a −27 + 0,5 y −28 + 0,5).
4. Un EDFA convencional amplifica 1530–1565 nm (UIT-T G.Sup39 §5.2): no amplifica 1490 ni 1310 nm. En GPON el amplificador óptico aparece en la superposición de vídeo a 1550 nm; para alargar el alcance se usa un extensor a mitad de tramo (OA/SOA u OEO, UIT-T G.984.6, Fig. 2). Se dibuja como bloque opcional e informativo, sin entrar en el cálculo (con extensor el presupuesto se divide en dos tramos con sus propios puntos S'/R' y R'/S').
5. Los 0,5 dB son por **par acoplado** (FTTH Handbook, 9.ª ed., p. 62), no por conector. El conector del puerto del SFP queda del lado del equipo respecto de los puntos S/R (UIT-T G.984.1, Fig. 2) y su degradación está incluida en la potencia especificada (G.983.1, 8.2.6.3 y 8.2.8.1): no se cuenta dentro de los 13–28 dB. Un diseño conservador puede añadir un par en «Central».
6. Los valores de 1490 nm de α no están tabulados en G.652; el valor por defecto es un supuesto educativo editable.

## Modos de cálculo y clase D (segundo audio)

Un segundo comentario del instructor pidió distinguir lo que garantiza el fabricante de lo que ocurre en la práctica. Contraste con fuentes primarias:

| Afirmación                                                                    | Veredicto                                                                                                                                                                                                                                                                             | Fuente                                                                                                                  |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| «B+ sale con 1,5 dB mínimo; en la práctica 2 o 3; baja con el envejecimiento» | **Parcialmente de acuerdo.** Los límites UIT son valores de peor caso que **ya incluyen temperatura, humedad y envejecimiento**; un módulo real transmite dentro del intervalo y 1,5 dBm es el mínimo garantizado. No hay valores típicos publicados en las hojas de datos revisadas. | UIT-T G.984.2 (08/2019) 8.2 (p. 5) y 8.2.6.3 (p. 7); G.983.1 8.2; hojas de datos de Cisco, FS.com, Precision OT, NADDOD |
| «Las ONT transmiten en 2, 3, 5, 1,5»                                          | El intervalo de la ONU B+ es +0,5…+5 dBm; 1,5 dBm no es su mínimo.                                                                                                                                                                                                                    | G.984.2 Tabla A.1 (p. 27)                                                                                               |
| «C, C+ o C++: sube la potencia y la sensibilidad»                             | **De acuerdo en la tendencia** (B+ → C+ → D: Tx mínima 1,5 → 3 → 6 dBm; sensibilidad OLT −28 → −32 → −35 dBm).                                                                                                                                                                        | G.984.2 Tablas A.1, V.1, V.2                                                                                            |
| «C++ … 32 dB de sensibilidad»                                                 | **En desacuerdo.** «C++» no es una clase UIT-T (G.984.2 define A, B, C, B+, C+ y D); los fabricantes lo usan con rangos distintos. 32 dB es la pérdida máxima de C+ y −32 dBm la sensibilidad del OLT C+: coinciden los números, no las magnitudes.                                   | G.984.2 Apéndice V; FS.com y TP-Link (secundarias)                                                                      |
| «Un software da potencias en tiempo real»                                     | **De acuerdo.** La UIT-T define la monitorización (Anexo B, Tabla B.1) y G.988 ANI-G reporta nivel de señal y potencia de transmisión en dBm; exactitud ±3 dB (ONT) y ±2 dB (OLT); SFF-8472 ±3 dB.                                                                                    | G.984.2 Anexo B (p. 30); G.988 9.2.1 (p. 103); SFF-8472 §9.2                                                            |
| Tres escenarios (teórico, conservador, enlace existente)                      | **De acuerdo.** El diseño de peor caso (determinista) es la práctica de la UIT; el diseño estadístico es complementario; medir de extremo a extremo y comparar con el cálculo es el método del FTTH Handbook y de la FOA.                                                             | G.Sup39 (02/2016) 10.1 (p. 75); FTTH Handbook pp. 200, 204, 264; FOA                                                    |

Decisiones:

- Modo **conservador** (por defecto): potencia mínima garantizada, sensibilidad más penalización, reserva (como hasta ahora).
- Modo **nominal**: el aprendiz introduce una potencia típica por equipo (debe estar dentro del intervalo garantizado); no se inventan valores típicos.
- Modo **medido**: lecturas Tx/Rx de un medidor o del equipo (DDM/OMCI) con su exactitud; se compara la pérdida medida (Tx − Rx) con la calculada. Una pérdida mayor suele indicar conectores sucios o curvaturas.
- Clase **D** (informativa, UIT-T G.984.2 Apéndice V, Tablas V.2 y V.4): OLT Tx +6…+10 dBm, OLT Rx −35/−15 dBm, ONU Tx +0,5…+5, ONU Rx −30/−8, penalización 1/0,5 dB, ODN 20–35 dB. C+ y D suponen FEC (BER previo 10⁻⁴).
- «C++» y módulos de fabricante: clase «personalizado» con la hoja de datos.
- La reserva (≈ 3 dB según la FOA) cubre la degradación del enlace; el envejecimiento del transceptor ya está en los límites y no debe contarse dos veces.

## Consecuencias

- Cambio de contrato aditivo: un archivo nuevo con `power` no lo entienden versiones anteriores; los archivos anteriores siguen importándose.
- La invariante «un sentido y una longitud de onda por escenario» pasa a «un sentido elegido para la ventana de pérdida; ambos sentidos para la potencia».
- El diagrama de bloques (referencia G.984.1 Fig. 2) es didáctico, no un diseño certificado.
