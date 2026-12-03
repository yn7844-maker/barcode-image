import { CapturePicker } from "@/components/capture-picker";
import { PageHeading } from "@/components/page-heading";

export const metadata = { title: "행사카드 사진" };

export default async function CapturePage({ searchParams }: {
  searchParams: Promise<{ mode?: string | string[] }>;
}) {
  const library = (await searchParams).mode === "library";
  return (
    <>
      <PageHeading title={library ? "사진첩에서 선택" : "행사카드 촬영"}
        description="상품번호가 잘 보이는 행사카드 사진을 준비하세요." />
      <CapturePicker libraryFirst={library} />
    </>
  );
}
