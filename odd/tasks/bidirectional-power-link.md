# Enlace bidireccional con potencias (dBm)

Objetivo: añadir potencia de transmisión/sensibilidad/sobrecarga de OLT y ONU, cálculo descendente (1490 nm) y ascendente (1310 nm) sobre los mismos registros, diagrama de bloques, animación bidireccional, aclaraciones pedagógicas e informe PDF, contrastado con fuentes primarias.
Rama: feat/bidirectional-power-link · Entrega: commits locales por unidad, sin push · Runner: Vitest + Playwright (Chromium).

## Specs

- S1: «para el cálculo de atenuación, que se calcule la atenuación real» → cada sentido usa la atenuación por longitud de onda de la fibra (1490 nm descendente, 1310 nm ascendente) sobre los mismos registros.
- S2: «incluirle el valor de las potencias transmitidas por cada uno de los equipos dentro del cálculo del enlace … Tanto hacia la ONT … como lo que recibe, para la parte de upstream, que es la de 1310 nm, y downstream, que es la de 1490 nm» → potencia Tx mín/máx, sensibilidad y sobrecarga (dBm) de OLT y ONU.
- S3: «Eso no solamente que lo indiquemos ahí, sino que se tenga en cuenta en el enlace» → el estado del enlace depende de la potencia recibida en cada sentido (sensibilidad y sobrecarga) y de la reserva.
- S4: «Validación bidireccional» → determinar si el enlace funciona en ambos sentidos.
- S5: «aclarar … las pérdidas por conexión son por cada enfrentador … 0,5 dB de atenuación por cada conexión» → nota pedagógica: 0,5 dB por par acoplado, no por conector. «Va incluido … en el módulo B+ a la salida del puerto de la OLT» → contrastar con G.984.1/G.983.1 (el conector del equipo queda dentro de la potencia especificada).
- S6: «En la animación de la red sería bueno tener en cuenta lo que él comenta upstream y downstream».
- S7: «diagrama de bloques como el que él puso en su tablero» incluido el EDFA («olvidé agregar en el diagrama de la red el edfa»): un EDFA de banda C no amplifica 1490/1310 nm (G.Sup39; G.984.6) → se dibuja como extensor de alcance opcional e informativo.
- S8: «Actualiza el informe con estas mejoras» → sección del informe PDF con potencias, diagrama y notas, y fuentes primarias.
- S9: valores por defecto B+/C+ de ITU-T G.984.2 (08/2019) Tablas A.1 y V.1; compatibilidad con escenarios v1 ya guardados.

## Tasks

- [ ] T1 Dominio: esquema `power` opcional, `calculateLink`, perfil de niveles (S1-S4, S9) · inline
- [ ] T2 UI: panel de potencias, resultados bidireccionales, notas de conexión (S2-S5) · writer
- [ ] T3 Diagrama de bloques + animación bidireccional + extensor (S6-S7) · writer
- [ ] T4 Informe PDF, fuentes, glosario (S8) · writer
- [ ] T5 Documentación: ADR 0006, metodología, bibliografía, manual, README, CHANGELOG, AGENTS (S1-S9) · inline

## Log

- L1 (2026-10-30): audio de un compañero (transcripción pegada), foto del tablero (SFP B+: Tx 1490 1,5–5 dBm; Rx 1310 −8…−28; ONT Tx 1310 0,5–5; Rx 1490 −8…−28; 6 pares de conectores 0,5 dB, 4 fusiones, 4,3 km × 0,35 dB/km, splitters 10,5 y 13,8 dB, total 29,202 dB, Pot(down)=1,5−29,202, Pot(up)=0,5−29,202) y petición de analizar con fuentes primarias, diagrama de bloques, animación y actualizar el informe.
- L2 (2026-10-30): «olvidé agregar en el diagrama de la red el edfa que mi compañero propone».
- L3 (investigación, fuentes primarias): B+ OLT Tx +1,5…+5 dBm; ONU Tx +0,5…+5; OLT Rx −28/−8; ONU Rx −27/−8; penalización de camino 0,5/0,5 dB; ODN 13–28 dB (G.984.2 Anexo A, Tablas A.1–A.2, p. 27). C+ (Apéndice V, no normativo): OLT Tx +3…+7; OLT Rx −32/−12; ONU Rx −30/−8; penalización 1/0,5; ODN 17–32 dB. El tablero usa −28 para el ONU (el estándar B+ da −27) y 29,2 dB > 28 dB: falla B+ en ambos sentidos. Conector 0,5 dB por par acoplado (FTTH Handbook 9.ª ed., p. 62); el conector del equipo queda del lado del equipo de S/R (G.984.1 Fig. 2; G.983.1 8.2.6.3/8.2.8.1). EDFA: banda C 1530–1565 nm (G.Sup39 §5.2); extensión GPON = OA/SOA u OEO a mitad de tramo (G.984.6 Fig. 2).
