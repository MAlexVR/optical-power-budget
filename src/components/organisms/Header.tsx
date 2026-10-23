'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { BookOpen, CircleHelp, Info, Menu, X } from 'lucide-react';
import HelpModal from '@/components/molecules/HelpModal';
import AboutModal from '@/components/molecules/AboutModal';
import ManualModal from '@/components/molecules/ManualModal';
import { APP_NAME, APP_VERSION_LABEL } from '@/lib/version';
import { APP_CONFIG } from '@/lib/config';

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  useEffect(() => {
    const show = () => setManualOpen(true);
    window.addEventListener('open-manual', show);
    return () => window.removeEventListener('open-manual', show);
  }, []);
  const open = (setter: (value: boolean) => void) => () => {
    setter(true);
    setMenuOpen(false);
  };
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <div className="site-brand">
          <Link href="/" className="site-logo" aria-label={`${APP_NAME} · inicio`}>
            <Image
              src="/assets/logos/escudo-semilleros.svg"
              alt="Escudo Semilleros SENA"
              width={50}
              height={50}
              priority
            />
          </Link>
          <span className="site-divider" aria-hidden="true" />
          <div className="site-title">
            <p className="site-name">{APP_NAME}</p>
            <p className="site-subtitle">{APP_CONFIG.tagline} · SENA</p>
          </div>
        </div>
        <div className="site-actions">
          <span className="site-version">{APP_VERSION_LABEL}</span>
          <button type="button" onClick={open(setManualOpen)}>
            <BookOpen size={18} aria-hidden="true" />
            <span>Manual</span>
          </button>
          <button type="button" onClick={open(setHelpOpen)}>
            <CircleHelp size={18} aria-hidden="true" />
            <span>Ayuda</span>
          </button>
          <button type="button" onClick={open(setAboutOpen)}>
            <Info size={18} aria-hidden="true" />
            <span>Acerca de</span>
          </button>
        </div>
        <button
          type="button"
          className="site-menu-toggle"
          aria-label="Menú"
          aria-expanded={menuOpen}
          aria-controls="site-mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {menuOpen && (
        <div className="site-mobile-menu" id="site-mobile-menu">
          <button type="button" onClick={open(setManualOpen)}>
            <BookOpen size={18} aria-hidden="true" /> Manual
          </button>
          <button type="button" onClick={open(setHelpOpen)}>
            <CircleHelp size={18} aria-hidden="true" /> Ayuda
          </button>
          <button type="button" onClick={open(setAboutOpen)}>
            <Info size={18} aria-hidden="true" /> Acerca de
          </button>
          <p>
            {APP_NAME} <span className="site-version">{APP_VERSION_LABEL}</span>
          </p>
        </div>
      )}
      <HelpModal open={helpOpen} onOpenChange={setHelpOpen} />
      <ManualModal open={manualOpen} onOpenChange={setManualOpen} />
      <AboutModal open={aboutOpen} onOpenChange={setAboutOpen} />
    </header>
  );
}
