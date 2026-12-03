import { isGtin13 } from "./product";

export async function readPackageBarcode(image: HTMLCanvasElement): Promise<string> {
  const { BinaryBitmap, HybridBinarizer, RGBLuminanceSource, EAN13Reader, DecodeHintType, NotFoundException } =
    await import("@zxing/library");
  const reader = new EAN13Reader();
  const hints = new Map([[DecodeHintType.TRY_HARDER, true]]);

  // A one-dimensional reader already checks both directions along each scan line.
  for (const sideways of [false, true]) {
    const canvas = document.createElement("canvas");
    canvas.width = sideways ? image.height : image.width;
    canvas.height = sideways ? image.width : image.height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Canvas unavailable");
    if (sideways) {
      context.translate(canvas.width, 0);
      context.rotate(Math.PI / 2);
    }
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const luminance = new Uint8ClampedArray(canvas.width * canvas.height);
    for (let index = 0; index < luminance.length; index++) {
      const offset = index * 4;
      luminance[index] = (data[offset] + 2 * data[offset + 1] + data[offset + 2]) / 4;
    }
    const source = new RGBLuminanceSource(luminance, canvas.width, canvas.height);
    try {
      const code = reader.decode(new BinaryBitmap(new HybridBinarizer(source)), hints).getText();
      if (isGtin13(code)) return code;
    } catch (error) {
      if (!(error instanceof NotFoundException)) throw error;
    }
  }
  return "";
}
