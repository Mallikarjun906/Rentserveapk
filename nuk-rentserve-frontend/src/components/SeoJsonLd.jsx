import { useEffect } from 'react';

export function SeoJsonLd({ data }) {
  useEffect(() => {
    if (!data) return;
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify(data);
    document.head.appendChild(script);
    return () => {
      document.head.removeChild(script);
    };
  }, [data]);

  return null;
}

export const SITE_ORGANIZATION_LD = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'UK RentServe',
  url: 'https://ukrentserve.com',
  logo: 'https://ukrentserve.com/assets/images/Logo.jpeg',
  areaServed: [
    'Bagalkot',
    'Belagavi',
    'Hubballi',
    'Dharwad',
    'Vijayapura',
    'Gadag',
    'Koppal',
    'Kalaburagi',
    'Bidar',
    'Davanagere',
  ],
};
