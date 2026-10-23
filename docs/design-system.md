# Sistema de diseño e interacción SVG

La interfaz usa un espacio de trabajo técnico claro: encabezados y navegación en azul marino, fibra en azul, contexto neutro y etiquetas de resultado semánticas en verde/ámbar/rojo. Los estados también tienen texto, de modo que el color no es la única señal.

## Tipografía

La fuente Sora se usa en toda la aplicación y se sirve desde el propio sitio: archivos woff2 en `public/fonts`, declarados con `@font-face` en `src/app/globals.css`. Las fórmulas usan la misma familia mediante la variable `--font-formula`. El tamaño base de fuente es de 16 px y los tamaños más pequeños se han aumentado para mejorar la legibilidad.

## Cabecera y pie de página

La cabecera del sitio, adaptada del repositorio de referencia MAlexVR/vigilancia-telecomunicaciones, usa el verde SENA (#39a900) como fondo, un borde inferior azul (#00324d), el logotipo, el título, una insignia de versión y los botones **Ayuda** y **Acerca de**, que abren modales con el elemento nativo `<dialog>`. El pie de página, adaptado de la misma referencia, muestra los logotipos de CEET y GICS y el aviso de derechos de autor de SENA. El nombre del producto es «Optical Power Budget», una calculadora.

## Escena

La escena usa sólidos SVG nativos y una proyección isométrica común. Los segmentos de cable continuos comparten coordenadas; el bucle de reserva está dentro de la ruta del alimentador y no es una rama adicional. El cierre y el NAP muestran piezas internas educativas. Pequeños ayudantes de geometría mantienen los sólidos reutilizables separados de la lógica de interacción.

Se consultaron el SKILL.md oficial de Anatomy, la guía de elaboración y el ejemplo del indicador de esfera. Este SVG original de nivel Figure no copia ningún recurso ni afirma la auditoría de colisiones del kit oficial. La instalación de Anatomy falló por DNS y por el directorio protegido de habilidades del proyecto. Reinicie Codex si una instalación autorizada posterior no aparece en skills.

## Interacción

Los grupos de componentes SVG tienen manejadores de teclado, roles de botón y objetivos de foco. La selección cambia el contexto y las lecturas de pérdida. Los controles HTML alternativos exponen las mismas ubicaciones. Reproducir/pausar/reiniciar ilustra la ruta de la señal seleccionada, no la propagación de campo óptico. El movimiento reducido suprime la animación de la ruta. El zoom del SVG y el desplazamiento contenido preservan el detalle en pantallas estrechas.

La etiqueta emergente al pasar el cursor sobre la escena es una píldora SVG personalizada, centrada sobre la etapa señalada; se eliminaron las etiquetas nativas `<title>`. El diseño móvil pasa a ser vertical, con contenido de escena no reducible dentro de un área de visualización controlada. Los campos de unidades tienen etiquetas visibles y sufijos de unidad; las entradas conservan el teclado numérico nativo. Los fallos de importación y los cálculos inválidos se anuncian mediante regiones de estado/alerta. El idioma del documento es el español; la interfaz no tiene selector de idioma. Los títulos de las fuentes técnicas permanecen en su idioma original.

WCAG 2.2 AA es un objetivo, no un resultado certificado: aquí no se han completado auditorías de navegador, contraste ni tecnologías de asistencia. Antes de la publicación, verifique el foco visible, el orden del teclado, el zoom al 200 %/400 %, el tamaño de los objetivos táctiles, las preferencias oscuras/del sistema, el solapamiento de etiquetas SVG y el comportamiento del lector de pantalla. La escena no es una calle colombiana geográficamente exacta ni un dibujo a escala.

## Diseño guiado e identidad de etapas

El espacio de trabajo incluye una guía de inicio en español con acciones concretas: cargar el ejemplo resuelto o borrar las entradas actuales, editar los parámetros de la ruta óptica y luego leer la pérdida y el margen y guardar o comparar el diseño. La ayuda puede descartarse y reabrirse en lugar de ocultar de forma permanente la red.

Borrar datos afecta solo al editor actual, no a la biblioteca local de escenarios. El perfil de equipo y el sentido permanecen seleccionados. Los campos numéricos vacíos producen un borrador incompleto, no un resultado plausible de pérdida cero. Cargar ejemplo restaura la pérdida documentada exacta de 22.10 dB y el margen de 2.90 dB; es una acción distinta de borrar.

Una paleta en src/lib/network-stages.ts vincula los controles numerados de etapa, los detalles de la red y las tarjetas del formulario:

| Etapa        | Acento      | Significado                          |
| ------------ | ----------- | ------------------------------------ |
| OLT/ODF      | Azul marino | Equipo central                       |
| Alimentador  | Azul        | Alimentador aéreo y reserva continua |
| Cierre       | Violeta     | Bandejas de empalme y primer PLC     |
| Distribución | Verde       | Fibra de distribución                |
| CTO/NAP      | Ámbar       | Terminal/adaptadores y PLC opcional  |
| Acometida    | Terracota   | Cable de servicio aéreo              |
| Vivienda     | Índigo      | Roseta y ONT                         |

Los colores de etapa indican a quién pertenece la ubicación, no mecanismos ópticos adicionales ni un veredicto de aprobado/rechazado. Las etiquetas numéricas de etapa, los nombres técnicos y los estados seleccionado/foco permanecen visibles. La ruta de señal óptica seleccionada sigue siendo azul. Las tarjetas de etapa están centradas y se reorganizan en filas responsivas equilibradas.

Semántica de reproducción: Reproducir inicia o reanuda; Pausar congela la posición visual actual; Detener elimina el indicador móvil y devuelve su posición al inicio; Reiniciar comienza de nuevo de inmediato. Ninguno de estos controles cambia los registros de pérdida. Siguen aplicándose la supresión por movimiento reducido y por elementos fuera de pantalla.

El cierre rediseñado usa una carcasa redondeada oscura, sellos de extremo, herrajes nervados y un corte abierto con bandejas y PLC soportados; el NAP muestra un banco de adaptadores en lugar de una caja indiferenciada. Son piezas SVG originales inspiradas en la referencia física, no una copia de su imagen de mapa de bits. La geometría de los extremos y el libro de pérdidas de cuatro mecanismos siguen siendo los de referencia. Las vistas previas producidas sin navegador deben rotularse como renderizaciones SVG, no como capturas de pantalla auténticas de la aplicación.

## Montaje aéreo y ubicación del abonado

Los fustes de los postes se estrechan hacia la parte superior y muestran bandas de montaje, hebillas, crucetas de acero arriostradas y una abrazadera de cable a la altura de fijación existente. Es un conjunto de soporte ilustrativo, no una especificación de instalación dimensionada ni un diseño de línea eléctrica.

El NAP tiene una puerta abierta con bisagras, soportes de montaje, prensaestopas de cable, organización de fibra y un banco ilustrativo de adaptadores SC/APC en dos filas. Su entrada y salida seleccionadas permanecen en las coordenadas originales de la ruta; el divisor opcional solo aparece cuando está configurado.

La vivienda es un corte en sección refinado: aleros y fascia del tejado, hiladas de tejas, suelo, zócalos y una ventana lateral. El corte ubica la roseta en una pared de servicio con soporte junto a la entrada de fibra, la ONU/ONT sobre un escritorio y un portátil abierto a su lado. Los marcadores numerados 1–3 coinciden con la explicación de ubicación en español que se muestra al seleccionar la vivienda. Un cable Ethernet ámbar independiente conecta el puerto LAN de la ONU/ONT con el portátil; no forma parte del presupuesto óptico. Ambos extremos del cable están vinculados a coordenadas visibles de los puertos de los dispositivos y están probados. Al seleccionar el NAP también se muestra una explicación de sus partes internas y de montaje.

La escena y los primeros planos actualizados se inspeccionaron como renderizaciones SVG estáticas, no como capturas de pantalla del navegador. Las rutas ópticas, la reserva del alimentador, los cálculos, el estado del formulario y los formatos de escenarios guardados no cambian.

## Aprendizaje contextual de componentes

Una única tarjeta ilustrada en línea atiende las siete etapas de la red. El cursor sobre una sección o el foco de teclado muestran una vista previa de esa sección sin editar entradas ni sustituir la selección fijada; al salir se restablece la sección en la que se hizo clic. Clic/Intro mantiene abierta la sección. El tacto no activa vistas previas incidentales por cursor; tocar selecciona con normalidad. El estado de vista previa está rotulado y usa el mismo acento de etapa que la red y los controles.

Cada etapa tiene un primer plano vectorial original: conjunto de conectores OLT/ODF, alimentador multifibra, cierre/fusión/PLC, vano aéreo de distribución, caja de adaptadores del NAP, terminación de la acometida y roseta/ONU/portátil de la vivienda. Las seis columnas de la referencia no se copian como seis categorías de pérdida. La tarjeta de componentes usa los totales reales por ubicación y los registros introducidos, incluido el divisor configurado cuando existe. Los enlaces de parámetros/fuentes aparecen para una selección fijada, mientras que una vista previa transitoria explica cómo mantenerla seleccionada.

La tarjeta sustituye al anterior bloque repetido de descripción de componentes. Los marcadores de instalación de la vivienda y las notas de ubicación del NAP se consolidan en la tarjeta ilustrada en lugar de repetirse debajo de la escena. Los detalles técnicos y las ecuaciones por registro se expanden bajo demanda. No se incrusta ningún recurso de referencia de mapa de bits.

Un bloque de ecuaciones en dos partes sigue directamente a la tarjeta debajo de la red: pérdida física total y margen de ingeniería restante, con sustitución numérica en vivo. La barra lateral de resultados conserva las métricas de resumen y el desglose. Las definiciones de variables están contraídas de forma predeterminada. El intervalo mínimo/máximo se muestra junto con la suficiencia de la reserva; un margen no negativo no se presenta como cumplimiento pleno de GPON. Los borradores vacíos conservan la enseñanza simbólica pero ocultan la sustitución numérica.
