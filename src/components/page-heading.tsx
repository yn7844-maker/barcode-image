import Link from "next/link";
import { Icon } from "./icon";

export function PageHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="page-heading">
      <Link href="/" className="back-link"><Icon name="back" /> 홈으로</Link>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}
