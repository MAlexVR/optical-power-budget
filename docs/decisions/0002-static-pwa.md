# ADR 0002 Exportación estática y service worker nativo

Estado: implementado, pero la compilación de producción, la instalación y el comportamiento sin conexión no están verificados.

Se usan la exportación estática de Next.js y las API estándar de service worker del navegador. El cálculo principal no requiere backend. No se pudo descargar Serwist; añadir un paquete/versión sin verificar no mejoraría la fiabilidad. El pequeño script de compilación genera una lista de recursos permitidos y una caché con hash de contenido a partir de la exportación real, en lugar de codificar de forma fija los nombres de los fragmentos. Es código mantenido por el proyecto, no una afirmación de integración PWA de terceros.

Consecuencias: basta con alojamiento estático; toda instalación debe usar HTTPS (localhost es una excepción de desarrollo). Las actualizaciones son explícitas y las cachés tienen espacio de nombres de la aplicación. Ejecute pruebas E2E del ciclo sin conexión y de actualización sobre una aplicación compilada real antes de publicar. Si el mantenimiento de este service worker se vuelve desproporcionado, adopte una integración estable y revisada de Serwist después de resolver las dependencias y comprobar la compatibilidad.
