"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BookOpen, CalendarDays, ListChecks, LogOut, Sprout } from "lucide-react";
import { getLoginUser, logout, type LoginUser } from "@/lib/api/auth";

const links = [
  { key: "plants", text: "品目一覧", icon: Sprout },
  { key: "calender", text: "カレンダー", icon: CalendarDays },
  { key: "todo", text: "作業", icon: ListChecks },
  { key: "diaries", text: "日記", icon: BookOpen },
];

export default function GardenHeader() {
  const path = usePathname();
  return path === "/" ? null : <Navigation path={path} />;
}

function Navigation({ path }: { path: string }) {
  const router = useRouter();
  const query = useSearchParams();
  const [user, setUser] = useState<LoginUser | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const tab = query.get("tab");
  const month = query.get("month");
  const active = path === "/plants/plants"
    ? (tab === "archive" ? "plants" : tab === "calendar" || !tab ? "calender" : tab)
    : path.startsWith("/tasks") ? "todo" : path.startsWith("/diaries") ? "diaries" : "plants";

  useEffect(() => {
    let current = true;
    getLoginUser().then(account => {
      if (!current) return;
      if (!account) router.replace("/");
      else setUser(account);
    }).catch(() => {
      if (current) setError("ログイン情報を確認できませんでした。再読み込みしてください。");
    });
    return () => { current = false; };
  }, [router, path]);

  async function signOut() {
    setBusy(true);
    try {
      await logout();
      window.location.replace("/");
    } catch {
      setBusy(false);
      setError("ログアウトできませんでした。もう一度お試しください。");
    }
  }

  return (
    <header className="garden-header">
      <div className="garden-width garden-bar">
        <Link href="/plants/plants?tab=plants" className="garden-logo">
          <Sprout size={24} aria-hidden /> 庭しごと帖
        </Link>
        <nav aria-label="メインメニュー" className="garden-tabs">
          {links.map(({ key, text, icon: Icon }) => (
            <Link key={key} href={`/plants/plants?tab=${key}${month ? "&month=" + encodeURIComponent(month) : ""}`}
              aria-current={active === key ? "page" : undefined}>
              <Icon size={17} aria-hidden />{text}
            </Link>
          ))}
        </nav>
        <div className="garden-account">
          {user && <span>{user.display_name || user.name} さん</span>}
          <button type="button" onClick={signOut} disabled={busy}>
            <LogOut size={16} aria-hidden />{busy ? "処理中…" : "ログアウト"}
          </button>
        </div>
      </div>
      {error && <p role="alert" className="garden-width garden-error">{error}</p>}
    </header>
  );
}
