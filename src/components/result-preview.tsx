"use client";

import Link from "next/link";
import { useState } from "react";
import { useDraft } from "./draft";
import { Barcode, ScanDialog, downloadBarcodePng } from "./barcode";
import { isGtin13, isProductCode, type BarcodeFormat } from "@/lib/product";
import { saveBarcode } from "@/lib/history";

export function ResultPreview() {
  const { draft, editing } = useDraft();
  const [format, setFormat] = useState<BarcodeFormat>(editing?.format ?? "CODE128");
  const [message, setMessage] = useState("");
  const [scan, setScan] = useState(false);

  if (!draft || !isProductCode(draft.productCode)) {
    return (
      <div className="panel empty empty-roomy">
        <p>확인할 상품정보가 없어요.</p>
        <Link href="/manual" className="button primary">상품번호 입력</Link>
      </div>
    );
  }

  const product = draft;
  const validGtin = isGtin13(product.productCode);
  const selectedFormat = validGtin ? format : "CODE128";

  function save() {
    try {
      const status = saveBarcode(product, selectedFormat, editing?.id);
      setMessage({
        saved: "기기 목록에 저장했어요.",
        updated: "목록의 바코드를 업데이트했어요.",
        duplicate: "같은 번호와 규격의 다른 기록이 이미 있어요.",
        missing: "수정하려던 기록이 이미 삭제됐어요.",
      }[status]);
    } catch {
      setMessage("저장할 수 없어요. 브라우저의 저장 공간과 권한을 확인하세요.");
    }
  }

  return (
    <div className="panel form-stack">
      <div className="field">
        <label htmlFor="format">바코드 규격</label>
        <select id="format" value={selectedFormat} onChange={(event) => {
          setFormat(event.currentTarget.value === "EAN13" ? "EAN13" : "CODE128");
          setMessage("");
        }}>
          <option value="CODE128">Code 128</option>
          <option value="EAN13" disabled={!validGtin}>EAN-13</option>
        </select>
        {product.productCode.length === 13 && !validGtin &&
          <p className="hint">EAN-13 체크 디지트가 일치하지 않습니다. 이 번호는 Code 128로 표시할 수 있어요.</p>}
      </div>
      <Barcode code={product.productCode} format={selectedFormat} />
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="button secondary" onClick={() => {
          try {
            downloadBarcodePng(product.productCode, selectedFormat);
          } catch {
            setMessage("PNG 파일을 만들지 못했어요. 화면에 표시된 바코드를 사용해 주세요.");
          }
        }}>PNG 이미지 저장</button>
        <button type="button" className="button secondary" onClick={() => setScan(true)}>전체 화면으로 스캔</button>
      </div>
      <dl className="product-details">
        <div><dt>상품명</dt><dd>{product.productName || "미입력"}</dd></div>
        <div><dt>가격</dt><dd>{product.price ? `${Number(product.price).toLocaleString("ko-KR")}원` : "미입력"}</dd></div>
        <div><dt>행사 유형</dt><dd>{product.promotion || "미입력"}</dd></div>
      </dl>
      <button type="button" className="button primary" onClick={save}>목록에 저장</button>
      {message && <p role="status" className="hint">{message}</p>}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/manual" className="button secondary">입력 수정</Link>
        <Link href="/history" className="button secondary">목록 보기</Link>
      </div>
      {scan && <ScanDialog code={product.productCode} format={selectedFormat} close={() => setScan(false)} />}
    </div>
  );
}
