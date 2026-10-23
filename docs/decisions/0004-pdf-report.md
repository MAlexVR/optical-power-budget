# 0004 · Informe PDF generado en el navegador

**Estado:** aceptada · 2026-10-23

## Decisión

El informe se genera con `jspdf` y `html-to-image` en el navegador, con la plantilla institucional del analizador Vester (carta, cabecera con logo SENA y fecha, pie con la institución y barra verde, tarjeta «Equipo de trabajo»). Las secciones se capturan como imágenes y se reparten por páginas sin cortar títulos, tablas ni listas.

## Criterios técnicos

- **Sin servidor ni telemetría:** coherente con el diseño local-first.
- **jsPDF 4.2.1:** las versiones 2.x y 3.x tienen avisos críticos y altos (`pnpm audit`); la actualización dejó la auditoría limpia.
- **Sin fuente incrustada:** cabecera y pie usan Helvetica estándar (cubre las tildes); el cuerpo es imagen. Se evitó incrustar Noto Sans (2 MB) y su negrita falsa.
- **Datos del equipo:** `localStorage` (`optical-power-budget.report-info.v2`), validados (ficha de 4 a 10 dígitos, aprendices con nombre) y fuera del esquema del escenario.
- **Límite:** al ser imagen, el texto del cuerpo del PDF no es seleccionable.
