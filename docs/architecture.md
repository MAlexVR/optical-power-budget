# Arquitectura

Una carcasa estática de Next.js App Router contiene una calculadora cliente; todo el trabajo matemático y el almacenamiento permanecen en el dispositivo. No hay backend, cuentas, telemetría ni base de datos remota. La interfaz está disponible únicamente en español, sin selector de idioma, y el sitio incluye una cabecera con diálogos nativos `<dialog>` de Ayuda y Acerca de, y un pie de página institucional.

```mermaid
flowchart TD
  Page[App Router page and layout] --> Workspace[Responsive template]
  Workspace --> Calculator[Calculator organism and RHF state]
  Calculator --> Domain[Pure domain and Zod schema]
  Calculator --> Scene[Interactive SVG organism]
  Calculator --> Library[Validated local scenarios]
  Calculator --> Sources[Reference catalogue]
  Domain --> Results[Mechanism and location projections]
  Library --> LocalStorage[Browser localStorage]
```

```mermaid
flowchart LR
  Input[Number controls or validated JSON] --> Validation[Zod boundary]
  Validation --> Ledger[Single physical loss ledger]
  Ledger --> Result[Total margin and classification]
  Ledger --> SVG[Location selection and readouts]
  Result --> Display[Results and comparison]
  Validation -->|rejected| Unchanged[No persisted or imported state change]
```

## Límites

- `src/domain/optical-budget`: cálculos puros, procedencia y esquema seguro, independientes de React/SVG/Tailwind.
- `src/features/ftth-visualization`: proyección isométrica común, sólidos reutilizables, geometría de ruta continua y selección. Los extremos exactos de los segmentos están probados. La geometría en pantalla es explicativa, no un mapa topográfico ni una simulación de campo. La etiqueta flotante de la escena es una píldora SVG personalizada centrada sobre la etapa señalada (se eliminaron las etiquetas nativas `<title>`).
- `src/features/optical-budget`: React Hook Form y composición. Sin Zustand: un único propietario común ya sincroniza la escena y el formulario.
- `src/features/scenarios`: almacenamiento local acotado y descargas JSON. Las importaciones se validan con el esquema antes de reiniciar el estado del formulario; las cadenas se muestran como texto, nunca como HTML/SVG ejecutable.
- `src/features/references`: contenido bibliográfico técnico compartido.

El Atomic Design se aplica solo a la interfaz visual reutilizable: átomo de métrica; molécula de campo con unidad; organismos de calculadora, escena y resultados; plantilla de espacio de trabajo; página del App Router. `components/ui/button.tsx` sigue el patrón del botón de shadcn con Radix Slot y CVA; no se crea un envoltorio de átomo duplicado. La CLI de shadcn no pudo ejecutarse aquí, por lo que no se afirma una instalación generada por la CLI.

## Límite sin conexión

Se genera un service worker basado en estándares **después de la exportación estática**, con un caché con hash de contenido y una lista exacta de recursos permitidos del mismo origen. Precachea la carcasa y los fragmentos exportados, usa navegación con prioridad de red y respaldo sin conexión, y elimina solo los cachés que llevan el prefijo de esta aplicación. Las actualizaciones requieren una acción del usuario; ningún diseño sin guardar se descarta automáticamente. La instalación y la aceptación sin conexión siguen sin verificarse en este entorno aislado.
