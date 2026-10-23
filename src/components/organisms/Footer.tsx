import Image from 'next/image';
import { APP_CONFIG } from '@/lib/config';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-logos">
          <Image
            src="/assets/logos/logo-centro-formacion-white.svg"
            alt="CEET"
            width={140}
            height={56}
          />
          <span className="site-divider" aria-hidden="true" />
          <Image
            src="/assets/logos/logo-grupo-investigacion.svg"
            alt="GICS"
            width={140}
            height={56}
            className="site-footer-gics"
          />
        </div>
        <div className="site-footer-text">
          <p>
            © {year} {APP_CONFIG.copyright}
          </p>
          <p>
            Centro de Electricidad, Electrónica y Telecomunicaciones (CEET) · Regional Distrito
            Capital
          </p>
        </div>
      </div>
    </footer>
  );
}
