'use client';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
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
      'El encabezado reúne el nombre de la aplicación, la versión y los botones Manual, Ayuda y Acerca de. El manual, que incluye el inicio rápido, se abre desde «Manual de uso» en la barra de pestañas.',
      'Bajo el encabezado están las pestañas (área de diseño, notas de aprendizaje, fuentes e inicio rápido) y la barra de herramientas. En el área de diseño, a la izquierda está la red y a la derecha los resultados en vivo.',
    ],
    images: [
      {
        file: '01-vista-general',
        alt: 'Pantalla principal con el encabezado, las pestañas, la barra de herramientas y el explorador de red',
        width: 1100,
        height: 760,
      },
    ],
  },
  {
    id: 'explorar-la-red',
    title: '3. Explorar la red',
    body: [
      'La FIG. 01 es una ilustración de un trayecto de la ODN (la red óptica de distribución): la OLT y el ODF en la central, la fibra alimentadora en postería, el cierre con splitter, la distribución, la NAP, la acometida y la ONT en la vivienda, con la calle, las aceras y el paso peatonal como entorno decorativo. No es un diagrama de topología: el mismo trayecto aparece como diagrama de bloques en la FIG. 02.',
      'Pasa el cursor sobre un equipo: aparece un recuadro centrado y una etiqueta con su nombre y su pérdida. Haz clic para fijar la sección y ver sus componentes y ecuaciones. La acometida (cable drop) es el cable aéreo que baja de la NAP a la vivienda.',
      'Reproducir ruta lanza dos pulsos: el descendente (1490 nm, OLT → ONU) y el ascendente (1310 nm, ONU → OLT); «Sentido: ambos / descendente / ascendente» elige cuál ver y la leyenda los distingue. Usa también Pausar, Detener, Reiniciar y el zoom (en el móvil, pellizca con dos dedos).',
    ],
    images: [
      {
        file: '03-explorador-de-red',
        alt: 'Escena de la red con el recuadro de hover sobre el cierre de empalme y las fórmulas',
        width: 736,
        height: 2177,
      },
    ],
  },
  {
    id: 'resultados',
    title: '4. Resultados en vivo',
    body: [
      'Con el ejemplo cargado la pérdida física total es 22,10 dB frente al límite de 28 dB. El margen restante es 2,90 dB y la reserva de ingeniería (3,00 dB) es un margen aparte, no una atenuación física.',
      'Debajo, la tarjeta «Enlace bidireccional» calcula la potencia recibida en dBm en cada sentido (1490 nm hacia abajo, 1310 nm hacia arriba) frente a la sensibilidad y la sobrecarga del receptor, y dice si el enlace funciona en ambos sentidos. Con «Modo de cálculo del enlace» eliges entre Conservador (mínimo garantizado), Nominal (potencia típica que tú introduces) y Medido (lecturas de un enlace existente): en este último se compara la pérdida medida (Tx − Rx) con la calculada y se indica si el nivel recibido cumple la sensibilidad y la sobrecarga. Una pérdida real mayor que la calculada suele indicar conectores sucios o curvaturas.',
    ],
    images: [
      {
        file: '04-resultados',
        alt: 'Tarjeta de resultados con la pérdida total y el margen',
        width: 300,
        height: 1681,
      },
      {
        file: '04b-enlace-bidireccional',
        alt: 'Tarjeta «Enlace bidireccional» con el modo de cálculo y la potencia recibida en cada sentido',
        width: 250,
        height: 980,
      },
      {
        file: '04c-diagrama-de-bloques',
        alt: 'Diagrama de bloques del enlace con los niveles de potencia descendente y ascendente',
        width: 1052,
        height: 586,
      },
    ],
  },
  {
    id: 'parametros',
    title: '5. Editar los parámetros',
    body: [
      'Elige el perfil óptico, el sentido y la reserva, y edita las fibras, los conectores, los empalmes y los splitters. Cada tarjeta muestra la pérdida de su sección en dB.',
      'Módulos SFP: cada extremo del enlace es un transceptor óptico enchufable (SFP, Small Form-factor Pluggable; SFP+ es la variante de 10 Gbit/s y no se usa en GPON). El módulo de la OLT transmite de forma continua a 1490 nm y recibe a 1310 nm en modo ráfaga con un receptor de alta sensibilidad y gran rango dinámico; el de la ONU/ONT transmite a 1310 nm en ráfaga y recibe a 1490 nm, y puede ir integrado en la ONT o ser un «stick» SFP enchufable. Es un módulo BiDi: el multiplexor por longitud de onda va dentro de él y usa una sola fibra. La clase (B+, C+ o D, UIT-T G.984.2) fija los límites; «C++» no es una clase de la UIT-T sino una etiqueta de fabricantes, y dos módulos de la misma clase pueden diferir en temperatura o rango dinámico. En la hoja de datos busca la potencia de transmisión mínima y máxima, la sensibilidad, la sobrecarga, la tasa de extinción, la longitud de onda, la clase, la temperatura, el DDM y el conector (SC/UPC o SC/APC; la UIT-T no exige uno, y en FTTH se usa generalmente APC).',
      'Las potencias de transmisión, la sensibilidad y la sobrecarga de la OLT y la ONU (en dBm) aparecen en «Potencias de los transceptores», agrupadas por módulo SFP de la OLT y de la ONU/ONT: B+ y C+ usan los valores de la UIT-T G.984.2 y solo el perfil personalizado los deja editar. Bajo los resultados, el diagrama de bloques del enlace muestra los equipos y, opcionalmente, un extensor de alcance informativo que no entra en el cálculo. El perfil D (UIT-T, informativo) también está disponible; «C++» no es una clase de la UIT-T y se introduce como «personalizado». En modo Nominal escribe la potencia típica de transmisión; en modo Medido escribe las lecturas (dBm) y la exactitud (≈3 dB leyendo el equipo, ≈0,5 dB con medidor calibrado). Recuerda: 32 dB (presupuesto) no es −32 dBm (sensibilidad). Para empezar de cero o volver al ejemplo usa los botones «Borrar datos» y «Cargar ejemplo» de la barra superior.',
    ],
    images: [
      {
        file: '05-parametros',
        alt: 'Formulario de parámetros de diseño',
        width: 1052,
        height: 3075,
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
      'Generar informe PDF abre una vista previa. Pulsa «Descargar PDF» para obtener el informe en tamaño carta con el encabezado institucional, el equipo de trabajo, el resumen, la sección «Enlace bidireccional (potencias)» (tablas del modo conservador, nominal o medido, módulos ópticos y diagrama de bloques), las tablas por mecanismo y ubicación, los registros del diseño, las ecuaciones, el alcance, la metodología y las fuentes y referencias.',
    ],
    images: [
      {
        file: '09-vista-previa-del-informe',
        alt: 'Vista previa del informe con el botón Descargar PDF',
        width: 1100,
        height: 760,
      },
      { file: '10-informe-pdf', alt: 'Primera página del PDF generado', width: 852, height: 609 },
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
        width: 1100,
        height: 760,
      },
      {
        file: '12-fuentes-y-metodologia',
        alt: 'Pestaña de fuentes y metodología',
        width: 1100,
        height: 760,
      },
    ],
  },
  {
    id: 'movil',
    title: '11. Uso en el móvil',
    body: [
      'En pantallas estrechas el menú del encabezado se pliega y los paneles se apilan en una sola columna. La red se ajusta al ancho de la pantalla: pellizca con dos dedos (o usa los botones de zoom) para acercarla y arrastra para moverla; con un dedo sobre la red la página sigue desplazándose.',
    ],
    images: [
      { file: '16-movil', alt: 'Aplicación en una pantalla de móvil', width: 780, height: 1688 },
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
    body: 'Selecciona un equipo en la red. Edita longitudes de fibra, pares de conectores, empalmes, pérdidas del splitter, perfil óptico y reserva de ingeniería.',
    links: [{ href: '#parameters', label: 'Editar parámetros' }],
  },
  {
    title: 'Comprueba y guarda una alternativa',
    body: 'Revisa pérdida total y margen restante frente a ambos límites del equipo. Guarda un escenario válido, edita el diseño y compáralo con la versión guardada.',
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
            <figure key={image.file}>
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
