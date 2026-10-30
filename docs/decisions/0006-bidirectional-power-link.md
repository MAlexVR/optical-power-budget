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

## Consecuencias

- Cambio de contrato aditivo: un archivo nuevo con `power` no lo entienden versiones anteriores; los archivos anteriores siguen importándose.
- La invariante «un sentido y una longitud de onda por escenario» pasa a «un sentido elegido para la ventana de pérdida; ambos sentidos para la potencia».
- El diagrama de bloques (referencia G.984.1 Fig. 2) es didáctico, no un diseño certificado.
