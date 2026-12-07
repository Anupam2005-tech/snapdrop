import { getCloudflareContext } from '@opennextjs/cloudflare';
import { handleReport, type ReportBindings } from './handler';

export async function POST(request: Request) {
  let env: ReportBindings;
  try {
    env = getCloudflareContext().env as ReportBindings;
  } catch {
    // A plain Next.js server has no Workers bindings.
    env = {};
  }
  return handleReport(request, env);
}
