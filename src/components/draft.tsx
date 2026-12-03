"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export type { ProductDraft } from "@/lib/product";
import type { ProductDraft, SavedBarcode } from "@/lib/product";

const DraftContext = createContext<{
  draft: ProductDraft | null;
  editing: SavedBarcode | null;
  setEditing: (value: SavedBarcode | null) => void;
  setDraft: (value: ProductDraft) => void;
} | null>(null);

export function DraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<ProductDraft | null>(null);
  const [editing, setEditing] = useState<SavedBarcode | null>(null);
  return <DraftContext value={{ draft, setDraft, editing, setEditing }}>{children}</DraftContext>;
}

export function useDraft() {
  const context = useContext(DraftContext);
  if (!context) throw new Error("DraftProvider is required.");
  return context;
}
