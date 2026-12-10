// Run explicitly against a publisher-approved set of non-sensitive JPEGs.
import { readFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { performance } from "node:perf_hooks";
import { inspectFrame } from "../src/lib/vision-model.ts";

const [manifest] = process.argv.slice(2);
if (
  !manifest ||
  !process.env.VERTEX_FLASH_MODEL ||
  !process.env.VERTEX_PRO_MODEL
)
  throw Error(
    "Supply a JSON fixture manifest and both pinned model IDs. This benchmark uses billed inference.",
  );
const cases = JSON.parse(await readFile(manifest, "utf8"));
if (!Array.isArray(cases) || cases.length < 1 || cases.length > 100)
  throw Error("Use 1–100 labeled fixtures");
for (const model of [
  process.env.VERTEX_FLASH_MODEL,
  process.env.VERTEX_PRO_MODEL,
]) {
  for (const item of cases) {
    const image = await readFile(resolve(dirname(manifest), item.file));
    const start = performance.now();
    const finding = await inspectFrame(image.toString("base64"), model);
    console.log(
      JSON.stringify({
        model,
        file: item.file,
        expected: item.expected,
        expectedBox: item.box,
        elapsedMs: Math.round(performance.now() - start),
        finding,
      }),
    );
  }
}
