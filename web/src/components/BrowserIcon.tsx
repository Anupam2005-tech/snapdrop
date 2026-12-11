import Image from 'next/image';

const logos = {
  'Google Chrome': 'googlechrome',
  'Microsoft Edge': 'microsoftedge',
  'Brave': 'brave',
  'Opera': 'opera',
  'Firefox 140+': 'firefoxbrowser',
};

export function BrowserIcon({ name }: { name: string }) {
  const logo = logos[name as keyof typeof logos];
  return <span className="browser-icon" aria-hidden="true">
    {logo ? <Image src={`/browsers/${logo}.svg`} alt="" width={15} height={15} />
      : 'U'}
  </span>;
}
