import Link from 'next/link';
import { SITE_URL } from '@/lib/site-config';
import { JsonLd } from './JsonLd';

export interface BreadcrumbItem {
  label: string;
  href: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  const fullItems: BreadcrumbItem[] = [{ label: 'Home', href: '/' }, ...items];

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: fullItems.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.label,
      item: `${SITE_URL}${item.href === '/' ? '' : item.href}`,
    })),
  };

  return (
    <>
      <JsonLd data={schema} />
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        {fullItems.map((item, index) => {
          const isLast = index === fullItems.length - 1;
          return (
            <span key={item.href}>
              {index > 0 && <span aria-hidden="true"> / </span>}
              {isLast ? (
                <span aria-current="page">{item.label}</span>
              ) : (
                <Link href={item.href}>{item.label}</Link>
              )}
            </span>
          );
        })}
      </nav>
    </>
  );
}

