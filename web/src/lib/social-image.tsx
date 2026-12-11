import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { SITE_META } from '@/config/site';

export const socialImageSize = { width: 1200, height: 630 };

export async function renderSocialImage(title: string, description: string) {
  const image = await readFile(join(process.cwd(), 'public', SITE_META.logo.pngPath.slice(1)));
  return new ImageResponse(
    <div style={{
      display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      backgroundColor: '#ffffff', color: '#0e0e12', width: '100%', height: '100%',
      padding: '56px 64px', fontFamily: 'sans-serif',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', fontSize: 32, gap: 16 }}>
        <img src={`data:image/png;base64,${image.toString('base64')}`} width={60} height={60} alt="" />
        <span>{SITE_META.name}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', fontSize: 64, fontWeight: 800, lineHeight: 1.05 }}>
        {title}
        <div style={{ display: 'flex', fontSize: 29, fontWeight: 400, lineHeight: 1.3, marginTop: 24 }}>
          {description}
        </div>
      </div>
      <div style={{ display: 'flex', fontSize: 24, color: '#4b2dd0', backgroundColor: '#f1edff', borderRadius: 20, padding: '8px 20px', alignSelf: 'flex-start' }}>↖  sdrop.org</div>
    </div>,
    socialImageSize,
  );
}
