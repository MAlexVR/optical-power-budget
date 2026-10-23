'use client';
import { useRef, useState } from 'react';
import { CheckCircle2, Download, Loader2 } from 'lucide-react';
import Modal from '@/components/molecules/Modal';
import type { Calculation, Scenario } from '@/domain/optical-budget';
import Report from './Report';
import { exportReportPdf } from './pdf';
import type { ReportInfo } from './report-info';

interface ReportPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scenario: Scenario;
  result: Calculation;
  info: ReportInfo;
  generatedAt: Date;
  onEditInfo: () => void;
}

const slug = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase() || 'escenario';

export default function ReportPreviewModal({
  open,
  onOpenChange,
  scenario,
  result,
  info,
  generatedAt,
  onEditInfo,
}: ReportPreviewModalProps) {
  const first = useRef<HTMLDivElement>(null);
  const second = useRef<HTMLDivElement>(null);
  const third = useRef<HTMLDivElement>(null);
  const fourth = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');

  const download = async () => {
    setState('busy');
    try {
      await exportReportPdf([first.current, second.current, third.current, fourth.current], {
        date: generatedAt,
        fileName: `Informe_Presupuesto_Optico_${slug(scenario.name)}_${generatedAt
          .toISOString()
          .slice(0, 10)}.pdf`,
      });
      setState('done');
      window.setTimeout(() => setState('idle'), 3000);
    } catch {
      setState('error');
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Informe PDF"
      description="Vista previa del informe. Puedes descargarlo en formato PDF."
      closeLabel="Cerrar vista previa"
      wide
    >
      <div className="report-actions">
        <button type="button" className="report-edit" onClick={onEditInfo}>
          Datos del informe
        </button>
        <button
          type="button"
          className="report-download"
          disabled={state === 'busy' || !result.valid}
          onClick={() => void download()}
        >
          {state === 'busy' ? (
            <>
              <Loader2 size={16} className="spin" /> Generando…
            </>
          ) : state === 'done' ? (
            <>
              <CheckCircle2 size={16} /> ¡Descargado!
            </>
          ) : (
            <>
              <Download size={16} /> Descargar PDF
            </>
          )}
        </button>
      </div>
      {state === 'error' && (
        <p role="alert" className="report-form-error">
          Hubo un error al exportar el PDF. Inténtalo de nuevo.
        </p>
      )}
      {!result.valid && (
        <p role="status" className="report-warning">
          Completa los datos del diseño para poder descargar el informe.
        </p>
      )}
      <div
        className="report-viewport"
        tabIndex={0}
        role="region"
        aria-label="Vista previa del informe"
      >
        <Report
          scenario={scenario}
          result={result}
          info={info}
          generatedAt={generatedAt}
          firstRef={first}
          secondRef={second}
          thirdRef={third}
          fourthRef={fourth}
        />
      </div>
    </Modal>
  );
}
