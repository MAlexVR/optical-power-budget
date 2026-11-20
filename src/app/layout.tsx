import type { Metadata, Viewport } from 'next';
import Header from '@/components/organisms/Header';
import Footer from '@/components/organisms/Footer';
import './globals.css';
export const metadata: Metadata = {
  title: 'Optical Power Budget | Calculadora GPON / FTTH',
  description:
    'Calculadora de presupuesto de potencia óptica GPON/FTTH. Calcula, comprende y compara pérdidas ópticas de forma local.',
  applicationName: 'Optical Power Budget',
  icons: { icon: '/favicon.ico' },
  appleWebApp: { capable: true, title: 'Optical Power Budget' },
};
export const viewport: Viewport = { themeColor: '#39a900', width: 'device-width', initialScale: 1 };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <a className="skip-link" href="#workspace">
          Ir a la calculadora
        </a>
        <Header />
        <div className="site-main">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
