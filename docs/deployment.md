# Ejecución local y despliegue estático

La publicación está **bloqueada** hasta que se completen la resolución de dependencias, el archivo de bloqueo, la compilación y las comprobaciones en navegador. No se autorizó ni se realizó ningún despliegue ni ejecución remota.

En una máquina con acceso a la red, Node 24 y pnpm 10.29.3:

```bash
pnpm install
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
pnpm test:pwa
pnpm audit --prod
pnpm versions
pnpm start
```

Revise y conserve el `pnpm-lock.yaml` generado; repita la instalación con `pnpm install --frozen-lockfile`. El Next objetivo actual es 16.4.2, verificado contra el registro, pero no descargado en este entorno. No despliegue el arnés temporal en caché 16.3.0.

`pnpm dev` ejecuta el servidor de desarrollo de Next. `pnpm start` sirve la exportación `out/` generada, no `next start` (incompatible con la exportación estática). Aloje `out/` en una plataforma estática HTTPS elegida solo después de una autorización explícita de publicación. El servidor estático local incluido se enlaza a loopback; es una vista previa de desarrollo, no un servidor de producción para internet. Asegure los tipos MIME correctos de JavaScript/CSS/webmanifest y la revalidación de `/sw.js`.

Tras una compilación de producción satisfactoria, visite el sitio una vez en línea, espere la activación del service worker, instale donde sea posible y pruebe la recarga sin conexión y una edición matemática. Compruebe una actualización mientras hay un escenario sin guardar: la aplicación ofrece la activación en lugar de forzarla. Se proporcionan iconos de manifiesto en SVG y PNG; la instalación sigue sin verificarse. La compatibilidad varía entre navegadores, especialmente los avisos de instalación en iOS. No se afirma certificación multiplataforma.

Las fuentes Sora se sirven desde el propio sitio (archivos woff2 en `public/fonts`, declarados con `@font-face` en `src/app/globals.css`), por lo que no se requieren solicitudes de fuentes externas.

El flujo de trabajo de calidad exige intencionadamente un archivo de bloqueo real y usa resolución congelada. No se ha ejecutado de forma remota; no se afirma ninguna insignia de CI, cobertura ni aprobación. Las etiquetas de las acciones deberían fijarse a SHA de commits revisados antes de adoptar el flujo de trabajo en un repositorio sensible en seguridad.

## Manifiesto generado con exportación estática

La ruta de metadatos generada `src/app/manifest.ts` exporta explícitamente `dynamic = 'force-static'`. Sin esa declaración, el servidor de desarrollo de Next 16.4.2 observado devolvía 500 para `/manifest.webmanifest` con `output: 'export'`, aunque `/` devolvía 200. La corrección conserva el cuerpo del manifiesto y la estrategia de despliegue estático; consulte [rutas de tipo route handler estáticas en Next.js](https://nextjs.org/docs/app/guides/static-exports#route-handlers).

Comprobaciones de regresión: la prueba de configuración de la ruta falló antes de la declaración y pasó después; la suite completa de 48 pruebas de Vitest, TypeScript y ESLint se superaron. Ahora una prueba HTTP de Playwright exige el estado 200 y los metadatos originales del manifiesto, pero la verificación real por HTTP/E2E sigue pendiente porque el agente no puede conectarse al servidor en ejecución (`EPERM`). Actualice el navegador tras el cambio en el código fuente, o reinicie el servidor de desarrollo si persiste el error de la ruta. Que el puerto 3000 esté ocupado solo cambia la URL de desarrollo (p. ej., 3001); no causa el error de configuración del manifiesto. Se conservan los cambios generados por Next en la configuración de TypeScript.
