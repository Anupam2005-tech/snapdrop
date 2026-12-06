import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const alt = 'SnapDrop — Capture Chrome tabs and save straight to Google Drive';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  const logo = await readFile(join(process.cwd(), 'public/snapdrop-logo.png'));
  const logoSrc = `data:image/png;base64,${logo.toString('base64')}`;
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#faf6ea',
          color: '#231e26',
          padding: '56px 64px',
          border: '12px solid #231e26',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 30,
            fontWeight: 800,
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img src={logoSrc} width={44} height={44} alt="" />
            <span>SnapDrop</span>
          </span>
          <span
            style={{
              backgroundColor: '#d6ff65',
              border: '3px solid #231e26',
              padding: '8px 18px',
              fontSize: 22,
            }}
          >
            Chrome → Google Drive
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 40 }}>
          <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 660 }}>
            <div style={{ fontSize: 92, fontWeight: 900, lineHeight: 0.94, letterSpacing: -3 }}>
              Catch it.
            </div>
            <div
              style={{
                fontSize: 92,
                fontWeight: 900,
                lineHeight: 0.94,
                letterSpacing: -3,
                color: '#5c35ad',
                fontStyle: 'italic',
              }}
            >
              Drop it.
            </div>
            <div style={{ fontSize: 28, marginTop: 24, lineHeight: 1.35 }}>
              Capture the visible part of a Chrome tab and copy its Google Drive link.
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              width: 340,
              backgroundColor: '#ffffff',
              border: '4px solid #231e26',
              boxShadow: '10px 10px 0px #231e26',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '10px 14px',
                borderBottom: '3px solid #231e26',
                fontSize: 18,
                fontWeight: 800,
              }}
            >
              <span>● ● ●</span>
              <span>Capture.webp</span>
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#c6afff',
                padding: '28px',
                fontSize: 64,
                fontWeight: 900,
                lineHeight: 0.92,
              }}
            >
              <img src={logoSrc} width={178} height={178} alt="" />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 22, fontWeight: 700 }}>
          <span>snapdrop/photos</span>
          <span>Private by default · MV3</span>
        </div>
      </div>
    ),
    size,
  );
}
