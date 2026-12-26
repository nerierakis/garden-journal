"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Plus } from "lucide-react";
import { getPlants } from "@/lib/api/plants";
import { getTasks, updateTaskCompletion } from "@/lib/api/tasks";
import { getDiaries } from "@/lib/api/diaries";
import { displayDate, todayInJapan } from "@/lib/gardenDates";
import { DiaryList, PlantList, TaskList } from "@/components/plants/GardenLists";
import GardenCalendar from "@/components/plants/GardenCalendar";
import type { Task } from "@/types/task";
import type { Plant } from "@/types/plant";
import type { Diary } from "@/types/diary";

export default function PlantsPage() {
  return (
    <Suspense fallback={<p className="empty-state">読み込み中…</p>}>
      <GardenHome />
    </Suspense>
  );
}

async function loadOverview() {
  const [active, archive, tasks] = await Promise.all([getPlants(), getPlants(true), getTasks()]);
  return { plants: [...active, ...archive], tasks };
}

function GardenHome() {
  const query = useSearchParams();
  const router = useRouter();
  // 既存のブックマークの calender と正しい綴りの calendar をどちらも受け付ける。
  const tab = query.get("tab");
  const showCalendar = !["todo", "plants", "archive", "diaries"].includes(tab ?? "");
  const showDiaries = tab === "diaries";
  const [today, setToday] = useState("");
  const [overview, setOverview] = useState<{ plants: Plant[]; tasks: Task[] } | null>(null);
  const [diaries, setDiaries] = useState<Diary[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const refreshDate = () => setToday(todayInJapan());
    refreshDate();
    const timer = setInterval(refreshDate, 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let current = true;
    const load = async () => {
      try {
        const [result, entries] = await Promise.all([loadOverview(), showDiaries ? getDiaries() : null]);
        if (current) {
          setOverview(result);
          setDiaries(entries);
          setError("");
        }
      } catch (err) {
        if (current) setError(err instanceof Error ? err.message : "読み込みに失敗しました");
      }
    };
    load();
    return () => { current = false; };
  }, [showDiaries, retry]);

  async function toggleTask(id: number, value: boolean) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await updateTaskCompletion(id, value);
      // 完了時に作成された次回分と品目カードの「次の作業」も同時に更新する。
      setOverview(await loadOverview());
    } catch (err) {
      setError(err instanceof Error ? err.message : "更新できませんでした");
    } finally {
      setBusy(false);
    }
  }

  const currentMonth = today.slice(0, 7);
  const urlMonth = query.get("month");
  const month = urlMonth && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(urlMonth) ? urlMonth : currentMonth;
  const date = month === currentMonth ? today : "";
  const taskUrl = showCalendar
    ? `/tasks/new?scheduled_on=${date}&from=calendar&month=${month}`
    : "/tasks/new?from=todo";
  const changeMonth = (value: string) => {
    router.replace(`/plants/plants?tab=calender&month=${value}`, { scroll: false });
  };

  return (
    <main className="garden-width garden-home">
      <div className="garden-row garden-title">
        <h1>今月の庭しごと</h1>
        <nav className="garden-actions" aria-label="新規登録">
          <Link className={`garden-button ${tab === "plants" || tab === "archive" ? "primary" : ""}`} href="/plants/new"><Plus />品目を登録</Link>
          <Link className={`garden-button ${tab === "todo" || showCalendar ? "primary" : ""}`} href={taskUrl}><Plus />作業を追加</Link>
          <Link className={`garden-button ${showDiaries ? "primary" : ""}`} href="/diaries/new?from=diaries"><Plus />日記を書く</Link>
        </nav>
      </div>
      {error && <div className="garden-error" role="alert">{error} <button className="garden-link" onClick={() => setRetry(n => n + 1)}>再読み込み</button></div>}
      {overview && today ? (
        <>
          <Summary plants={overview.plants} tasks={overview.tasks} today={today} />
          {showCalendar && <GardenCalendar month={month} today={today} tasks={overview.tasks} onMonthChange={changeMonth} />}
          {(tab === "plants" || tab === "archive") && <PlantList key={tab} plants={overview.plants} archived={tab === "archive"} />}
          {tab === "todo" && <TaskList tasks={overview.tasks} today={today} busy={busy} onToggle={toggleTask} />}
          {showDiaries && (diaries ? <DiaryList diaries={diaries} /> : !error && <p className="empty-state">日記を読み込み中…</p>)}
        </>
      ) : !error && <p className="empty-state">読み込み中…</p>}
    </main>
  );
}

function Summary({ plants, tasks, today }: { plants: Plant[]; tasks: Task[]; today: string }) {
  const month = today.slice(0, 7);
  const upcoming = tasks.filter(t => !t.completed_on && t.scheduled_on?.startsWith(month))
    .sort((a, b) => (a.scheduled_on ?? "").localeCompare(b.scheduled_on ?? ""));
  const harvest = plants.filter(p => !p.archived_at && p.harvest_months.includes(Number(month.slice(5))));
  return (
    <aside className="garden-summary" aria-label="今月の予定">
      <section className="garden-box">
        <div className="garden-row">
          <h2>今月のTODO <small>{upcoming.length}件</small></h2>
          <Link className="garden-link" href="/plants/plants?tab=todo">すべて見る</Link>
        </div>
        <ul>
          {upcoming.map(t => <li key={t.id}>
            <Link href={`/tasks/${t.id}/edit?from=todo`}>
              <time>{displayDate(t.scheduled_on).slice(5)}</time>
              <span>{t.title}（{t.plant.name}）</span>
              {t.scheduled_on && t.scheduled_on < today && <small className="late">期限切れ</small>}
            </Link>
          </li>)}
          {!upcoming.length && <li className="garden-note">未完了の作業はありません。</li>}
        </ul>
      </section>
      <section className="garden-box">
        <h2>今月の収穫 <small>{harvest.length}件</small></h2>
        <ul>
          {harvest.map(p => <li key={p.id}><Link href={`/plants/${p.id}`}>
            <span>{p.name}</span><small>{p.harvest_months.map(m => `${m}月`).join("・")}</small>
          </Link></li>)}
          {!harvest.length && <li className="garden-note">収穫予定の品目はありません。</li>}
        </ul>
      </section>
    </aside>
  );
}
