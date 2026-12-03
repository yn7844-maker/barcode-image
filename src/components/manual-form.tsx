"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useDraft } from "./draft";

export function ManualForm() {
  const { draft, setDraft, editing, setEditing } = useDraft();
  const router = useRouter();

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);

    // 상품번호는 문자열 그대로 읽어 앞자리 0을 보존합니다.
    setDraft({
      productCode: String(fields.get("productCode")),
      productName: String(fields.get("productName")).trim(),
      price: String(fields.get("price")),
      promotion: String(fields.get("promotion")),
    });
    router.push("/result");
  }

  return (
    <form className="panel form-stack" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="productCode">상품번호 <span className="required">필수</span></label>
        <input id="productCode" name="productCode" type="text" inputMode="numeric"
          required pattern="[0-9]{6}|[0-9]{13}" maxLength={13} autoComplete="off"
          defaultValue={draft?.productCode} placeholder="예. 001234"
          title="숫자 6자리 또는 13자리를 입력하세요." aria-describedby="code-help" />
        <p id="code-help" className="hint">공백 없이 숫자 6자리 또는 13자리를 입력하세요.</p>
      </div>
      <div className="field">
        <label htmlFor="productName">상품명 <span>선택</span></label>
        <input id="productName" name="productName" defaultValue={draft?.productName} maxLength={100} placeholder="예. 가상 우유" />
      </div>
      <div className="field">
        <label htmlFor="price">가격 (원) <span>선택</span></label>
        <input id="price" name="price" type="text" inputMode="numeric" pattern="[0-9]+" maxLength={9}
          defaultValue={draft?.price} placeholder="예. 2300" />
      </div>
      <div className="field">
        <label htmlFor="promotion">행사 유형 <span>선택</span></label>
        <select id="promotion" name="promotion" defaultValue={draft?.promotion ?? ""}>
          <option value="">선택 안 함</option><option>1+1</option><option>2+1</option><option>할인</option><option>기타</option>
        </select>
      </div>
      <button type="submit" className="button primary">바코드 생성</button>
      {editing && <button type="button" className="button secondary" onClick={() => {
        setEditing(null);
        router.push("/history");
      }}>수정 취소</button>}
    </form>
  );
}
