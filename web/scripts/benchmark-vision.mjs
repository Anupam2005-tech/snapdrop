// Run explicitly against a publisher-approved set of non-sensitive JPEGs.
import { readFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { performance } from "node:perf_hooks";
import {
  inspectFrame,
  workersAiCredentials,
  WORKERS_AI_VISION_MODEL,
} from "../src/lib/vision-model.ts";

const [manifest] = process.argv.slice(2);
const credentials = workersAiCredentials(process.env);
if (!manifest || !credentials)
  throw Error(
    "Supply a JSON fixture manifest, CLOUDFLARE_ACCOUNT_ID, and CLOUDFLARE_API_TOKEN. This benchmark uses your Workers AI quota.",
  );
const cases = JSON.parse(await readFile(manifest, "utf8"));
if (!Array.isArray(cases) || cases.length < 1 || cases.length > 100)
  throw Error("Use 1–100 labeled fixtures");
for (const item of cases) {
  const image = await readFile(resolve(dirname(manifest), item.file));
  const start = performance.now();
  const finding = await inspectFrame(
    image.toString("base64"),
    credentials,
    process.env.VISION_REVIEWED_GUIDANCE,
  );
  console.log(
    JSON.stringify({
      model: WORKERS_AI_VISION_MODEL,
      file: item.file,
      expected: item.expected,
      expectedBox: item.box,
      elapsedMs: Math.round(performance.now() - start),
      finding,
    }),
  );
}
