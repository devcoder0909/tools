export interface NavItem {
  label: string;
  href: string;
}

export const mainNav: NavItem[] = [
  { label: 'All Tools', href: '/tools/' },
  { label: 'Wordle', href: '/wordle/' },
  { label: 'Image Tools', href: '/tools/#converters' },
  { label: 'PDF Tools', href: '/tools/#pdf' },
  { label: 'Calculators', href: '/calculators/' },
  { label: 'Guides', href: '/guides/' },
  { label: 'About', href: '/about/' },
];

export const footerLinks: NavItem[] = [
  { label: 'Wordle Daily Game', href: '/wordle/' },
  { label: 'Wordle Solver', href: '/wordle/solver/' },
  { label: 'Image Compression Tools', href: '/topics/image-compression-tools/' },
  { label: 'Practical Guides', href: '/guides/' },
  { label: 'All Tools', href: '/tools/' },
  { label: 'Image Converters', href: '/tools/#converters' },
  { label: 'PDF Tools', href: '/tools/#pdf' },
  { label: 'Calculators', href: '/calculators/' },
  { label: 'Format Guides', href: '/formats/' },
  { label: 'About', href: '/about/' },
  { label: 'Editorial Policy', href: '/editorial-policy/' },
  { label: 'Contact', href: '/contact/' },
  { label: 'Privacy', href: '/privacy/' },
  { label: 'Terms', href: '/terms/' },
];
