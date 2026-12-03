const { readFileSync } = require("node:fs");
const {
  BinaryBitmap, HybridBinarizer, RGBLuminanceSource, MultiFormatReader,
} = require("@zxing/library");

const [width, height] = process.argv.slice(2).map(Number);
const pixels = new Uint8ClampedArray(readFileSync(0));
const luminance = new RGBLuminanceSource(pixels, width, height);
const bitmap = new BinaryBitmap(new HybridBinarizer(luminance));
const reader = new MultiFormatReader();
reader.setHints(new Map());
const result = reader.decode(bitmap);
console.log(result.getText());
