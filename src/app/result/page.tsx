import { PageHeading } from "@/components/page-heading";
import { ResultPreview } from "@/components/result-preview";

export const metadata = { title: "바코드 결과" };

export default function ResultPage() {
  return (
    <>
      <PageHeading title="바코드 결과" description="바코드를 스캔하거나 기기에 저장하세요." />
      <ResultPreview />
    </>
  );
}
