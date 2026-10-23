'use client';
import Image from 'next/image';
import Modal from './Modal';
import { APP_CONFIG } from '@/lib/config';

interface AboutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Layout follows the institutional "Acerca de" dialog of the Vester analyser. */
export default function AboutModal({ open, onOpenChange }: AboutModalProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Acerca de"
      description="Información del sistema"
      closeLabel="Cerrar"
    >
      <div className="about">
        <Image
          src="/assets/logos/escudo-semilleros.svg"
          alt="Escudo Semilleros SENA"
          width={80}
          height={80}
          className="about-logo"
        />
        <div>
          <h3>{APP_CONFIG.title}</h3>
          <p className="about-tagline">{APP_CONFIG.tagline}</p>
          <p className="about-version">Versión {APP_CONFIG.version}</p>
        </div>
        <dl className="about-facts">
          <div>
            <dt>Entidad</dt>
            <dd>SENA</dd>
          </div>
          <div>
            <dt>Centro</dt>
            <dd title={APP_CONFIG.center}>CEET</dd>
          </div>
          <div>
            <dt>Regional</dt>
            <dd>{APP_CONFIG.sede}</dd>
          </div>
        </dl>
        <p className="about-text">{APP_CONFIG.aboutText}</p>
        <div className="about-author">
          <p className="about-author-label">Autor:</p>
          <p>
            Ing. {APP_CONFIG.nombreInstructor}, {APP_CONFIG.titulosInstructor}
            <br />
            {APP_CONFIG.cargoInstructor}
          </p>
        </div>
        <div className="about-foot">
          <span className="about-gics-chip">
            <Image
              src="/assets/logos/logo-grupo-investigacion.svg"
              alt="GICS"
              width={100}
              height={40}
              className="about-gics"
            />
          </span>
          <p className="about-copy">
            © {new Date().getFullYear()} SENA — Servicio Nacional de Aprendizaje.
            <br />
            Todos los derechos reservados.
          </p>
        </div>
      </div>
    </Modal>
  );
}
