# Registro de cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/); versionado semántico.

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
