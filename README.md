# Optical Power Budget

[![Versión](https://img.shields.io/badge/versi%C3%B3n-1.1.1-39a900)](CHANGELOG.md)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![WCAG](https://img.shields.io/badge/accesibilidad-WCAG%202.2%20AA-00324d)](docs/accessibility.md)
[![Licencia: CC BY-NC-ND 4.0](https://img.shields.io/badge/licencia-CC%20BY--NC--ND%204.0-00324d)](LICENSE)

**Calculadora de presupuesto de potencia óptica GPON/FTTH** para formación y planificación preliminar. Calcula, entiende y compara las pérdidas de una ruta óptica aérea —de la central a la vivienda— de forma **local**: sin cuenta, sin servidor y sin telemetría.

![Área de diseño con la ruta, los accesos directos y los resultados](public/manual/01-vista-general.webp)

## Qué hace

- **Cuatro mecanismos de pérdida** a partir de un único libro de registros: fibra, pares de conectores, empalmes de fusión y etapas de splitter (primera en el cierre y segunda opcional en la NAP). No existen pérdidas genéricas de CTO, roseta u ONT.
- **Límites del equipo:** perfiles B+ (13–28 dB) y C+ (17–32 dB) de ITU-T G.984.2 o límites personalizados. Comprueba **mínimo y máximo**, no solo margen positivo; la reserva de ingeniería es un margen aparte.
- **Enlace bidireccional con potencias (dBm):** evalúa el sentido descendente (1490 nm, OLT → ONU) y el ascendente (1310 nm, ONU → OLT) sobre los mismos registros, con potencia de transmisión, sensibilidad, sobrecarga y penalización de camino de UIT-T G.984.2 (B+, C+ y D). Tres modos: **conservador** (mínimo garantizado), **nominal** (potencia típica que introduces) y **medido** (lecturas de un enlace existente comparadas con la pérdida calculada). Diagrama de bloques del enlace con los puntos S/R y niveles en dBm, y extensor de alcance informativo.
- **Módulos SFP explícitos:** el módulo de la OLT (Tx 1490 nm continuo, Rx 1310 nm en ráfaga) y el de la ONU/ONT (integrado o _stick_ SFP), la fibra única (BiDi), las clases B+/C+/D (UIT-T G.984.2), «C++» como etiqueta de fabricantes, los parámetros de la hoja de datos y los conectores SC/UPC y SC/APC, en el panel de parámetros, el diagrama, el informe, las notas de aprendizaje, el glosario y el manual.
- **Ejemplo de aula:** 3,50 + 1,00 + 0,60 + 17,00 = **22,10 dB** con 28,00 − 22,10 − 3,00 = **2,90 dB** de margen.
- **FIG. 01, escena isométrica interactiva de un trayecto de la ODN** con siete etapas de la OLT a la ONT; selecciona una para consultar sus pérdidas y ecuaciones. También puedes ver el mismo enlace en el diagrama de bloques.
- **Escenarios locales:** guardar, comparar, exportar e importar JSON validado.
- **Informe PDF** con la plantilla institucional SENA: instructor, programa, ficha, aprendices, resumen, tablas, ecuaciones, metodología y fuentes.
- **Manual de uso con capturas** dentro de la aplicación. Desde el modal puedes descargar el [manual en PDF](public/manual/manual-optical-power-budget-usuario.pdf).
- **PWA:** una vez instalada la caché, puedes calcular, descargar el manual y generar el informe sin conexión.

## Revisión de interfaz y contenido

- **Accesos directos:** en «Área de diseño», «Editar parámetros» y «Ver resultados» llevan a cada panel sin recorrer toda la pantalla.
- **Resultados:** la marca de pérdida se compara con el intervalo completo del perfil, no solo con el máximo. El panel separa la pérdida, la reserva y el margen.
- **Informe:** se quitaron repeticiones y se aclararon el alcance y los límites del cálculo sin cambiar la plantilla. El manual incluye capturas nuevas y el ejercicio del cable alimentador (8 a 13 km).

Se usó [Impeccable](https://github.com/pbakaus/impeccable) para revisar jerarquía visual y textos. No es una dependencia de la aplicación. El rediseño conservó la cabecera, el pie y los diálogos; el modal del manual recibió después el contenido actualizado y el enlace de descarga.

## Inicio rápido

Requiere Node ≥ 22.20 y pnpm 10.29.3.

```bash
pnpm install --frozen-lockfile
pnpm dev            # http://127.0.0.1:3000
```

Producción (exportación estática + service worker):

```bash
pnpm build
pnpm start          # http://127.0.0.1:3000
```

## Comandos

| Comando                           | Propósito                                                               |
| --------------------------------- | ----------------------------------------------------------------------- |
| `pnpm dev`                        | Servidor de desarrollo de Next                                          |
| `pnpm build` / `pnpm start`       | Exportación estática y servidor local de `out/`                         |
| `pnpm lint` · `pnpm format:check` | Calidad del código                                                      |
| `pnpm typecheck`                  | TypeScript estricto                                                     |
| `pnpm test`                       | Vitest: dominio, componentes, escena, informe y modales                 |
| `pnpm test:e2e`                   | Playwright: flujos, responsivo (390–1440 px) y accesibilidad (axe-core) |
| `pnpm test:pwa`                   | Playwright sobre la compilación: instalabilidad y uso sin conexión      |
| `pnpm audit`                      | Avisos de dependencias de producción                                    |

`E2E_BASE_URL` apunta las pruebas E2E a un servidor ya iniciado (por ejemplo, el de producción) y `CHROME` selecciona un Chromium concreto. Detalles en [docs/testing.md](docs/testing.md).

## Arquitectura

App Router de Next.js 16 con exportación estática, React 19, React Hook Form y Zod. El **dominio** (`src/domain`) es matemática pura, sin React ni SVG, y valida toda entrada con Zod. Los módulos por funcionalidad (`src/features`) agrupan calculadora, escena, escenarios, informe y referencias; los componentes reutilizables siguen Atomic Design. Sin backend, autenticación, base de datos ni telemetría. Ver [arquitectura](docs/architecture.md) y [pila tecnológica](docs/technology-stack.md).

```
src/
├─ app/                  # layout, página, manifiesto y estilos globales
├─ components/           # atoms · molecules (modales) · organisms (cabecera/pie) · ui
├─ domain/optical-budget # cálculo puro + esquemas Zod
├─ features/
│  ├─ optical-budget/    # calculadora, barra de herramientas
│  ├─ ftth-visualization/# escena 3D isométrica y fichas de etapa
│  ├─ report/            # vista previa y exportación del PDF
│  ├─ scenarios/         # biblioteca local
│  └─ references/        # fuentes citadas
└─ tests/                # Vitest
```

## Documentación

[Manual de uso (PDF)](public/manual/manual-optical-power-budget-usuario.pdf) · [Estado](docs/implementation-status.md) · [Metodología de cálculo](docs/calculation-methodology.md) · [Decisión 0006: enlace bidireccional](docs/decisions/0006-bidirectional-power-link.md) · [Componentes ópticos](docs/optical-components.md) · [Accesibilidad](docs/accessibility.md) · [Pruebas](docs/testing.md) · [Despliegue](docs/deployment.md) · [Sistema de diseño](docs/design-system.md) · [Trazabilidad](docs/traceability.md) · [Bibliografía](docs/bibliography.md) · [Decisiones](docs/decisions/) · [Registro de cambios](CHANGELOG.md)

## Preguntas frecuentes de diseño

- **¿Se usa la potencia de salida del SFP del OLT?** Sí (desde la versión 1.1.0): se evalúa la potencia recibida en dBm en ambos sentidos con los valores de la UIT-T G.984.2 (o los de tu hoja de datos en modo personalizado). Ver [decisión 0006](docs/decisions/0006-bidirectional-power-link.md).
- **¿Por qué la cabecera no cumple contraste AA?** Conserva la paleta institucional SENA; es una excepción documentada en [accesibilidad](docs/accessibility.md).

## Créditos

Autor: Ing. Mauricio Alexander Vargas Rodríguez, MSc., MBA Esp. PM. — Instructor G14, área de telecomunicaciones. SENA · Centro de Electricidad, Electrónica y Telecomunicaciones (CEET) · Regional Distrito Capital · Grupo GICS. El diseño de cabecera, pie, modales e informe sigue el del analizador Vester del mismo autor.

## Licencia y alcance

El código se distribuye bajo **[Creative Commons Atribución-NoComercial-SinDerivadas 4.0 Internacional](LICENSE)** (CC BY-NC-ND 4.0): puede ejecutarse, estudiarse y compartirse **sin modificar**, con atribución y sin fines comerciales; la modificación, las obras derivadas y el uso comercial requieren el permiso previo y por escrito del autor. Las bibliotecas de terceros conservan sus licencias. Los documentos originales del proyecto (PDF del FTTH Handbook, DOCX y capturas de referencia) **no se redistribuyen** en este repositorio; `docs/originals.sha256` conserva sus huellas. Esta calculadora apoya la educación y la planificación preliminar: no certifica instalaciones ni sustituye mediciones de campo ni hojas de datos del fabricante.
