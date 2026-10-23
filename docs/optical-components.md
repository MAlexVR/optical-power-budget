# Inventario de componentes ópticos

| Ubicación    | Representación física                                          | Contribución al libro de pérdidas                               | Evidencia                                    |
| ------------ | -------------------------------------------------------------- | --------------------------------------------------------------- | -------------------------------------------- |
| Central      | Puerto PON del OLT, bastidor, adaptadores ODF, cableado        | Solo pares de conectores, fibra o empalmes reales               | Tarea 3; manual p. 62                        |
| Alimentador  | Cable aéreo, soportes, poste, bucle de reserva                 | Longitud × coeficiente de la longitud de onda seleccionada      | Tarea 3; imágenes de referencia de topología |
| Cierre       | Carcasa tipo torpedo, bandejas, uniones por fusión, primer PLC | Empalmes reales y pérdida de inserción del divisor seleccionado | Manual pp. 62–63                             |
| Distribución | Vano aéreo hasta el terminal                                   | Atenuación de la fibra                                          | Tarea 3                                      |
| CTO/NAP      | Carcasa y adaptadores ópticos; segundo PLC opcional            | Componentes reales introducidos, nunca una pérdida fija de caja | Tarea 3; manual p. 62                        |
| Acometida    | Fibra de servicio aérea hasta la vivienda                      | Segmento de fibra independiente                                 | Tarea 3                                      |
| Vivienda     | Entrada, roseta, cordón de conexión, SC/APC, ONT y servicio    | Conexión de entrada real y fibra interior                       | Tarea 3; JPG corregido                       |

Las opciones 1:2/4/8/16/32/64 representan relaciones de PLC, no una garantía de que todas tengan la misma pérdida de inserción ni de que los equipos las admitan. 1:64 también puede ser una cascada (p. ej., 1:4 × 1:16, descrita en la p. 62 del manual). El SVG muestra exactamente N salidas en cada divisor seleccionado; las salidas no seleccionadas se atenúan visualmente y nunca se suman a la pérdida de la ruta seleccionada.

Los valores predefinidos al cambiar de relación son **supuestos educativos editables** (3.8, 7.2, 10.5, 13.8, 17, 21 dB). No constituyen una familia de productos certificada por un fabricante. A modo de comparación, la tabla de PLC Corning CRR-1060-AEN indica 7.2/10.5/13.8/17.1 dB para sus productos 1×4/8/16/32. Confirme la longitud de onda, la inclusión de conectores, la temperatura y las condiciones máximas/típicas en la hoja de datos exacta. No se afirma ninguna pérdida de inserción universal de conector, empalme, divisor u ONT.
