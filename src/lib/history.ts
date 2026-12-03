"use client";

import { useSyncExternalStore } from "react";
import { isGtin13, isProductCode, type ProductDraft, type BarcodeFormat, type SavedBarcode } from "./product";

const storageKey = "promo-barcode.history.v1";
const changeEvent = "promo-barcode:history";
const empty = "[]";

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(changeEvent, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(changeEvent, notify);
  };
}

function snapshot() {
  try {
    return localStorage.getItem(storageKey) ?? empty;
  } catch {
    return empty;
  }
}

function isSaved(value: unknown): value is SavedBarcode {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<SavedBarcode>;
  return typeof item.id === "string" &&
    typeof item.createdAt === "string" && Number.isFinite(Date.parse(item.createdAt)) &&
    typeof item.productCode === "string" && isProductCode(item.productCode) &&
    typeof item.productName === "string" && typeof item.price === "string" &&
    typeof item.promotion === "string" &&
    (item.format === "CODE128" || (item.format === "EAN13" && isGtin13(item.productCode)));
}

function parse(raw: string): SavedBarcode[] {
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter(isSaved) : [];
  } catch {
    return [];
  }
}

function write(records: SavedBarcode[]) {
  localStorage.setItem(storageKey, JSON.stringify(records));
  window.dispatchEvent(new Event(changeEvent));
}

export function useHistory() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => empty);
  return parse(raw);
}

export function saveBarcode(draft: ProductDraft, format: BarcodeFormat, editingId?: string): "saved" | "updated" | "duplicate" | "missing" {
  const records = parse(snapshot());
  const duplicate = records.find((item) => item.productCode === draft.productCode && item.format === format);
  const existing = editingId ? records.find((item) => item.id === editingId) : duplicate;
  if (editingId && !existing) return "missing";
  if (editingId && duplicate && duplicate.id !== editingId) return "duplicate";
  const item = {
    ...draft,
    format,
    id: existing?.id ?? crypto.randomUUID(),
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };
  write([item, ...records.filter((record) => record.id !== item.id)]);
  return existing ? "updated" : "saved";
}

export function deleteBarcode(id: string) {
  write(parse(snapshot()).filter((item) => item.id !== id));
}

export function clearBarcodes() {
  write([]);
}
