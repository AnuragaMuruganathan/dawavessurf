import { Montserrat, Open_Sans } from 'next/font/google';
import './globals.css';

const display = Montserrat({ subsets: ['latin'], weight: 'variable', variable: '--font-display', display: 'swap' });
const body = Open_Sans({ subsets: ['latin'], weight: 'variable', variable: '--font-body', display: 'swap' });

export const metadata = {
  metadataBase: new URL('https://dawavessurf.com'),
  title: 'Da Waves Surf | Surf Lessons in Bali with Professionals',
  description:
    'Surf lessons, surf guiding and board rental at Double Six, Seminyak. Professional surf trainers help you enjoy the waves right from the start.',
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: 'Da Waves Surf', locale: 'en_US' },
};
export const viewport = { themeColor: '#02202f', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

const ld = {
  '@context': 'https://schema.org',
  '@type': 'SportsActivityLocation',
  name: 'Da Waves Surf',
  url: 'https://dawavessurf.com/',
  telephone: '+6282341915509',
  email: 'dawavessurfbali@gmail.com',
  address: { '@type': 'PostalAddress', streetAddress: 'Jl. Double Six, Seminyak, Kec. Kuta', addressLocality: 'Badung', addressRegion: 'Bali', addressCountry: 'ID' },
};

// Play the opening only on a fresh visit at the top of the page, and never for reduced motion
const opening = `try{addEventListener('pagehide',function(){sessionStorage.dwY=scrollY});if(!location.hash&&!(+sessionStorage.dwY>40&&performance.getEntriesByType('navigation')[0].type!=='navigate')&&matchMedia('(prefers-reduced-motion: no-preference)').matches)document.documentElement.dataset.intro='on'}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: opening }} />
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      </body>
    </html>
  );
}
