"use client";

import { useEffect, useRef, type ReactNode } from "react";
import JsBarcode from "jsbarcode";
import { formatName, type BarcodeFormat } from "@/lib/product";

const barcodeOptions = {
  width: 2.4,
  height: 100,
  margin: 28,
  fontSize: 19,
  lineColor: "#000000",
  background: "#ffffff",
};

export function downloadBarcodePng(code: string, format: BarcodeFormat) {
  const canvas = document.createElement("canvas");
  JsBarcode(canvas, code, { ...barcodeOptions, format, width: 4, height: 160, margin: 48, fontSize: 32 });
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = `barcode-${code}-${format.toLowerCase()}.png`;
  link.click();
}

export function Barcode({ code, format }: { code: string; format: BarcodeFormat }) {
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svg.current) return;
    JsBarcode(svg.current, code, { ...barcodeOptions, format });
  }, [code, format]);

  return (
    <div className="barcode-sheet">
      <svg ref={svg} role="img" aria-label={`${formatName(format)} 바코드 ${code}`} />
    </div>
  );
}

export function ScanDialog({ code, format, close, children }: {
  code: string;
  format: BarcodeFormat;
  close: () => void;
  children?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return (
    <dialog ref={dialog} className="scan-dialog" onClose={close} aria-label="전체 화면 바코드 스캔">
      <div className="scan-content">
        <div className="scan-header">
          <strong>{formatName(format)}</strong>
          <button className="button secondary" onClick={() => dialog.current?.close()}>닫기</button>
        </div>
        <Barcode code={code} format={format} />
        {children}
      </div>
    </dialog>
  );
}
