import Link from "next/link";
import { ChevronRight } from "lucide-react";

export default function Breadcrumbs(props: { label: string; href: string; currentLabel: string }) {
  return (
    <nav aria-label="パンくずリスト" className="garden-crumb">
      <Link href={props.href}>{props.label}</Link>
      <ChevronRight size={14} aria-hidden />
      <span aria-current="page">{props.currentLabel}</span>
    </nav>
  );
}
