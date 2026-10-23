# 0005 · Licencia de uso sin modificaciones

**Estado:** aceptada · 2026-10-23

## Contexto

El autor quiere que el código pueda usarse y estudiarse, pero que **no se modifique sin su consentimiento**.

## Alternativas consideradas

| Opción                                        | A favor                                                                                             | En contra                                                                                               |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| «Todos los derechos reservados» (nada)        | Máxima protección                                                                                   | Nadie puede ejecutar ni redistribuir copias; no comunica qué se permite.                                |
| CC BY-NC-ND 4.0                               | Texto estándar y conocido; sin obras derivadas; sin uso comercial                                   | Creative Commons no lo recomienda para software; permite modificar en privado y no habla de «ejecutar». |
| **Licencia propia de uso sin modificaciones** | Describe exactamente lo deseado: ejecutar, estudiar y compartir íntegro; modificar solo con permiso | Texto no estándar: conviene revisión legal.                                                             |

## Decisión

Licencia propia en `LICENSE` (en español, con resumen en inglés): uso educativo y personal, estudio del código y redistribución **sin modificar** y sin fines comerciales; todo lo demás, con consentimiento previo y por escrito. `package.json` declara `SEE LICENSE IN LICENSE`.

## Consecuencias y recomendaciones

- GitHub no reconoce la licencia como estándar (aparecerá como «Other»).
- Una bifurcación (fork) dentro de GitHub es técnicamente posible con repositorios públicos; la licencia prohíbe las modificaciones, no el fork sin cambios.
- Revisar con asesoría legal y confirmar la política de propiedad intelectual del SENA: según el vínculo del autor, los derechos patrimoniales pueden corresponder a la entidad.
- Los logotipos institucionales no están cubiertos por esta licencia.
