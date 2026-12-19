import openNext from './.open-next/worker.js';
import { D1Store } from './src/lib/d1-store.ts';

export * from './.open-next/worker.js';

export default {
  fetch: openNext.fetch,
  async scheduled(_event, env) {
    await new D1Store(env.SNAPDROP_DB).purgeExpired();
  },
};
