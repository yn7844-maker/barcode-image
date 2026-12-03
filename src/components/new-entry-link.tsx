"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { useDraft } from "./draft";

export function NewEntryLink(props: ComponentProps<typeof Link>) {
  const { setDraft, setEditing } = useDraft();
  return <Link {...props} onClick={() => {
    setEditing(null);
    setDraft({ productCode: "", productName: "", price: "", promotion: "" });
  }} />;
}
