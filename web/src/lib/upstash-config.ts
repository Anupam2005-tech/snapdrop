export function upstashCredentials(env: Record<string, string | undefined>) {
  for (const [rawUrl, rawToken] of [
    [env.UPSTASH_REDIS_REST_URL, env.UPSTASH_REDIS_REST_TOKEN],
    [env.KV_REST_API_URL, env.KV_REST_API_TOKEN],
  ]) {
    const url = rawUrl?.trim();
    const token = rawToken?.trim();
    if (url && /^https:\/\/[a-z0-9-]+\.upstash\.io\/?$/i.test(url) && token)
      return { url, token };
  }
  return null;
}
