"use client";

import { NewEntryLink } from "./new-entry-link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent } from "react";
import { Icon } from "./icon";
import { useDraft } from "./draft";
import { numberDraft, recognizeCard } from "@/lib/ocr";
import type { ProductDraft } from "@/lib/product";

type RecognitionMode = "barcode" | "number" | "card";

type Point = { x: number; y: number };
const fullPhoto = { x: 0, y: 0, width: 1, height: 1 };
const middleStrip = { x: 0.08, y: 0.4, width: 0.84, height: 0.2 };

function relativePoint(event: PointerEvent<HTMLDivElement>): Point {
  const bounds = event.currentTarget.getBoundingClientRect();
  const clamp = (value: number) => Math.max(0, Math.min(1, value));
  return {
    x: clamp((event.clientX - bounds.left) / bounds.width),
    y: clamp((event.clientY - bounds.top) / bounds.height),
  };
}

export function CapturePicker({ libraryFirst }: { libraryFirst: boolean }) {
  const router = useRouter();
  const { setDraft, setEditing } = useDraft();
  const image = useRef<HTMLImageElement>(null);
  const run = useRef(0);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [angle, setAngle] = useState(0);
  const [mode, setMode] = useState<RecognitionMode>("number");
  const numbersOnly = mode === "number";
  const [crop, setCrop] = useState(middleStrip);
  const start = useRef<Point | null>(null);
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
    setCrop(middleStrip);
    setAngle(0);
    setPreview(URL.createObjectURL(file));
  }

  function review(draft: ProductDraft) {
    setEditing(null);
    setDraft(draft);
    router.push("/manual");
  }

  function drawRegion(event: PointerEvent<HTMLDivElement>) {
    const origin = start.current;
    if (!origin) return;
    const end = relativePoint(event);
    const width = Math.abs(end.x - origin.x);
    const height = Math.abs(end.y - origin.y);
    if (width < 0.025 || height < 0.025) return;
    setCrop({ x: Math.min(origin.x, end.x), y: Math.min(origin.y, end.y), width, height });
  }

  async function recognize() {
    const photo = image.current;
    if (!photo?.naturalWidth || progress) return;
    const token = ++run.current;
    setError("");
    setResult(null);
    setProgress("사진을 준비하는 중…");
    try {
      const region = numbersOnly ? crop : fullPhoto;
      const cropWidth = photo.naturalWidth * region.width;
      const cropHeight = photo.naturalHeight * region.height;
      const scale = Math.min(numbersOnly ? 3 : 1, 1800 / Math.max(cropWidth, cropHeight));
      const width = Math.max(1, Math.round(cropWidth * scale));
      const height = Math.max(1, Math.round(cropHeight * scale));
      const canvas = document.createElement("canvas");
      const rotation = mode === "barcode" ? 0 : angle;
      const padding = numbersOnly ? 18 : 0;
      canvas.width = (rotation % 180 ? height : width) + padding * 2;
      canvas.height = (rotation % 180 ? width : height) + padding * 2;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas unavailable");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      if (numbersOnly) context.filter = "grayscale(1) contrast(1.25)";
      context.translate(canvas.width / 2, canvas.height / 2);
      context.rotate(rotation * Math.PI / 180);
      context.drawImage(photo, photo.naturalWidth * region.x, photo.naturalHeight * region.y,
        cropWidth, cropHeight, -width / 2, -height / 2, width, height);
      if (mode === "barcode") {
        setProgress("바코드 막대를 읽는 중…");
        const { readPackageBarcode } = await import("@/lib/read-package-barcode");
        const code = await readPackageBarcode(canvas);
        if (token === run.current) setResult({ draft: numberDraft(code), candidates: [] });
        return;
      }
      const data = await recognizeCard(canvas, (message) => { if (token === run.current) setProgress(message); }, numbersOnly);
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
          ? <div className={`crop-window ${numbersOnly ? "crop-enabled" : ""}`}
              onPointerDown={(event) => {
                if (!numbersOnly || progress || event.button !== 0 || !event.isPrimary) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                start.current = relativePoint(event);
                setResult(null);
              }}
              onPointerMove={drawRegion}
              onPointerUp={(event) => { drawRegion(event); start.current = null; }}
              onPointerCancel={() => { start.current = null; }}>
              <img draggable={false} ref={image} src={preview} alt="선택한 행사카드 사진" onError={() => {
                setError("이 브라우저에서 사진을 열 수 없어요. JPEG 또는 PNG로 다시 선택하세요.");
                setPreview(null);
              }} />
              {numbersOnly && <div className="crop-frame" style={{
                left: `${crop.x * 100}%`, top: `${crop.y * 100}%`,
                width: `${crop.width * 100}%`, height: `${crop.height * 100}%`,
              }} />}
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
        <fieldset className="recognition-mode" disabled={Boolean(progress)}>
          <legend>인식 범위</legend>
          {([["number", "상품번호만"], ["barcode", "포장 바코드"], ["card", "카드 전체"]] as const)
            .map(([value, label]) => <label key={value}>
              <input type="radio" name="ocr-mode" checked={mode === value}
                onChange={() => { setMode(value); setResult(null); setError(""); }} />
              {label}
            </label>)}
        </fieldset>
        {numbersOnly && <div className="form-stack">
          <p className="hint">사진 위를 드래그해 상품번호 한 줄만 감싸세요. 가격이나 행사 문구는 영역 밖에 두세요.</p>
          <details className="crop-adjust">
            <summary>영역 위치·크기 미세 조정</summary>
            {([
              ["x", "가로 위치", 0, 1 - crop.width],
              ["y", "세로 위치", 0, 1 - crop.height],
              ["width", "영역 너비", 0.025, 1 - crop.x],
              ["height", "영역 높이", 0.025, 1 - crop.y],
            ] as const).map(([key, label, min, max]) => <label key={key} className="field">
              {label}
              <input type="range" min={min} max={max} step="any" value={crop[key]} disabled={Boolean(progress)}
                onChange={(event) => {
                  setCrop({ ...crop, [key]: Number(event.currentTarget.value) });
                  setResult(null);
                }} />
            </label>)}
          </details>
        </div>}
        {mode === "barcode" && <p className="hint">검은 막대 전체와 양옆 흰 여백이 사진에 들어오도록 찍으세요. 옆으로 찍은 사진도 읽을 수 있어요.</p>}
        {mode !== "barcode" && <button className="button secondary" disabled={Boolean(progress)} onClick={() => { setAngle((angle + 90) % 360); setResult(null); }}>인식 방향 90° 회전 · {angle}°</button>}
        <button className="button primary" disabled={Boolean(progress)} onClick={recognize}>{mode === "barcode" ? "포장 바코드 읽기" : numbersOnly ? "선택한 번호 읽기" : "사진에서 글자 읽기"}</button>
        {progress && <p role="status">{progress}</p>}
      </>}
      {result && <section className="form-stack" aria-label="사진 인식 결과">
        <p>{result.draft.productCode ? `인식한 상품번호: ${result.draft.productCode}` : mode === "barcode"
          ? "바코드를 읽지 못했어요. 막대와 흰 여백이 선명하게 보이도록 다시 찍거나 상품번호만 모드를 사용하세요."
          : "상품번호를 확정하지 못했어요. 번호 영역을 다시 선택하거나 직접 입력하세요."}</p>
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
