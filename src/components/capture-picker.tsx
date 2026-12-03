"use client";

import { NewEntryLink } from "./new-entry-link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Icon } from "./icon";
import { useDraft } from "./draft";
import { recognizeCard } from "@/lib/ocr";
import type { ProductDraft } from "@/lib/product";

export function CapturePicker({ libraryFirst }: { libraryFirst: boolean }) {
  const router = useRouter();
  const { setDraft, setEditing } = useDraft();
  const image = useRef<HTMLImageElement>(null);
  const run = useRef(0);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [angle, setAngle] = useState(0);
  const [crop, setCrop] = useState(100);
  const [progress, setProgress] = useState("");
  const [result, setResult] = useState<Awaited<ReturnType<typeof recognizeCard>> | null>(null);

  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview);
  }, [preview]);
  useEffect(() => () => { run.current++; }, []);

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || file.type === "image/svg+xml" || file.size > 10 * 1024 * 1024) {
      setError("10MB 이하의 사진 파일을 선택하세요.");
      return;
    }
    setError("");
    setResult(null);
    setCrop(100);
    setAngle(0);
    setPreview(URL.createObjectURL(file));
  }

  function review(draft: ProductDraft) {
    setEditing(null);
    setDraft(draft);
    router.push("/manual");
  }

  async function recognize() {
    const photo = image.current;
    if (!photo?.naturalWidth || progress) return;
    const token = ++run.current;
    setError("");
    setResult(null);
    setProgress("사진을 준비하는 중…");
    try {
      const cropWidth = photo.naturalWidth * crop / 100;
      const cropHeight = photo.naturalHeight * crop / 100;
      const scale = Math.min(1, 1800 / Math.max(cropWidth, cropHeight));
      const width = Math.max(1, Math.round(cropWidth * scale));
      const height = Math.max(1, Math.round(cropHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = angle % 180 ? height : width;
      canvas.height = angle % 180 ? width : height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas unavailable");
      context.translate(canvas.width / 2, canvas.height / 2);
      context.rotate(angle * Math.PI / 180);
      context.drawImage(photo, (photo.naturalWidth - cropWidth) / 2, (photo.naturalHeight - cropHeight) / 2,
        cropWidth, cropHeight, -width / 2, -height / 2, width, height);
      const data = await recognizeCard(canvas, (message) => { if (token === run.current) setProgress(message); });
      if (token === run.current) setResult(data);
    } catch {
      if (token === run.current) setError("글자를 읽지 못했어요. 인터넷 연결을 확인하거나 상품번호를 직접 입력하세요.");
    } finally {
      if (token === run.current) setProgress("");
    }
  }

  const choices = libraryFirst ? ["library", "camera"] as const : ["camera", "library"] as const;

  return (
    <div className="panel form-stack">
      <div className="photo-preview">
        {preview
          ? <div className="crop-window">
              <img ref={image} src={preview} alt="선택한 행사카드 사진" onError={() => {
                setError("이 브라우저에서 사진을 열 수 없어요. JPEG 또는 PNG로 다시 선택하세요.");
                setPreview(null);
              }} />
              {crop < 100 && <div className="crop-frame" style={{ inset: `${(100 - crop) / 2}%` }} />}
            </div>
          : <><span className="icon-tile green"><Icon name={libraryFirst ? "image" : "camera"} /></span><p>사진 미리보기</p></>}
      </div>
      {error && <p className="required" role="alert">{error}</p>}
      {choices.map((choice, index) => {
        const camera = choice === "camera";
        return (
          <label key={choice} className={`button file-button ${index === 0 ? "primary" : "secondary"}`}>
            <Icon name={camera ? "camera" : "image"} />
            {camera ? (preview ? "다시 촬영" : "카메라 열기") : (preview ? "다른 사진 선택" : "사진첩 열기")}
            <input type="file" accept="image/*" capture={camera ? "environment" : undefined}
              className="sr-only" disabled={Boolean(progress)} onChange={choosePhoto} />
          </label>
        );
      })}
      {preview && <>
        <div className="field">
          <label htmlFor="crop">중앙 자르기 범위 ({crop}%)</label>
          <input id="crop" type="range" min="35" max="100" value={crop} disabled={Boolean(progress)}
            onChange={(event) => { setCrop(Number(event.currentTarget.value)); setResult(null); }} />
        </div>
        <button className="button secondary" disabled={Boolean(progress)} onClick={() => { setAngle((angle + 90) % 360); setResult(null); }}>인식 방향 90° 회전 · {angle}°</button>
        <button className="button primary" disabled={Boolean(progress)} onClick={recognize}>사진에서 글자 읽기</button>
        {progress && <p role="status">{progress}</p>}
      </>}
      {result && <section className="form-stack" aria-label="사진 인식 결과">
        <p>{result.draft.productCode ? `인식한 상품번호: ${result.draft.productCode}` : "상품번호를 확정하지 못했어요."}</p>
        {result.candidates.length > 1 && <div className="flex flex-wrap gap-2">
          {result.candidates.map((code) => <button className="button secondary" key={code}
            onClick={() => review({ ...result.draft, productCode: code })}>{code}</button>)}
        </div>}
        <button className="button primary" onClick={() => review(result.draft)}>인식 결과 확인·수정</button>
      </section>}
      <NewEntryLink href="/manual" className="button text-button">상품번호 직접 입력 <Icon name="arrow" /></NewEntryLink>
    </div>
  );
}
