'use client';
import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Modal from '@/components/molecules/Modal';
import {
  emptyReportInfo,
  newMemberId,
  ReportInfoError,
  saveReportInfo,
  type ReportInfo,
  type ReportMember,
} from './report-info';

interface ReportInfoModalProps {
  open: boolean;
  info: ReportInfo;
  onOpenChange: (open: boolean) => void;
  onSave: (info: ReportInfo) => void;
}

function ReportInfoForm({
  info,
  onClose,
  onSave,
}: {
  info: ReportInfo;
  onClose: () => void;
  onSave: (info: ReportInfo) => void;
}) {
  const [draft, setDraft] = useState<ReportInfo>(info);
  const [errors, setErrors] = useState<string[]>([]);
  const change = (changes: Partial<ReportInfo>) =>
    setDraft((previous) => ({ ...previous, ...changes }));
  const changeMember = (id: string, changes: Partial<ReportMember>) =>
    setDraft((previous) => ({
      ...previous,
      members: previous.members.map((member) =>
        member.id === id ? { ...member, ...changes } : member,
      ),
    }));
  const submit = () => {
    try {
      onSave(saveReportInfo(draft));
      setErrors([]);
      onClose();
    } catch (error) {
      setErrors(
        error instanceof ReportInfoError
          ? error.messages
          : ['No se pudieron guardar los datos. Revisa la longitud de los campos.'],
      );
    }
  };
  return (
    <form
      id="report-info-form"
      className="report-form"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <label>
        Instructor(a) a cargo
        <input
          value={draft.instructor}
          maxLength={120}
          autoComplete="off"
          placeholder="Nombre completo del instructor o instructora"
          onChange={(e) => change({ instructor: e.target.value })}
        />
      </label>
      <label className="report-check">
        <input
          type="checkbox"
          checked={draft.sharedProgram}
          onChange={(e) => {
            const shared = e.target.checked;
            const first = draft.members.find((member) => member.program || member.ficha);
            change(
              shared
                ? {
                    sharedProgram: true,
                    program: draft.program || first?.program || '',
                    ficha: draft.ficha || first?.ficha || '',
                  }
                : { sharedProgram: false },
            );
          }}
        />
        Todos los aprendices pertenecen al mismo programa y a la misma ficha
      </label>
      {draft.sharedProgram && (
        <div className="report-form-row">
          <label>
            Programa de formación
            <input
              value={draft.program}
              maxLength={160}
              onChange={(e) => change({ program: e.target.value })}
            />
          </label>
          <label>
            N.º de ficha
            <input
              value={draft.ficha}
              maxLength={10}
              inputMode="numeric"
              aria-invalid={Boolean(draft.ficha) && !/^\d{4,10}$/.test(draft.ficha)}
              onChange={(e) => change({ ficha: e.target.value })}
            />
          </label>
        </div>
      )}
      <fieldset>
        <legend>Aprendices</legend>
        {draft.members.map((member, index) => (
          <div
            className={
              draft.sharedProgram ? 'report-learner' : 'report-learner report-learner-wide'
            }
            key={member.id}
          >
            <input
              aria-label={`Aprendiz ${index + 1}`}
              placeholder={`Nombre del aprendiz ${index + 1}`}
              value={member.name}
              maxLength={120}
              onChange={(e) => changeMember(member.id, { name: e.target.value })}
            />
            {!draft.sharedProgram && (
              <>
                <input
                  aria-label={`Programa del aprendiz ${index + 1}`}
                  placeholder="Programa de formación"
                  value={member.program}
                  maxLength={160}
                  onChange={(e) => changeMember(member.id, { program: e.target.value })}
                />
                <input
                  aria-label={`Ficha del aprendiz ${index + 1}`}
                  placeholder="Ficha"
                  value={member.ficha}
                  maxLength={20}
                  inputMode="numeric"
                  onChange={(e) => changeMember(member.id, { ficha: e.target.value })}
                />
              </>
            )}
            <button
              type="button"
              aria-label={`Quitar aprendiz ${index + 1}`}
              onClick={() =>
                setDraft((previous) => ({
                  ...previous,
                  members: previous.members.filter((item) => item.id !== member.id),
                }))
              }
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="report-add"
          disabled={draft.members.length >= 12}
          onClick={() =>
            change({
              members: [...draft.members, { id: newMemberId(), name: '', program: '', ficha: '' }],
            })
          }
        >
          <Plus size={15} /> Añadir aprendiz
        </button>
      </fieldset>
      <p className="report-form-note">
        Los datos se guardan solo en este navegador y se imprimen al inicio del informe.
      </p>
      {errors.length > 0 && (
        <ul role="alert" className="report-form-error">
          {errors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
      <button type="button" className="report-clear" onClick={() => setDraft(emptyReportInfo())}>
        Limpiar todos los campos
      </button>
    </form>
  );
}

export default function ReportInfoModal({
  open,
  info,
  onOpenChange,
  onSave,
}: ReportInfoModalProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Datos del informe"
      description="Instructor, programa, ficha y aprendices que aparecerán en el PDF"
      closeLabel="Cancelar"
      footer={
        <>
          <button
            type="button"
            className="modal-close modal-close-neutral"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </button>
          <button type="submit" form="report-info-form" className="modal-close">
            Guardar datos
          </button>
        </>
      }
    >
      {open && <ReportInfoForm info={info} onClose={() => onOpenChange(false)} onSave={onSave} />}
    </Modal>
  );
}
