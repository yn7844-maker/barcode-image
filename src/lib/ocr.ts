import { isGtin13, isProductCode, type ProductDraft } from "./product";

export function numberDraft(productCode: string): ProductDraft {
  return { productCode, productName: "", price: "", promotion: "" };
}

export function parseNumberLine(text: string): string {
  const line = text.trim();
  if (isProductCode(line)) return line;
  // Preserve line boundaries and only join a spaced number when GTIN-13 validates.
  if (!/^[0-9 \t]+$/.test(line)) return "";
  const compact = line.replace(/[ \t]/g, "");
  return isGtin13(compact) ? compact : "";
}

export function parseCard(text: string): { draft: ProductDraft; candidates: string[] } {
  const candidates = [...new Set(text.match(/\b(?:[0-9]{13}|[0-9]{6})\b/g) ?? [])];
  const labeledCode = text.match(/(?:상품\s*(?:번호|코드)|내부\s*코드|\b(?:product\s*)?code)\s*[:：]?\s*([0-9]+)\b/i)?.[1];
  const named = text.match(/(?:상품\s*명|\bproduct\s*name)[ \t]*[:：][ \t]*([^\r\n]+)/i)?.[1];
  const price = text.match(/(?:^|[^\d,])([0-9][0-9,]{0,11})\s*원/m)?.[1]?.replaceAll(",", "") ??
    text.match(/(?:가격|\bprice)[ \t]*[:：][ \t]*([0-9][0-9,]{0,11})/i)?.[1]?.replaceAll(",", "") ?? "";
  const promotion = text.match(/\b[12]\s*\+\s*1\b/)?.[0]?.replace(/\s/g, "") ??
    (text.includes("할인") ? "할인" : "");
  return {
    candidates,
    draft: {
      productCode: labeledCode && isProductCode(labeledCode) ? labeledCode : candidates.length === 1 ? candidates[0] : "",
      productName: named?.trim().slice(0, 100) ?? "",
      price: price.length <= 9 ? price : "",
      promotion,
    },
  };
}

export async function recognizeCard(image: HTMLCanvasElement, onProgress: (message: string) => void, numbersOnly = false) {
  const { createWorker, PSM } = await import("tesseract.js");
  const worker = await createWorker(numbersOnly ? "eng" : ["kor", "eng"], 1, {
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr/tesseract-core-lstm.wasm.js",
    langPath: "/ocr",
    workerBlobURL: false,
    logger: ({ status, progress }) => onProgress(
      status === "recognizing text" ? `글자 읽는 중… ${Math.round(progress * 100)}%` : "인식 엔진을 준비하는 중…",
    ),
  });
  try {
    if (!numbersOnly) {
      const { data } = await worker.recognize(image);
      return parseCard(data.text);
    }
    await worker.setParameters({
      tessedit_char_whitelist: "0123456789",
      preserve_interword_spaces: "1",
    });

    const angles = image.width >= image.height ? [0, 180, 90, 270] : [90, 270, 0, 180];
    for (const angle of angles) {
      const source = angle === 0 ? image : rotateNumberCrop(image, angle);
      // Separate neighboring rows first, then retry a tight crop as a single line.
      for (const segmentation of [PSM.SINGLE_BLOCK, PSM.SINGLE_LINE]) {
        await worker.setParameters({ tessedit_pageseg_mode: segmentation });
        const { data } = await worker.recognize(source);
        const candidates = [...new Set(data.text.split(/\r?\n/).map(parseNumberLine).filter(Boolean))];
        if (candidates.length > 0) {
          return {
            draft: numberDraft(candidates.length === 1 ? candidates[0] : ""),
            candidates,
          };
        }
      }
    }
    return { draft: numberDraft(""), candidates: [] };
  } finally {
    await worker.terminate();
  }
}

function rotateNumberCrop(image: HTMLCanvasElement, angle: number): HTMLCanvasElement {
  const rotated = document.createElement("canvas");
  rotated.width = angle % 180 ? image.height : image.width;
  rotated.height = angle % 180 ? image.width : image.height;
  const context = rotated.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  context.translate(rotated.width / 2, rotated.height / 2);
  context.rotate(angle * Math.PI / 180);
  context.drawImage(image, -image.width / 2, -image.height / 2);
  return rotated;
}
