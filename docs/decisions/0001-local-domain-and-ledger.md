# ADR 0001 Libro de pérdidas local de una sola ruta

Estado: implementado; aceptación final de integración pendiente.

Se usan cálculos puros en TypeScript sobre registros validados. Las referencias del proyecto exigen una sola ruta, una dirección y una longitud de onda. Las pérdidas fijas repetidas por ubicación de la infografía PNG entran en conflicto con ese modelo, por lo que el PNG es solo una referencia visual. Los desgloses por mecanismo y por ubicación se derivan de los mismos datos.

React Hook Form gestiona el estado del editor, lo que evita una sincronización innecesaria con Zustand. El SVG comparte los totales por ubicación y la configuración del divisor en lugar de duplicar reglas de cálculo. La validación JSON estricta rechaza claves desconocidas, ID duplicados, números no finitos, versiones no admitidas, direcciones inconsistentes y entradas excesivas. Las cadenas de fuente son etiquetas de procedencia, no prueba de corrección.

Consecuencias: el uso sin conexión y las pruebas deterministas son sencillos; la calificación de equipos reales y las mediciones de campo siguen siendo responsabilidades externas. Un futuro catálogo de equipos requiere fuentes revisadas y específicas de cada producto, no inferencia automática a partir de nombres de clase.
