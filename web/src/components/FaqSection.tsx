import { FAQ_ITEMS } from '@/config/site';
import Link from 'next/link';
import { JsonLd } from './JsonLd';

interface FaqItem {
  question: string;
  answer: string;
  link?: { href: string; label: string };
}

interface FaqSectionProps {
  items?: FaqItem[];
  heading?: string;
  includeSchema?: boolean;
}

export function FaqSection({
  items = FAQ_ITEMS,
  heading = 'Frequently asked questions.',
  includeSchema = true,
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

  return (
    <>
      {includeSchema && <JsonLd data={faqSchema} />}
      <div className="section-header">
        <div>
          <h2>{heading}</h2>
        </div>
      </div>
      <div className="faq-list">
        {items.map((item, index) => (
          <details
            key={item.question}
            className="faq-item"
            open={index === 0}
          >
            <summary>
              <span>{item.question}</span>
              <span aria-hidden="true">+</span>
            </summary>
            <p className="faq-answer">
              {item.answer}{item.link && <> <Link href={item.link.href}>{item.link.label}</Link>.</>}
            </p>
          </details>
        ))}
      </div>
    </>
  );
}

