# Registro de cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/); versionado semántico.

## [1.1.1] · 2026-10-30

### Corregido

- Informe PDF: el diagrama de bloques se dibujaba con cajas negras, sin texto y cortado, y varias filas y líneas se partían en los saltos de página (una `<caption>` alargaba la tabla «Módulos ópticos» en la captura). El diagrama tiene una variante para el informe con atributos SVG en línea y las tablas usan un encabezado visible en lugar de `<caption>`.

### Cambiado

- La ayuda incluye el enlace bidireccional, los modos de cálculo, dB/dBm y sensibilidad, los pares de conectores, las clases B+/C+/D y «C++», el EDFA y los extensores, FIG. 01 y FIG. 02, y términos nuevos del glosario (ODN, SFP, modo ráfaga, EDFA, presupuesto de potencia, SC/UPC y SC/APC).
- «Dónde ocurre la pérdida» explica la diferencia entre agrupar «Por mecanismo (qué la causa)» y «Por ubicación (dónde ocurre)» con una etiqueta y un texto de ayuda que cambia con la selección.
- El aviso de datos incompletos ahora dice «Faltan datos para calcular» y lista en lenguaje claro lo que hay que escribir, agrupado por sección del formulario (con el mismo número) y con viñetas por dato (antes mostraba mensajes técnicos de validación como «Too small: expected string to have >=1 characters»); el dominio devuelve además `issues` estructurados.
- La etiqueta de despliegue ahora dice «Planta externa - Colombia».

## [1.1.0] · 2026-10-30

### Añadido

- Enlace bidireccional con potencias en dBm: descendente a 1490 nm y ascendente a 1310 nm sobre los mismos registros, con la atenuación de la fibra de cada longitud de onda; potencia de transmisión, sensibilidad, sobrecarga y penalización de camino de UIT-T G.984.2 para B+, C+ y la clase D (informativa) ([decisión 0006](docs/decisions/0006-bidirectional-power-link.md), que reemplaza a la 0003).
- Modos de cálculo: conservador (mínimo garantizado), nominal (potencia típica introducida) y medido (lecturas de un enlace existente con su exactitud, comparadas con la pérdida calculada).
- Diagrama de bloques del enlace (referencia UIT-T G.984.1, Fig. 2) con puntos S/R, niveles en dBm por tramo y extensor de alcance opcional e informativo (UIT-T G.984.6).
- Animación de la red con pulsos descendente (1490 nm) y ascendente (1310 nm), leyenda y selector de sentido.
- Informe PDF: sección «Enlace bidireccional (potencias)» con tablas por modo, diagrama y notas.
- Escena de la red con entorno: vía con carriles y cruce peatonal, aceras, árboles, setos, jardineras con flores, bancos, farolas y bolardos, con el paso peatonal despejado y la calzada delante de la central y de la casa (solo decorativo, sin efecto en el cálculo ni en la accesibilidad).
- Glosario y notas de aprendizaje: «Trayecto óptico», «Presupuesto de potencia», EDFA, extensor de alcance, puntos S/R, DDM/OMCI y clases B+, C+ y D; «EDFA y extensores de alcance».
- Módulos SFP explícitos: roles de la OLT (Tx 1490 nm continuo, Rx 1310 nm en ráfaga) y de la ONU/ONT (integrada o stick), una fibra (BiDi), clases B+/C+/D y «C++» como etiqueta de fabricantes, parámetros de la hoja de datos y conectores SC/UPC y SC/APC; en la aplicación, el glosario, las notas de aprendizaje, el diagrama, el informe y el manual.
- Notas pedagógicas: 0,5 dB por par acoplado (no por conector), conector del SFP, sensibilidad (dBm) frente a presupuesto (dB), «C++» no es una clase UIT-T.
- Fuentes primarias: G.983.1, G.984.1/.2/.6, G.988, G.Sup39, ITU-R V.574-5, SFF-8472, FTTH Handbook, FOA y hojas de datos de fabricantes (secundarias).

### Cambiado

- Los archivos de escenario admiten campos opcionales `power`, `nominal`, `measured` y `linkMode`; los archivos anteriores siguen siendo válidos (cambio aditivo). Para B+/C+/D la potencia debe coincidir con la norma.

## [1.0.1] · 2026-10-23

### Corregido

- Móvil: la red FTTH se ajusta al ancho de la pantalla, admite zoom con pellizco (hasta 300 %) y ya no atrapa el desplazamiento vertical de la página.
- Móvil: el logo del pie de página y los globos de ayuda de la barra de herramientas ensanchaban toda la página; el pie se compacta como en el resto de proyectos y se añaden pruebas en 320, 360, 390 px y en horizontal.
- Un registro corrupto en el almacenamiento local ya no bloquea el guardado de escenarios (resultado de la revisión nativa RDD del dominio); los nombres se comparan sin distinguir mayúsculas ni espacios y la descarga JSON es más robusta.

### Cambiado

- Nombre del proyecto del ejemplo: «Ejercicio de ejemplo».

- Licencia: de `UNLICENSED` a [CC BY-NC-ND 4.0](LICENSE) ([decisión 0005](docs/decisions/0005-license.md)).
- Fuente por defecto de los registros del ejemplo: «Supuesto ilustrativo de aula»; se neutralizaron las menciones a las tareas del curso en la interfaz y en `docs/`.
- El ejemplo resuelto de las notas de aprendizaje usa comas decimales.

## [1.0.0] · 2026-10-23

Primera versión publicada.

### Añadido

- Calculadora de presupuesto de potencia óptica GPON/FTTH: cuatro mecanismos de pérdida, perfiles B+/C+ y personalizados, reserva separada, comprobación de mínimo y máximo.
- Escena isométrica SVG interactiva (OLT/ODF, postes, cierre de empalme, NAP, acometida, vivienda) con hover centrado y tarjetas de etapa con ilustraciones reales.
- Barra de herramientas superior con nombre del proyecto, guardado local, exportación/importación JSON, biblioteca, datos del informe e informe PDF.
- Informe PDF con la plantilla institucional del analizador Vester, equipo de trabajo (instructor, programa, ficha, aprendices), metodología y fuentes.
- Manual de uso con inicio rápido y capturas dentro de la aplicación y en `docs/manual-de-uso.md`.
- Cabecera, pie y modales institucionales SENA (Manual, Ayuda, Acerca de) en español.
- PWA con uso sin conexión y service worker con caché por contenido.
- Pruebas: Vitest, E2E responsivo y de accesibilidad (axe-core) y PWA con Playwright.

### Seguridad

- `jspdf` 4.2.1 (sin avisos de `pnpm audit --prod`).

### Decisiones

- La potencia del SFP del OLT no es una entrada ([0003](docs/decisions/0003-sfp-power-out-of-scope.md)).
- Excepción de contraste en cabecera y pie por identidad institucional ([accesibilidad](docs/accessibility.md)).
