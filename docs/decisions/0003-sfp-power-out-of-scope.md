# 0003 · La potencia de salida del SFP del OLT no es una entrada

**Estado:** reemplazada por [0006](0006-bidirectional-power-link.md) · 2026-10-30 (aceptada el 2026-10-23)

## Contexto

Se preguntó si la potencia de lanzamiento del SFP/transceptor del OLT debe entrar en el cálculo.

## Decisión

No se ingresa. El presupuesto B proviene de la ventana de pérdida del perfil (B+ 13–28 dB, C+ 17–32 dB, ITU-T G.984.2) o de límites personalizados. Esa ventana ya contiene la potencia: el máximo queda acotado por la potencia mínima de lanzamiento menos la sensibilidad del receptor, y el mínimo por la potencia máxima menos la sobrecarga. Sumarla otra vez contaría dos veces.

## Consecuencias

- Se comprueban mínimo y máximo, no solo margen ≥ 0.
- Quien tenga la hoja de datos de un transceptor concreto debe ingresar límites personalizados (`Bmax = Ptx_min − Rx_sens`, `Bmin = Ptx_max − Rx_overload`).
- Mostrar la potencia recibida en dBm exigiría nuevos campos opcionales en el esquema del escenario (cambio de contrato). Queda como mejora futura, no implementada.
