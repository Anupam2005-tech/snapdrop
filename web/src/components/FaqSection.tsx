import type { ReactNode } from 'react';
import Link from 'next/link';
import { FAQ_ITEMS } from '@/config/site';
import { JsonLd } from './JsonLd';
import { KaraFaqSection, type FaqItem as KaraFaqItem } from './ui/karaui-faq-section';

interface FaqItem {
  question: string;
  answer: string;
  link?: { href: string; label: string };
}

interface FaqSectionProps {
  items?: FaqItem[];
  eyebrow?: ReactNode;
  heading?: ReactNode;
  description?: ReactNode;
  searchable?: boolean;
  deepLink?: boolean;
  cta?: ReactNode;
  footer?: ReactNode;
  includeSchema?: boolean;
  initialVisibleCount?: number;
}

function toFaqId(question: string, index: number): string {
  const slug = question
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || `faq-${index + 1}`;
}

export function FaqSection({
  items = FAQ_ITEMS,
  eyebrow = 'FAQ',
  heading = 'Frequently asked questions.',
  description = 'Everything you need to know about capturing, annotating, voice notes, and saving to Google Drive.',
  searchable = false,
  deepLink = true,
  cta,
  footer,
  includeSchema = true,
  initialVisibleCount,
}: FaqSectionProps) {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  const mappedItems: KaraFaqItem[] = items.map((item, index) => ({
    id: toFaqId(item.question, index),
    question: item.question,
    searchText: item.answer,
    answer: item.link ? (
      <>
        {item.answer} <Link href={item.link.href}>{item.link.label}</Link>.
      </>
    ) : (
      item.answer
    ),
  }));

  return (
    <>
      {includeSchema && <JsonLd data={faqSchema} />}
      <KaraFaqSection
        items={mappedItems}
        initialVisibleCount={initialVisibleCount}
        eyebrow={eyebrow}
        heading={heading}
        description={description}
        defaultValue={mappedItems[0] ? [mappedItems[0].id] : []}
        searchable={searchable}
        deepLink={deepLink}
        cta={cta}
        footer={footer}
      />
    </>
  );
}
