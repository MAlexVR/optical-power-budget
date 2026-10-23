# Cálculo de pérdidas ópticas

La calculadora estima **una única ruta óptica GPON seleccionada**, no una certificación de red. Los valores predeterminados de los componentes reproducen el ejemplo de aula (ecuaciones (2)–(3) y figura 1 del documento de requisitos del proyecto). No son mediciones de campo ni límites exigidos.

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

Los demás coeficientes de atenuación ilustrativos se almacenan de forma independiente: 0.40 a 1310 nm y 0.25 a 1550 nm. Son supuestos educativos editables, no valores inferidos de G.652/G.657. El cálculo GPON actual admite por separado el sentido descendente a 1490 nm o el ascendente a 1310 nm; se rechazan la superposición a 1550 nm y las importaciones con sentido y longitud de onda incongruentes. No se afirma cumplimiento bidireccional simultáneo.

## Límites y clasificación

G.984.2 (08/2019), Anexo A, Tabla A.2 (p. 27 impresa), da una pérdida de ODN B+ de 13–28 dB a 1490 y 1310 nm. El Apéndice V, Tabla V.3 (p. 39 impresa), da C+ 17–32 dB; ese apéndice **no forma parte integral** de la recomendación. Estos perfiles no son emparejamientos validados de productos OLT/ONT. En esta implementación no se ha calificado ningún emparejamiento de transceptores de un fabricante.

Orden de clasificación: datos inválidos; pérdida física por debajo del mínimo; pérdida por encima del máximo; dentro del intervalo pero M < 0; dentro del intervalo con M ≥ 0. Se permite la igualdad en los límites. La reserva no corrige una violación de la pérdida mínima. Los límites personalizados son supuestos del usuario y deben contrastarse con las hojas de datos exactas de los equipos. La reserva no debe haberse descontado ya del presupuesto máximo introducido.

La calificación completa requiere además potencia de lanzamiento, sensibilidad/sobrecarga, FEC, penalizaciones ópticas, ORL, alcance, distancia diferencial, dispersión y pruebas de campo. El dB es una relación; el dBm es potencia absoluta respecto a 1 mW. La aplicación no etiqueta la pérdida de trayecto como dBm recibidos.

## Potencia de salida del transmisor (SFP/OLT)

La aplicación **no** toma como entrada la potencia de lanzamiento del SFP/transceptor del OLT. Usa como presupuesto B la ventana de pérdida de ODN de la clase óptica (B+ 13–28 dB, C+ 17–32 dB, de ITU-T G.984.2) o los mínimos y máximos personalizados definidos por el usuario.

Esa ventana es donde la potencia de lanzamiento del transmisor ya interviene de forma implícita: la pérdida máxima queda acotada por la potencia de lanzamiento mínima menos la sensibilidad del receptor, y la pérdida mínima por la potencia de lanzamiento máxima menos la sobrecarga del receptor. Por eso la aplicación comprueba la pérdida mínima y la máxima (no solo margen ≥ 0).

En consecuencia, la potencia de lanzamiento no debe sumarse ni restarse de nuevo a la pérdida física. Solo importaría si el usuario desea niveles absolutos (Prx = Ptx − Ltotal en dBm) o dispone de una hoja de datos real del transceptor. En ese caso debe introducir mínimos y máximos personalizados derivados de esa hoja de datos:

- Bmax = Ptx_min − Rx_sens_min
- Bmin = Ptx_max − Rx_overload

La aplicación no muestra actualmente la potencia recibida en dBm ni califica emparejamientos específicos de OLT/ONT, de forma coherente con la sección «Límites y clasificación». Exponer Ptx, sensibilidad y sobrecarga como entradas opcionales para mostrar la potencia recibida en dBm es una posible mejora futura, no implementada.

## Ecuaciones desarrolladas en la aplicación

El bloque didáctico en línea debajo de la red lee los totales byMechanism y el total/margen del cálculo existente; no introduce un segundo motor de cálculo. La tarjeta de la etapa seleccionada lee byLocation y muestra los registros reales de fibra, conexión y divisor en esa ubicación. Las siete secciones físicas siguen siendo, por tanto, cuatro mecanismos físicos. Las fórmulas se muestran con la fuente Sora mediante la variable `--font-formula`.

Para el diseño documentado, la sustitución mostrada es 3.50+1.00+0.60+17.00=22.10 dB y 28.00−22.10−3.00=2.90 dB. Al editar las entradas, estas expresiones se actualizan. Los borradores inválidos o incompletos muestran símbolos sin NaN ni resultados inventados. Las asignaciones adicionales de CTO y de acometida/roseta/ONT que aparecen en la infografía original no se copian deliberadamente, porque esos componentes ya están cubiertos por el libro de pérdidas.
