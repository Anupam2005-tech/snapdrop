import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { SNAPDROP_DEMO } from '@/config/demo';

export function getSnapDropDemo() {
  const available = existsSync(join(process.cwd(), 'public', SNAPDROP_DEMO.path.slice(1)));
  const date = process.env.SNAPDROP_DEMO_UPLOAD_DATE?.trim();
  const uploadDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date)
    && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date ? date : undefined;
  return { ...SNAPDROP_DEMO, available, uploadDate };
}
