import { ManualForm } from "@/components/manual-form";
import { PageHeading } from "@/components/page-heading";

export const metadata = { title: "상품번호 직접 입력" };

export default function ManualPage() {
  return (
    <>
      <PageHeading title="상품번호 직접 입력" description="6자리 내부 코드 또는 13자리 상품번호를 입력하세요." />
      <ManualForm />
    </>
  );
}
