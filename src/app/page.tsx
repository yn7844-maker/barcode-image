import { NewEntryLink } from "@/components/new-entry-link";
import { RecentBarcodes } from "@/components/history-list";
import Link from "next/link";
import { Icon } from "@/components/icon";

export default function Home() {
  return (
    <>
      <section className="hero">
        <div>
          <h1>행사상품<br />바코드 변환</h1>
          <p>행사카드를 촬영하거나 상품번호를 입력하세요.</p>
        </div>
        <div className="hero-mark" aria-hidden="true"><Icon name="scan" /></div>
      </section>

      <section className="actions" aria-label="상품 정보 입력 방법">
        <Link href="/capture" className="action-primary">
          <span className="icon-tile"><Icon name="camera" /></span>
          <span><strong>행사카드 촬영</strong><small>카메라로 행사카드 찍기</small></span>
          <span className="ml-auto"><Icon name="arrow" /></span>
        </Link>
        <div className="grid grid-cols-2 gap-3">
          <Link href="/capture?mode=library" className="action-secondary">
            <span className="icon-tile orange"><Icon name="image" /></span>
            <strong>사진첩에서 선택</strong>
          </Link>
          <NewEntryLink href="/manual" className="action-secondary">
            <span className="icon-tile green"><Icon name="keyboard" /></span>
            <strong>상품번호 직접 입력</strong>
          </NewEntryLink>
        </div>
      </section>

      <section className="recent" aria-labelledby="recent-title">
        <div className="section-heading">
          <h2 id="recent-title">최근 바코드</h2>
          <Link href="/history">전체 목록 <Icon name="arrow" /></Link>
        </div>
        <RecentBarcodes />
      </section>

      <details className="notice">
        <summary><Icon name="info" /> 바코드 사용 시 유의사항</summary>
        <p>화면을 스캔하기 전에 상품번호를 다시 확인하세요. 실제 사용 전 점포 스캐너와 상품 조회 시스템에서 읽히는지 확인해야 합니다.</p>
      </details>
    </>
  );
}
