# Informe de verificación

Resultados observados el 2026-10-30 para la versión 1.1.1. No se declara ninguna prueba que no se haya ejecutado.

## Pruebas automatizadas

| Capa             | Herramienta                      | Qué cubre                                                                                                                                    |
| ---------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Dominio          | Vitest                           | Cuatro mecanismos, mínimo/máximo, reserva, importación validada, ejemplo de aula (22,10 dB y 2,90 dB), escenarios locales.                   |
| Componentes      | Vitest + Testing Library (jsdom) | Barra de herramientas, nombre del proyecto, botones con texto, modales (con `<dialog>` emulado), manual, informe, validación de fichas, PDF. |
| Escena SVG       | Vitest                           | Sólidos con secciones circulares, cubiertas de la casa, contornos medidos, salidas del cierre, tarjetas de etapa.                            |
| E2E (producción) | Playwright                       | Flujos de cálculo, comparación, importación segura, hover, teclado, descarga del PDF, manual, capturas responsivas y accesibilidad (axe).    |
| PWA (producción) | Playwright + CDP                 | Control por service worker, instalabilidad, recarga sin conexión, manual y PDF sin conexión.                                                 |

## Cómo ejecutarlas

```bash
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test
pnpm build && PORT=3000 pnpm start &            # servidor estático de producción
E2E_BASE_URL=http://127.0.0.1:3000 pnpm test:e2e # sin reintentos contra producción
PORT=3000 pnpm test:pwa
pnpm audit --prod
```

`pnpm test:e2e` sin variables inicia `pnpm dev` y permite un reintento: el servidor de desarrollo de Next puede recargar una vez una página fría mientras compila. Con `CHROME=/ruta/al/binario` se usa un Chromium concreto.

## Resultados

- `vitest run`: 182 pruebas superadas.
- E2E sobre la compilación de producción: 58 superadas, incluidos siete tamaños de pantalla (320, 360, 390, 844×390, 820, 1024 y 1440 px) y una prueba táctil de pellizco y desplazamiento, los diálogos Manual, Ayuda, Acerca de, Datos del informe y Vista previa, y las comprobaciones de accesibilidad.
- PWA: 3 superadas (instalabilidad sin errores de Chromium, recarga sin conexión, manual y PDF sin conexión).
- Accesibilidad: sin violaciones WCAG 2.2 AA detectadas por axe-core, salvo la excepción de contraste de la cabecera y el pie ([accessibility.md](accessibility.md)).

## Límites de la evidencia

- Las pruebas de navegador usan Chromium; no se probó Firefox ni Safari.
- axe-core detecta una parte de los problemas de accesibilidad; no sustituye una revisión con lector de pantalla.
- La escena es un recorrido conceptual: no simula el campo óptico real y los valores por defecto son supuestos ilustrativos.

## Disciplina de pruebas

Antes de corregir un comportamiento se observa el fallo de una prueba determinista cuando es posible; las pruebas validan efectos observables a través de la interfaz pública y no leen el historial de Git.
