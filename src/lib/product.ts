export type BarcodeFormat = "CODE128" | "EAN13";

export type ProductDraft = {
  productCode: string;
  productName: string;
  price: string;
  promotion: string;
};

export type SavedBarcode = ProductDraft & {
  id: string;
  createdAt: string;
  format: BarcodeFormat;
};

export function isProductCode(code: string): boolean {
  return /^(?:[0-9]{6}|[0-9]{13})$/.test(code);
}

export function isGtin13(code: string): boolean {
  if (!/^[0-9]{13}$/.test(code)) return false;
  const total = [...code].slice(0, 12).reduce(
    (sum, digit, index) => sum + Number(digit) * (index % 2 === 0 ? 1 : 3),
    0,
  );
  return (10 - (total % 10)) % 10 === Number(code[12]);
}

export function formatName(format: BarcodeFormat): string {
  return format === "EAN13" ? "EAN-13" : "Code 128";
}
