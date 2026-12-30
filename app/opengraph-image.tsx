import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { paper } from './palette';

export const alt = 'Zanathmar — Izzan, software developer based in Indonesia';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function SocialImage() {
  const portrait = await readFile(join(process.cwd(), 'public/assets/Profile.png'));
  return new ImageResponse(
    <div style={{
      width: '100%', height: '100%', display: 'flex', background: paper, color: 'black',
      padding: '50px 64px', flexDirection: 'column', justifyContent: 'space-between',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', fontSize: 38, fontWeight: 700, letterSpacing: '-2px' }}>
        Zanathmar
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', fontWeight: 700, fontSize: 124, letterSpacing: '-7px', lineHeight: 1 }}>
        <span>Software</span><span>Developer</span>
      </div>
      <div style={{ display: 'flex', fontSize: 28, alignItems: 'center' }}>
        <span style={{ background: 'black', color: paper, borderRadius: 48, padding: '12px 26px' }}>zanathmar.space</span>
        <span style={{ marginLeft: 24 }}>Based in Indonesia</span>
      </div>
      <div style={{
        display: 'flex', position: 'absolute', right: 68, top: 66, background: paper,
        border: '4px solid black', borderRadius: 32, boxShadow: '0 12px 0 black',
        overflow: 'hidden', transform: 'rotate(4deg)',
      }}>
        <img alt="" src={`data:image/png;base64,${portrait.toString('base64')}`} width={392} height={490} />
      </div>
    </div>,
    size,
  );
}
