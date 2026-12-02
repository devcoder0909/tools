export interface NavItem {
  label: string;
  href: string;
}

export const mainNav: NavItem[] = [
  { label: 'All Tools', href: '/tools/' },
  { label: 'Wordle', href: '/wordle/' },
  { label: 'PDF Tools', href: '/tools/#pdf' },
  { label: 'Calculators', href: '/calculators/' },
  { label: 'Generators', href: '/tools/#generators' },
  { label: 'Formats', href: '/formats/' },
  { label: 'About', href: '/about/' },
];

export const footerLinks: NavItem[] = [
  { label: 'Wordle Daily Game', href: '/wordle/' },
  { label: 'Wordle Solver', href: '/wordle/solver/' },
  { label: 'Image Compression Tools', href: '/topics/image-compression-tools/' },
  { label: 'JSON and CSV Tools', href: '/topics/json-csv-tools/' },
  { label: 'Practical Guides', href: '/guides/' },
  { label: 'All Tools', href: '/tools/' },
  { label: 'Image Converters', href: '/tools/#converters' },
  { label: 'Calculators', href: '/calculators/' },
  { label: 'About', href: '/about/' },
  { label: 'Editorial Policy', href: '/editorial-policy/' },
  { label: 'Contact', href: '/contact/' },
  { label: 'Privacy', href: '/privacy/' },
  { label: 'Terms', href: '/terms/' },
];
