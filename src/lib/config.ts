import packageJson from '../../package.json';

/** Institutional and authorship data shared by the header, footer, modals and the PDF report. */
export const APP_CONFIG = {
  title: 'Optical Power Budget',
  tagline: 'Calculadora de presupuesto de potencia óptica · GPON / FTTH',
  version: packageJson.version,
  institution: 'SENA - Centro de Electricidad, Electrónica y Telecomunicaciones (CEET)',
  copyright: 'Servicio Nacional de Aprendizaje - SENA',
  center: 'Centro de Electricidad, Electrónica y Telecomunicaciones (CEET)',
  region: 'Regional Distrito Capital',
  sede: 'Bogotá D.C.',
  nombreInstructor: 'Mauricio Alexander Vargas Rodríguez',
  titulosInstructor: 'MSc., MBA Esp. PM.',
  cargoInstructor: 'Instructor G14 del área de telecomunicaciones',
  description:
    'Herramienta educativa para planificar y comprender el balance de pérdidas de una red GPON/FTTH aérea. Calcula localmente la atenuación física de una ruta (fibra, pares de conectores, empalmes de fusión y etapas de splitter), la compara con los límites del equipo y muestra el margen restante. Incluye un manual con capturas y un informe técnico en PDF con los datos del instructor y los aprendices. No reemplaza las mediciones de campo ni las hojas de datos del fabricante.',
  aboutText:
    'Herramienta educativa para planificar y comprender el balance de pérdidas de una red GPON/FTTH aérea: calcula localmente la atenuación física de una ruta, la compara con los límites del equipo y muestra el margen restante. Incluye un manual con capturas y un informe técnico en PDF con los datos del equipo de trabajo y las fuentes metodológicas.',
} as const;
