# Estado de la implementación

**Versión 1.1.0 · 2026-10-30.** La aplicación está completa para el alcance definido (calculadora educativa de una ruta GPON/FTTH, local y sin telemetría) y verificada con las pruebas de la sección siguiente. Los límites conocidos están en «Pendientes y decisiones».

## Qué incluye

- Motor de dominio puro con cuatro mecanismos de pérdida (fibra, pares de conectores, empalmes de fusión y etapas de splitter), perfiles B+/C+ o personalizados, reserva separada del margen y comprobación de mínimo y máximo.
- Escena isométrica SVG con sólidos 3D propios (rack OLT/ODF, postes cónicos con herrajes, cierre de cúpula, NAP, casa en corte), recuadros de hover centrados y siete tarjetas de etapa con ilustraciones tomadas de los mismos sólidos.
- Barra de herramientas superior (nombre del proyecto, guardar, exportar/importar JSON, biblioteca, datos del informe, informe PDF, «Borrar datos» y «Cargar ejemplo»).
- Informe PDF real (jsPDF + html-to-image, formato carta) con la plantilla institucional del analizador Vester: cabecera con logo SENA, tarjeta «Equipo de trabajo» (instructor, programa, ficha, aprendices), resumen, tablas, ecuaciones, alcance, metodología y fuentes.
- Manual de uso dentro de la aplicación (inicio rápido unificado y 13 capturas reales) y en [manual-de-uso.md](manual-de-uso.md).
- Aplicación únicamente en español, cabecera/pie SENA, modales Manual, Ayuda y Acerca de, fuente Sora autoalojada y PWA con service worker de caché por contenido.

## Verificación observada (2026-10-23)

| Comprobación                                                      | Resultado                            |
| ----------------------------------------------------------------- | ------------------------------------ |
| `tsc --noEmit`, `eslint .`, `prettier --check .`                  | sin diagnósticos                     |
| `vitest run`                                                      | 178 pruebas superadas                |
| E2E sobre la compilación de producción (sin reintentos)           | 58 superadas                         |
| Responsivo 320–1440 px y táctil (sin desbordamiento, diálogos)    | incluido en las 58                   |
| Accesibilidad WCAG 2.2 AA con axe-core (excepción documentada)    | incluido en las 58                   |
| PWA en Chromium: instalabilidad, uso sin conexión, manual y PDF   | 3 superadas                          |
| `pnpm build` (exportación estática + service worker, 71 recursos) | correcto                             |
| `pnpm audit --prod`                                               | sin vulnerabilidades conocidas       |
| Exportación del PDF (4 páginas, ~1,4 MB)                          | 0,8–1,1 s en el equipo de desarrollo |

## Revisión nativa (RDD)

- **Candidato revisado:** commit del dominio (`7ffe758`: 16 archivos, 974 líneas) con las lentes riesgo, resiliencia y fiabilidad. Resultado: **aprobado y reconocido**, con 7 hallazgos no bloqueantes.
- **Atendidos después:** una entrada corrupta en `localStorage` bloqueaba todos los guardados (`readScenarios` lanzaba excepción). Ahora ignora lo inválido, se autorrepara en el siguiente guardado, compara nombres sin distinguir mayúsculas ni espacios y la descarga JSON añade el enlace al DOM y revoca la URL a los 10 s.
- **No cabe en el presupuesto de la revisión:** el cambio completo (102 archivos, ≈12 000 líneas) devolvió `lens_context_budget_exceeded`; los commits de interfaz (≈5 900 líneas) exigirían dividirlos y reescribir el historial publicado. Queda como limitación; los cambios futuros deben hacerse en commits pequeños.

## Pendientes y decisiones

1. **Instalación en dispositivos reales** (Android/iOS/escritorio) y prueba de actualización de la PWA: la instalabilidad y el uso sin conexión se verificaron con Chromium, no en dispositivos.
2. **Contraste de la cabecera y el pie:** se mantienen los colores institucionales SENA (`#39a900` con texto blanco, ≈3,1:1). Es una excepción consciente y documentada en [accessibility.md](accessibility.md); el resto de la interfaz cumple AA.
3. **Potencia de los transceptores:** se evalúa en ambos sentidos con valores de la UIT-T G.984.2 (B+, C+, D); ver [decisión 0006](decisions/0006-bidirectional-power-link.md), que reemplaza a la 0003. Los valores de fabricante (por ejemplo «C++») se introducen como perfil personalizado y deben verificarse con su hoja de datos.
4. **Revisión nativa de código (RDD):** habilitada con Git; ver el registro en «Revisión nativa».
5. **Licencia:** [CC BY-NC-ND 4.0](../LICENSE) (decisión [0005](decisions/0005-license.md)); los documentos originales (PDF, DOCX, imágenes) no se redistribuyen en el repositorio.
