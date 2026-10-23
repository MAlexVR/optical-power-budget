# Accesibilidad

Objetivo: WCAG 2.2 nivel AA. Se verifica con axe-core en Playwright ([e2e/a11y.spec.ts](../e2e/a11y.spec.ts)) sobre el área de diseño, las pestañas de aprendizaje y fuentes, y los diálogos Manual, Ayuda, Acerca de, Datos del informe y Vista previa.

## Qué se garantiza

- Diálogos nativos `<dialog>`: trampa de foco, Escape, fondo inerte y retorno del foco al botón que los abrió.
- Regiones con desplazamiento enfocables por teclado y con nombre accesible (cuerpo de los diálogos y vista previa del informe).
- Botones solo con icono con nombre accesible y descripción visible al pasar el cursor o enfocar.
- Escena SVG operable por teclado, movimiento reducido respetado y valores siempre disponibles como texto.
- Sin desbordamiento horizontal en 390, 820, 1024 y 1440 px.

## Excepción documentada: cabecera y pie

La cabecera y el pie usan los colores institucionales SENA (`#39a900` con texto blanco). La relación de contraste es ≈3,1:1: cumple AA solo para texto grande (≥18,7 px en negrita). Decisión de criterio técnico:

1. La identidad institucional fue un requisito explícito del propietario (misma paleta que el analizador Vester).
2. El título del encabezado (20 px, negrita) cumple como texto grande; el subtítulo y los botones secundarios no.
3. Ninguna información exclusiva vive en esas franjas: el contenido accesible equivalente está en el área de diseño.
4. La prueba excluye únicamente `.site-header` y `.site-footer`; todo lo demás debe pasar.

Alternativa si se exige AA estricto: usar `--sena-green-dark` (`#007832`, ≈5,9:1) como fondo.

Pendiente de revisión humana: lector de pantalla (NVDA/VoiceOver) y zoom del 200 % en dispositivos reales.
