"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ScanDialog } from "./barcode";
import { Icon } from "./icon";
import { useDraft } from "./draft";
import { clearBarcodes, deleteBarcode, useHistory } from "@/lib/history";
import { formatName } from "@/lib/product";

export function RecentBarcodes() {
  const records = useHistory().slice(0, 3);
  if (!records.length) return <div className="empty"><Icon name="clock" /><p>아직 저장한 바코드가 없어요.</p></div>;
  return <div className="history-list">
    {records.map((item) => <Link href={`/history?scan=${encodeURIComponent(item.id)}`} className="history-item flex items-center justify-between gap-2" key={item.id}>
      <span><strong>{item.productName || item.productCode}</strong><br /><small>{item.productCode} · {formatName(item.format)}</small></span>
      <Icon name="arrow" />
    </Link>)}
  </div>;
}

export function HistoryList({ initialId }: { initialId?: string }) {
  const records = useHistory();
  const router = useRouter();
  const { setDraft, setEditing } = useDraft();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [activeId, setActiveId] = useState(initialId);
  const [message, setMessage] = useState("");
  const filtered = records.filter((item) =>
    [item.productName, item.productCode, item.promotion].some((value) => value.toLowerCase().includes(query.trim().toLowerCase())),
  ).sort((a, b) => sort === "name"
    ? (a.productName || a.productCode).localeCompare(b.productName || b.productCode, "ko")
    : b.createdAt.localeCompare(a.createdAt));
  const activeIndex = filtered.findIndex((item) => item.id === activeId);
  const active = filtered[activeIndex];

  function changeList(action: () => void) {
    try {
      action();
      setMessage("목록을 업데이트했어요.");
    } catch {
      setMessage("기기 목록을 변경할 수 없어요.");
    }
  }

  async function copyList() {
    try {
      const rows = filtered.map((item) =>
        [item.productCode, item.productName, item.price, item.promotion, formatName(item.format)]
          .map((value) => value.replace(/[\t\r\n]+/g, " ")).join("\t"),
      );
      await navigator.clipboard.writeText(rows.join("\n"));
      setMessage("현재 목록을 복사했어요.");
    } catch {
      setMessage("클립보드 권한을 확인하세요.");
    }
  }

  if (!records.length) return <div className="panel empty empty-roomy">
    <span className="icon-tile green"><Icon name="list" /></span>
    <h2>저장된 바코드가 없어요.</h2>
    <Link href="/manual" className="button primary">상품번호 입력</Link>
  </div>;

  return (
    <section className="form-stack" aria-label="저장한 바코드">
      <div className="panel form-stack">
        <div className="field">
          <label htmlFor="search">목록 검색</label>
          <input id="search" type="search" value={query} onChange={(event) => setQuery(event.currentTarget.value)} placeholder="상품명 또는 상품번호" />
        </div>
        <div className="field">
          <label htmlFor="sort">정렬</label>
          <select id="sort" value={sort} onChange={(event) => setSort(event.currentTarget.value)}>
            <option value="recent">최근 생성순</option><option value="name">상품명순</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="button primary" disabled={!filtered.length} onClick={() => setActiveId(filtered[0]?.id)}>연속 스캔</button>
          <button className="button secondary" disabled={!filtered.length} onClick={copyList}>목록 복사</button>
          <button className="button secondary required" onClick={() => {
            if (window.confirm("이 기기에 저장한 바코드를 모두 삭제할까요?")) changeList(clearBarcodes);
          }}>전체 삭제</button>
        </div>
        {message && <p role="status" className="hint">{message}</p>}
      </div>
      {!filtered.length && <p className="empty">검색 결과가 없어요.</p>}
      <ul className="history-list">
        {filtered.map((item) => (
          <li className="history-item form-stack" key={item.id}>
            <div>
              <strong>{item.productName || item.productCode}</strong>
              <p className="hint">{item.productCode} · {formatName(item.format)}{item.promotion && ` · ${item.promotion}`}</p>
              <p className="hint">{new Date(item.createdAt).toLocaleString("ko-KR")}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="button secondary" onClick={() => setActiveId(item.id)}>바코드 보기</button>
              <button className="button secondary" onClick={() => {
                setEditing(item);
                setDraft(item);
                router.push("/manual");
              }}>수정</button>
              <button className="button text-button required" onClick={() => changeList(() => deleteBarcode(item.id))}>삭제</button>
            </div>
          </li>
        ))}
      </ul>
      {active && <ScanDialog code={active.productCode} format={active.format} close={() => setActiveId(undefined)}>
        <p className="text-center">{active.productName || active.productCode} · {activeIndex + 1} / {filtered.length}</p>
        <div className="grid grid-cols-2 gap-3">
          <button className="button secondary" disabled={activeIndex === 0} onClick={() => setActiveId(filtered[activeIndex - 1]?.id)}>이전</button>
          <button className="button primary" disabled={activeIndex === filtered.length - 1} onClick={() => setActiveId(filtered[activeIndex + 1]?.id)}>다음</button>
        </div>
      </ScanDialog>}
    </section>
  );
}
