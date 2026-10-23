# 0005 · Licencia CC BY-NC-ND 4.0

**Estado:** aceptada · 2026-10-23

## Contexto

El autor quiere que el código pueda usarse y estudiarse, pero **no modificarse ni usarse comercialmente sin su consentimiento**.

## Alternativas consideradas

| Opción                                               | Ventajas                                                                                      | Inconvenientes                                                                                                                       |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| MIT, Apache-2.0, BSD, GPL/AGPL, MPL (código abierto) | Estándar y conocidas                                                                          | Todas permiten expresamente modificar y el uso comercial: ninguna cumple la condición.                                               |
| «Todos los derechos reservados» (sin licencia)       | Máxima protección                                                                             | Nadie puede ejecutar ni redistribuir copias; no comunica lo permitido.                                                               |
| Texto propio sin modificaciones (borrador previo)    | Describe exactamente lo deseado                                                               | No estándar: GitHub y SPDX no lo reconocen y requiere revisión legal.                                                                |
| **CC BY-NC-ND 4.0**                                  | Texto estándar y reconocido (SPDX `CC-BY-NC-ND-4.0`); atribución; sin derivadas; no comercial | No es código abierto (OSI); Creative Commons no recomienda sus licencias para software (se usa como el ajuste estándar más cercano). |

## Decisión

`LICENSE` contiene el texto legal oficial de Creative Commons Atribución-NoComercial-SinDerivadas 4.0 Internacional (en inglés, que es el texto jurídicamente vinculante), precedido de un aviso breve. `package.json` declara `CC-BY-NC-ND-4.0`. El permiso escrito del autor levanta las restricciones caso por caso.

## Consecuencias

- GitHub muestra la licencia como CC BY-NC-ND 4.0.
- La modificación privada no está restringida por la licencia; compartir material adaptado sí.
- Las bibliotecas de terceros y la fuente Sora conservan sus licencias.
- Creative Commons desaconseja sus licencias para software: conviene que un abogado confirme que encaja con el uso previsto.
