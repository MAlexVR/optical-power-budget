# Manual de uso · Optical Power Budget

Guía paso a paso para calcular el presupuesto óptico de una ruta GPON/FTTH con los **datos de ejemplo** que trae la aplicación. Esta misma guía, con las mismas capturas, está dentro de la aplicación: botón **Manual** del encabezado.

> **Alcance.** Es una herramienta educativa de planificación preliminar. Evalúa **una ruta óptica** (un sentido y una longitud de onda) y no sustituye las mediciones de campo ni las hojas de datos del fabricante.

## 1. Inicio rápido · 3 pasos

El manual abre con el inicio rápido (botón **Manual de uso** de la barra de pestañas o **Manual** del encabezado):

1. **Elige por dónde empezar:** «Cargar ejemplo» (barra superior) muestra el diseño resuelto; «Borrar datos» permite crear el tuyo y conserva perfil de equipo y biblioteca.
2. **Construye la ruta seleccionada:** selecciona un equipo en la red y edita fibras, conectores, empalmes, splitters, perfil óptico y reserva.
3. **Comprueba y guarda una alternativa:** revisa pérdida total y margen frente a ambos límites, guarda un escenario válido y compáralo.

Cada paso tiene un enlace directo a la sección correspondiente de la aplicación.

## Datos del ejemplo

| Elemento                 | Valor                                   | Pérdida      |
| ------------------------ | --------------------------------------- | ------------ |
| Cable feeder             | 8 km × 0,35 dB/km                       | 2,80 dB      |
| Distribución             | 1,8 km × 0,35 dB/km                     | 0,63 dB      |
| Acometida (cable drop)   | 0,15 km × 0,35 dB/km                    | 0,05 dB      |
| Vivienda · ONT           | 0,05 km × 0,35 dB/km                    | 0,02 dB      |
| Conectores               | 2 pares × 0,5 dB (central y vivienda)   | 1,00 dB      |
| Empalmes de fusión       | 6 × 0,1 dB (cierre de empalme)          | 0,60 dB      |
| Splitter PLC 1:32        | una etapa en el cierre                  | 17,00 dB     |
| **Pérdida física total** |                                         | **22,10 dB** |
| Perfil óptico            | GPON B+ (13–28 dB), 1490 nm descendente |              |
| Reserva de ingeniería    | 3 dB                                    |              |
| **Margen restante**      | 28,00 − 22,10 − 3,00                    | **2,90 dB**  |

## 2. Vista general

![Vista general](images/01-vista-general.png)

El encabezado reúne el nombre de la aplicación, la versión y los botones **Manual**, **Ayuda** y **Acerca de**. Debajo están las pestañas (con **Manual de uso**, que incluye el inicio rápido) y la barra de herramientas. En el área de diseño, a la izquierda está la red y a la derecha los resultados en vivo.

## 3. Explorar la red

![Explorador de red](images/03-explorador-de-red.png)

La **FIG. 01** es una _ilustración de un trayecto de la ODN_ (red óptica de distribución, UIT-T G.984.1, 3.2.6), no un diagrama de topología: la OLT y el ODF en la central, la fibra alimentadora en postería, el cierre con splitter, la distribución, la NAP, la acometida y la ONT en la vivienda; la calle, las aceras, el paso peatonal, los árboles y las flores son entorno decorativo. El mismo trayecto aparece como diagrama de bloques en la **FIG. 02** (sección 4).

Pasa el cursor sobre un equipo para ver un recuadro centrado y una etiqueta con su nombre y su pérdida; haz clic para fijar la sección. La **acometida (cable drop)** es el cable aéreo que baja de la NAP a la vivienda. **Reproducir ruta** lanza el pulso descendente (1490 nm, OLT → ONU) y el ascendente (1310 nm, ONU → OLT); «Sentido: ambos / descendente / ascendente» elige cuál ver. En el móvil, pellizca con dos dedos para acercar.

## 4. Resultados en vivo

![Resultados](images/04-resultados.png)

Estado, pérdida total (22,10 dB frente al límite de 28 dB), margen restante (2,90 dB) y reserva de ingeniería (3,00 dB, un margen aparte). El desglose se agrupa por mecanismo o por ubicación.

![Enlace bidireccional](images/04b-enlace-bidireccional.png)

La tarjeta «Enlace bidireccional» calcula la potencia recibida en dBm hacia abajo (1490 nm, OLT → ONU) y hacia arriba (1310 nm, ONU → OLT) frente a la sensibilidad (más la penalización de camino) y la sobrecarga del receptor. «Modo de cálculo del enlace»: **Conservador** (mínimo garantizado), **Nominal** (potencia típica que introduces) y **Medido** (lecturas de un enlace existente; compara la pérdida medida, Tx − Rx, con la calculada). Una pérdida real mayor suele indicar conectores sucios o curvaturas. Recuerda: 32 dB (presupuesto) no es −32 dBm (sensibilidad).

![Diagrama de bloques del enlace](images/04c-diagrama-de-bloques.png)

El diagrama de bloques (referencia UIT-T G.984.1, Fig. 2) muestra los equipos, los puntos S/R, la pérdida por tramo y el nivel de potencia; el extensor de alcance (OA/SOA u OEO, G.984.6) es informativo: un EDFA no amplifica 1490 ni 1310 nm.

## 5. Editar los parámetros

![Parámetros](images/05-parametros.png)

Elige el perfil óptico, el sentido y la reserva, y edita las fibras, los conectores, los empalmes y los splitters. Cada tarjeta muestra la pérdida de su sección. Las potencias de transmisión, la sensibilidad y la sobrecarga de la OLT y la ONU (en dBm) se muestran en «Potencias de los transceptores»: B+, C+ y D usan los valores de la UIT-T G.984.2 y solo el perfil personalizado los deja editar («C++» no es una clase de la UIT-T: usa «personalizado» con la hoja de datos). Cada par acoplado de conectores cuenta 0,5 dB, no cada conector.

## 6. Barra de herramientas

![Barra de herramientas](images/06-barra-de-herramientas.png)

- **Nombre del proyecto:** campo rotulado con el nombre que se guarda y se imprime en el informe (ejemplo: «Red FTTH Barrio El Prado»).
- **Iconos** (la descripción aparece al pasar el cursor o enfocar): guardar localmente, exportar JSON, importar JSON, abrir la biblioteca, datos del informe y generar el informe PDF.
- **Borrar datos** (rojo): vacía solo el borrador y conserva perfil, sentido, longitud de onda, límites y escenarios guardados.
- **Cargar ejemplo** (verde): restablece el diseño resuelto de 22,10 dB.

## 7. Guardar y comparar

![Guardar y comparar](images/07-guardar-y-comparar.png)

Con el nombre «Red FTTH Barrio El Prado» pulsa el icono de guardar y luego «Abrir biblioteca». Cambia el feeder de 8 a 13 km y pulsa **Comparar**: la pérdida sube a 23,85 dB (Δ = +1,75 dB) y el margen baja 1,75 dB.

## 8. Datos del informe

![Datos del informe](images/08-datos-del-informe.png)

Instructor(a) a cargo, programa de formación, número de ficha y hasta 12 aprendices. Por defecto todos comparten programa y ficha (imagen superior). Si pertenecen a programas o fichas distintos, desmarca la casilla y registra el programa y la ficha de cada aprendiz:

![Datos por aprendiz](images/08b-datos-por-aprendiz.png)

Los datos se guardan solo en el navegador; los nombres de las capturas son de ejemplo.

## 9. Informe en PDF

![Vista previa del informe](images/09-vista-previa-del-informe.png)

![Informe PDF](images/10-informe-pdf.png)

El informe sigue la plantilla institucional del analizador Vester: tamaño carta, encabezado con logo SENA, ciudad y fecha, pie con la institución y barra verde, tarjeta «Equipo de trabajo» y secciones numeradas con tablas. Incluye resumen, pérdidas por mecanismo y ubicación, registros del diseño, ecuaciones, alcance, **metodología** y **fuentes y referencias**.

## 10. Notas de aprendizaje y fuentes

Las notas explican cada mecanismo de pérdida, el enlace ascendente y descendente, los tres modos de cálculo, los **módulos SFP** (OLT con receptor en ráfaga; ONU/ONT integrada o _stick_ SFP; clases B+, C+ y D; «C++» es una etiqueta de fabricantes; qué leer en la hoja de datos; conectores SC/UPC y SC/APC) y por qué un **EDFA** no amplifica 1490 ni 1310 nm (extensor de alcance OA/SOA u OEO, UIT-T G.984.6). El **glosario** define ODN, trayecto óptico, presupuesto de potencia, SFP, modo ráfaga, BiDi, clase del módulo, SC/UPC y SC/APC, ONU y ONT, tasa de extinción, EDFA, extensor de alcance, S/R y R/S, y DDM/OMCI, entre otros. La pestaña _Fuentes y metodología_ lista las referencias y los supuestos de cada valor por defecto.

![Notas de aprendizaje](images/11-notas-de-aprendizaje.png)

![Fuentes y metodología](images/12-fuentes-y-metodologia.png)

## 11. Manual, ayuda y acerca de

![Manual en la aplicación](images/13-manual-en-la-app.png)

![Ayuda](images/14-ayuda.png)

![Acerca de](images/15-acerca-de.png)

## 12. Uso en el móvil

![Vista móvil](images/16-movil.png)
