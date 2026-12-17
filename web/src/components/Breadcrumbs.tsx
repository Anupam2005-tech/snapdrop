import Link from 'next/link';
import type { PagePath } from '@/config/site';
import { buildPageGraph } from '@/lib/application-schema';
import { JsonLd } from './JsonLd';

export interface BreadcrumbItem {
  label: string;
  href: PagePath;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  const fullItems: BreadcrumbItem[] = [{ label: 'Home', href: '/' }, ...items];

  const current = items.at(-1);

  return (
    <>
      {current && <JsonLd id="page-schema" data={buildPageGraph(current.href, fullItems)} />}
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

