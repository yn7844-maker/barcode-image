import { HistoryList } from "@/components/history-list";
import { PageHeading } from "@/components/page-heading";

export const metadata = { title: "바코드 목록" };

export default async function HistoryPage({ searchParams }: { searchParams: Promise<{ scan?: string }> }) {
  const { scan } = await searchParams;
  return (
    <>
      <PageHeading title="바코드 목록" description="이 브라우저에 저장된 바코드입니다." />
      <HistoryList key={scan} initialId={scan} />
    </>
  );
}
