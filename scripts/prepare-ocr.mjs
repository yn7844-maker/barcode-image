import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const workerPackage = dirname(require.resolve("tesseract.js/package.json"));
const workerRequire = createRequire(join(workerPackage, "package.json"));
const corePackage = dirname(workerRequire.resolve("tesseract.js-core/package.json"));
const destination = fileURLToPath(new URL("../public/ocr/", import.meta.url));
const core = "tesseract-core-lstm.wasm.js";

await mkdir(destination, { recursive: true });
await Promise.all([
  copyFile(join(workerPackage, "dist", "worker.min.js"), join(destination, "worker.min.js")),
  copyFile(join(corePackage, core), join(destination, core)),
  ...["eng", "kor"].map((language) => {
    const directory = dirname(require.resolve(`@tesseract.js-data/${language}/package.json`));
    const filename = `${language}.traineddata.gz`;
    return copyFile(join(directory, "4.0.0_best_int", filename), join(destination, filename));
  }),
]);
