'use client';
import { useState } from "react";
import Link from "next/link"; /*これ使わないとLinkが動かない */

/*　各画面に配置するぱんくずリスト */
/* memo 他の画面から呼びたい時はexport */
export default function Breadcrumbs(props: { label: string; href: string; currentLabel: string }) {
  return (
   <nav aria-label="パンくずリスト" className="mb-4 text-sm">
        <ol className="flex items-center gap-2">
            <li>
                <Link href={props.href} className="underline">
                    {props.label}
                </Link>
            </li>
            <li aria-current="page">
                <span aria-hidden="true" className="mr-2">/</span>
                {props.currentLabel}
            </li>
        </ol>
    </nav>
  );
}