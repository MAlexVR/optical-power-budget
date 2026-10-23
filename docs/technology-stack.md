# Pila tecnológica y estado de resolución

Los objetivos de los paquetes son exactos en `package.json`. **No son un grafo de dependencias instalado y bloqueado.** El DNS del registro está bloqueado; `pnpm install` no pudo resolver los paquetes y no se fabricó ningún archivo de bloqueo. El objetivo de Next.js más reciente verificado en el registro fue 16.4.2. Ejecute `pnpm versions` tras una instalación exitosa para informar las versiones y licencias reales, luego revise los avisos de seguridad y conserve el archivo de bloqueo real.

| Herramienta / biblioteca       | Objetivo del manifiesto |           Versión temporal de comprobación en caché | Propósito / licencia                                     |
| ------------------------------ | ----------------------: | --------------------------------------------------: | -------------------------------------------------------- |
| Node.js                        |                  ≥22.20 |                                             24.18.0 | Entorno de ejecución / MIT y avisos incluidos            |
| pnpm                           |                 10.29.3 | CLI 10.5.2 disponible; arnés en caché independiente | Gestor de paquetes / MIT                                 |
| Next.js                        |                  16.4.2 |                               16.3.0, SOLO TEMPORAL | App Router/exportación estática / MIT                    |
| React / React DOM              |                  19.2.4 |                                              19.2.4 | Interfaz / MIT                                           |
| TypeScript                     |                   5.9.3 |                                               5.9.3 | Contratos estrictos / Apache 2.0                         |
| Tailwind / integración PostCSS |                   4.3.2 |                                               4.3.2 | Estilos / MIT                                            |
| Radix Slot                     |                   1.3.0 |                                               1.3.0 | Composición al estilo shadcn / MIT                       |
| CVA / clsx / tailwind-merge    |   0.7.1 / 2.1.1 / 2.6.1 |                                               igual | Variantes de interfaz / Apache 2.0; MIT; MIT             |
| React Hook Form                |                  7.80.0 |                                              7.80.0 | Gestión del formulario / MIT                             |
| Zod                            |                   4.4.3 |                                               4.4.3 | Validación estricta / MIT                                |
| Lucide React                   |                 0.525.0 |                                             0.525.0 | Íconos / ISC                                             |
| Vitest                         |                   4.1.4 |                                               4.1.4 | Comprobaciones de dominio/almacenamiento/geometría / MIT |
| Testing Library React          |                  16.3.0 |                                       NO DISPONIBLE | Pruebas accesibles de componentes / MIT                  |
| jsdom                          |                  26.1.0 |                                              26.1.0 | Entorno de pruebas de almacenamiento / MIT               |
| Playwright                     |                  1.61.1 |                                              1.61.1 | Aceptación/captura en navegador / Apache 2.0             |
| ESLint / configuración de Next |         9.39.4 / 16.4.2 |                                     9.39.4 / 16.3.0 | Análisis estático / MIT                                  |
| Prettier                       |                   3.9.4 |                                               3.9.4 | Formato / MIT                                            |
| Service worker nativo          |     código del proyecto |                             no probado en navegador | Estructura sin conexión y actualizaciones explícitas     |
| Anatomy                        |     upstream solicitado |                                        no instalado | Guía de diseño SVG / upstream MIT                        |

Los paquetes temporales se copiaron desde la caché existente de pnpm a un arnés externo en `/tmp`; no se instalaron con pnpm en este proyecto. La versión anterior de Next en caché **no** debe desplegarse: no cumple el criterio solicitado de seguridad/estable actual. Las comprobaciones del arnés no prueban que el objetivo 16.4.2 compile. No se debe derivar un archivo de bloqueo falso a partir de directorios de paquetes copiados.

No se añade Zustand, Recharts, Three.js ni dependencia de PDF: bastan la gestión compartida del formulario, las barras de pérdida etiquetadas y el SVG nativo; el diálogo de impresión del navegador ofrece salida PDF opcional sin una dependencia grande de generación de documentos. RHF y el esquema del dominio se conectan en los límites de `calculate`/importación sin un paquete de resolver. Cualquier herramienta opcional nueva debe justificarse con una necesidad concreta.

Las licencias de las dependencias de terceros deben volver a comprobarse con el archivo de bloqueo real, incluidos los avisos transitivos. El código fuente del proyecto es `UNLICENSED` hasta que el propietario elija una licencia; no se implica ninguna concesión de distribución del material de referencia original. El código del Button sigue las convenciones documentadas de shadcn/Radix; no fue posible instalar la CLI y no se afirma que el andamiaje haya sido generado.

## Tipografía

La fuente Sora se aloja localmente (`public/fonts`, subconjuntos WOFF2 de `@fontsource-variable/sora`) y se conecta mediante `@font-face` en `src/app/globals.css` con las variables `--font-sans` y `--font-formula`; se eliminó Georgia. Véase `public/fonts/README.md`.

## Informe PDF

- `jspdf` 2.5.2 y `html-to-image` 1.11.13 generan el PDF en el navegador (carta, secciones capturadas y repartidas por páginas sin cortar títulos, tablas ni listas).
- Fuente del PDF: Noto Sans (`public/fonts/NotoSans-Regular.ttf`, licencia SIL OFL 1.1), cargada solo al exportar.
- Logos: `public/assets/logos/logo-sena.png` (encabezado del PDF).
