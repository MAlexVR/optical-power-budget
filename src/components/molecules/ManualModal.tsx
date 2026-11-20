'use client';
import Image from 'next/image';
import { ArrowRight, Download } from 'lucide-react';
import Modal from './Modal';

interface ManualModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ManualImage {
  file: string;
  alt: string;
  width: number;
  height: number;
}

interface ManualStep {
  id: string;
  title: string;
  body: string[];
  images: ManualImage[];
}

const steps: ManualStep[] = [
  {
    id: 'vista-general',
    title: '2. Vista general',
    body: [
      'Abre «Área de diseño». Bajo el título «Presupuesto óptico GPON» encontrarás dos accesos: «Editar parámetros» lleva al formulario y «Ver resultados» al resumen del cálculo.',
      'En escritorio, la ruta queda a la izquierda y los resultados a la derecha. Si los paneles aparecen uno debajo del otro, usa esos mismos accesos para saltar al que necesites.',
    ],
    images: [
      {
        file: '01-vista-general',
        alt: 'Área de diseño con los accesos Editar parámetros y Ver resultados',
        width: 1200,
        height: 900,
      },
    ],
  },
  {
    id: 'explorar-la-red',
    title: '3. Explorar la red',
    body: [
      'En «Ruta de la OLT a la ONT», selecciona un equipo o una de las etapas bajo la ilustración. Debajo de la red verás los componentes de la etapa, la pérdida registrada y las ecuaciones.',
      'Pasa el cursor sobre un equipo para verlo sin cambiar tu selección. Para seguir la señal, usa «Reproducir ruta» y elige el sentido con el botón «Sentido». El diagrama de bloques está después de «Parámetros de la ruta» y también se abre desde «Enlace bidireccional».',
    ],
    images: [
      {
        file: '03-explorador-de-red',
        alt: 'Ruta óptica con el cierre de empalme seleccionado',
        width: 756,
        height: 529,
      },
    ],
  },
  {
    id: 'resultados',
    title: '4. Resultados en vivo',
    body: [
      'Pulsa «Ver resultados». Con «Cargar ejemplo», el perfil B+ admite 13–28 dB de pérdida y la ruta suma 22,10 dB a 1490 nm. La marca indica la pérdida total calculada; el tramo de color muestra el intervalo del perfil. La pérdida puede quedar por debajo del mínimo o por encima del máximo.',
      'Quedan 2,90 dB de margen después de separar 3,00 dB de reserva de ingeniería. La reserva no es una pérdida física.',
      'En «Enlace bidireccional», revisa la potencia recibida en dBm a 1490 nm (descendente) y a 1310 nm (ascendente). El modo conservador usa los límites de transmisión; el nominal usa la potencia típica que ingreses y el medido compara tus lecturas de Tx y Rx con el cálculo.',
      'En «Desglose de pérdidas», usa «Agrupar la pérdida» para ver los mismos datos por mecanismo o por ubicación. No sumes los dos desgloses.',
    ],
    images: [
      {
        file: '04-resultados',
        alt: 'Resultados del ejemplo: pérdida de 22,10 dB y perfil B+ de 13–28 dB',
        width: 380,
        height: 358,
      },
      {
        file: '04b-enlace-bidireccional',
        alt: 'Tarjeta «Enlace bidireccional» con el modo de cálculo y la potencia recibida en cada sentido',
        width: 330,
        height: 805,
      },
      {
        file: '04c-diagrama-de-bloques',
        alt: 'Diagrama de bloques del enlace con los niveles de potencia descendente y ascendente',
        width: 1152,
        height: 587,
      },
    ],
  },
  {
    id: 'parametros',
    title: '5. Editar los parámetros',
    body: [
      'Pulsa «Editar parámetros» para abrir «Parámetros de la ruta». Elige el perfil óptico, el sentido y la reserva. Debajo puedes editar las fibras, los pares de conectores, los empalmes y las etapas de división. Los resultados se actualizan al cambiar un campo.',
      'Prueba con el ejemplo: cambia «Cable feeder · longitud» de 8 a 13 km y vuelve a «Ver resultados». La pérdida aumenta de 22,10 a 23,85 dB. Para recuperar los valores iniciales, pulsa «Cargar ejemplo».',
      'En «Potencias de los transceptores», los perfiles B+, C+ y D usan los valores de la UIT-T G.984.2. Si tu módulo usa otros límites (por ejemplo, si el fabricante lo llama «C++»), elige el perfil personalizado y consulta su ficha técnica.',
    ],
    images: [
      {
        file: '05-parametros',
        alt: 'Inicio del formulario: perfil óptico, sentido y reserva de ingeniería',
        width: 1152,
        height: 346,
      },
    ],
  },
  {
    id: 'barra-de-herramientas',
    title: '6. Barra de herramientas',
    body: [
      'Escribe el nombre en el campo «Nombre del proyecto» (por ejemplo, «Red FTTH Barrio El Prado»). Los iconos sirven para guardar localmente, exportar JSON, importar JSON, abrir la biblioteca, registrar los datos del informe y generar el informe PDF; pasa el cursor o enfoca con el teclado para leer la descripción de cada uno.',
      'A la derecha, con texto visible: «Borrar datos» (rojo) vacía solo el borrador y conserva perfil, sentido, longitud de onda, límites y escenarios guardados; «Cargar ejemplo» (verde) restablece el diseño resuelto de 22,10 dB.',
    ],
    images: [
      {
        file: '06-barra-de-herramientas',
        alt: 'Barra de herramientas con el nombre del escenario y los iconos de acción',
        width: 1100,
        height: 60,
      },
    ],
  },
  {
    id: 'guardar-y-comparar',
    title: '7. Guardar y comparar',
    body: [
      'Con el nombre «Red FTTH Barrio El Prado» pulsa el icono de guardar y luego «Abrir biblioteca» para listar tus diseños. Cambia el feeder de 8 a 13 km y pulsa Comparar: la pérdida sube a 23,85 dB (Δ = +1,75 dB) y el margen baja 1,75 dB.',
    ],
    images: [
      {
        file: '07-guardar-y-comparar',
        alt: 'Lista de escenarios guardados y comparación con el diseño actual',
        width: 1052,
        height: 312,
      },
    ],
  },
  {
    id: 'datos-del-informe',
    title: '8. Datos del informe',
    body: [
      'Registra el instructor(a), el programa de formación, el número de ficha y hasta 12 aprendices. Por defecto todos comparten programa y ficha (casilla marcada).',
      'Si los aprendices pertenecen a programas o fichas distintos, desmarca la casilla y completa el programa y la ficha de cada uno. Los datos se guardan solo en este navegador; los nombres de las capturas son de ejemplo.',
    ],
    images: [
      {
        file: '08-datos-del-informe',
        alt: 'Ventana de datos del informe con programa y ficha compartidos',
        width: 1100,
        height: 760,
      },
      {
        file: '08b-datos-por-aprendiz',
        alt: 'Datos del informe con programa y ficha por cada aprendiz',
        width: 1100,
        height: 760,
      },
    ],
  },
  {
    id: 'informe-pdf',
    title: '9. Informe en PDF',
    body: [
      'Abre «Generar informe PDF» en la barra de herramientas. Revisa en la vista previa que el resumen muestre el intervalo del perfil, la pérdida total, la reserva y el margen restante.',
      'Pulsa «Descargar PDF» para guardar el informe en tamaño carta. Incluye los datos del equipo de trabajo si los registraste, las tablas del enlace y de pérdidas, las ecuaciones, el alcance, la metodología y las fuentes y referencias.',
    ],
    images: [
      {
        file: '09-vista-previa-del-informe',
        alt: 'Vista previa del informe con el botón Descargar PDF',
        width: 1200,
        height: 900,
      },
      { file: '10-informe-pdf', alt: 'Primera página del PDF generado', width: 816, height: 1056 },
    ],
  },
  {
    id: 'notas-y-fuentes',
    title: '10. Notas de aprendizaje y fuentes',
    body: [
      'Las notas explican cada mecanismo de pérdida, el enlace ascendente y descendente, los tres modos de cálculo, los módulos SFP y sus tipos, y por qué un EDFA no amplifica 1490 ni 1310 nm; el glosario define ODN, trayecto óptico, presupuesto de potencia, SFP, modo ráfaga, clases B+/C+/D, SC/UPC y SC/APC, EDFA y extensor de alcance, entre otros. La pestaña Fuentes y metodología lista las referencias (UIT-T G.984.x, G.983.1, G.988, G.Sup39, SFF-8472, FTTH Handbook y hojas de datos de fabricantes como fuentes secundarias) y los supuestos de cada valor por defecto.',
    ],
    images: [
      {
        file: '11-notas-de-aprendizaje',
        alt: 'Pestaña de notas de aprendizaje',
        width: 1200,
        height: 900,
      },
      {
        file: '12-fuentes-y-metodologia',
        alt: 'Pestaña de fuentes y metodología',
        width: 1200,
        height: 900,
      },
    ],
  },
  {
    id: 'movil',
    title: '11. Uso en el móvil',
    body: [
      'Los paneles se apilan en una columna. Bajo «Presupuesto óptico GPON», toca «Editar parámetros» o «Ver resultados» para ir directo a esa sección sin recorrer toda la pantalla.',
      'Toca una etapa para seleccionarla. Para acercar la ilustración, usa los botones de zoom o pellizca con dos dedos. Con el zoom ampliado puedes arrastrar la red para explorarla.',
    ],
    images: [
      {
        file: '16-movil',
        alt: 'Vista móvil con los accesos Editar parámetros y Ver resultados',
        width: 390,
        height: 844,
      },
    ],
  },
];

const quickStart = [
  {
    title: 'Elige por dónde empezar',
    body: 'Usa «Cargar ejemplo» (barra superior) para ver el diseño resuelto o «Borrar datos» para crear el tuyo. Borrar conserva tu perfil de equipo y biblioteca.',
    links: [{ href: '#input-actions', label: 'Ir a la barra de herramientas' }],
  },
  {
    title: 'Construye la ruta seleccionada',
    body: 'En el «Área de diseño», usa «Editar parámetros» para ajustar el perfil, la reserva y los componentes de la ruta.',
    links: [{ href: '#parameters', label: 'Editar parámetros' }],
  },
  {
    title: 'Comprueba y guarda una alternativa',
    body: 'En «Ver resultados», compara la pérdida total con el mínimo y el máximo del perfil. Revisa el margen tras la reserva y guarda el escenario si quieres compararlo después.',
    links: [
      { href: '#budget-results', label: 'Ver resultados' },
      { href: '#scenario-toolbar', label: 'Guardar / comparar' },
    ],
  },
];

export default function ManualModal({ open, onOpenChange }: ManualModalProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Manual de uso"
      description="Guía paso a paso con capturas y los datos de ejemplo de la aplicación"
      closeLabel="Cerrar manual"
      wide
    >
      <div>
        <a className="button" href="/manual/manual-optical-power-budget-usuario.pdf" download>
          <Download size={16} aria-hidden="true" />
          Descargar manual en PDF
        </a>
      </div>
      <nav className="manual-index" aria-label="Contenido del manual">
        <a href="#manual-inicio-rapido">1. Inicio rápido</a>
        {steps.map((step) => (
          <a key={step.id} href={`#manual-${step.id}`}>
            {step.title}
          </a>
        ))}
      </nav>
      <section id="manual-inicio-rapido" className="manual-step">
        <h3>1. Inicio rápido · 3 pasos</h3>
        <ol className="guide-steps">
          {quickStart.map((step) => (
            <li key={step.title}>
              <strong>{step.title}</strong>
              <p>{step.body}</p>
              {step.links.map((link) => (
                <a key={link.href} href={link.href} onClick={() => onOpenChange(false)}>
                  {link.label} <ArrowRight size={13} aria-hidden="true" />
                </a>
              ))}
            </li>
          ))}
        </ol>
        <p className="manual-scope">
          Planificación educativa, no conformidad GPON completa. Verifica equipos reales y
          mediciones de campo.
        </p>
      </section>
      {steps.map((step) => (
        <section key={step.id} id={`manual-${step.id}`} className="manual-step">
          <h3>{step.title}</h3>
          {step.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {step.images.map((image) => (
            <figure key={image.file} style={{ maxWidth: image.width }}>
              <Image
                src={`/manual/${image.file}.webp`}
                alt={image.alt}
                width={image.width}
                height={image.height}
                loading="lazy"
                unoptimized
              />
              <figcaption>{image.alt}</figcaption>
            </figure>
          ))}
        </section>
      ))}
    </Modal>
  );
}
