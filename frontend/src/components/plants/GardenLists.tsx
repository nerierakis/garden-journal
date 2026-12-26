import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Repeat2 } from "lucide-react";
import { PhotoView } from "@/components/entries/PhotoView";
import { plantLocations } from "./plantLocations";
import { creationTime, displayDate, repeatLabel } from "@/lib/gardenDates";
import type { Plant } from "@/types/plant";
import type { Task } from "@/types/task";
import type { Diary } from "@/types/diary";

export function PlantList({ plants, archived }: { plants: Plant[]; archived: boolean }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [place, setPlace] = useState("");
  const visible = plants.filter(p =>
    p.name.includes(search.trim()) && !!p.archived_at === archived &&
    (!category || p.category === category) && (!place || p.location === place)
  );
  const locations = [...new Set([...plantLocations, ...plants.flatMap(p => p.location ? [p.location] : [])])];
  const categories = [...new Set(["果樹", "野菜", "ハーブ", ...plants.flatMap(p => p.category ? [p.category] : [])])];

  return (
    <section>
      <div className="garden-row">
        <h2>{archived ? "栽培を終了した品目" : "栽培中の品目"} <small>{visible.length}件</small></h2>
        <Link className="garden-link" href={archived ? "/plants/plants?tab=plants" : "/plants/plants?tab=archive"}>
          {archived ? "栽培中に戻る" : "アーカイブ"} <ChevronRight size={15} aria-hidden />
        </Link>
      </div>
      <div className="garden-filter">
        <label className="search-field">品目を検索
          <input type="search" placeholder="品目名を入力" value={search} onChange={e => setSearch(e.target.value)} />
        </label>
        <label>分類
          <select value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">すべて</option>
            {categories.map(v => <option key={v}>{v}</option>)}
          </select>
        </label>
        <label>栽培場所
          <select value={place} onChange={e => setPlace(e.target.value)}>
            <option value="">すべて</option>
            {locations.map(v => <option key={v}>{v}</option>)}
          </select>
        </label>
      </div>
      <div className="plant-cards">
        {visible.map(p => (
          <Link key={p.id} className="garden-box plant-card" href={`/plants/${p.id}`}>
            <h3>{p.name}<ChevronRight size={18} aria-hidden /></h3>
            <p className="garden-note">{[p.category, p.location, p.cultivation_method].filter(Boolean).join("・") || "未分類"}</p>
            <dl className="garden-facts">
              <dt>植付日</dt><dd>{displayDate(p.planted_on)}</dd>
              <dt>収穫時期</dt><dd>{p.harvest_months.map(m => `${m}月`).join("・") || "未設定"}</dd>
            </dl>
            <p className="next-job">{archived ? "栽培終了" : p.next_task
              ? `次の作業　${displayDate(p.next_task.scheduled_on)}　${p.next_task.title}` : "次の作業はありません"}</p>
          </Link>
        ))}
      </div>
      {!visible.length && <p className="empty-state">{!plants.length
        ? "まず「品目を登録」から育てている植物を追加しましょう。"
        : "条件に合う品目はありません。"}</p>}
    </section>
  );
}

type TaskListProps = {
  tasks: Task[];
  today: string;
  busy: boolean;
  onToggle: (id: number, checked: boolean) => void;
};

export function TaskList({ tasks, today, busy, onToggle }: TaskListProps) {
  const [day, setDay] = useState("");
  const [status, setStatus] = useState("");
  const visible = tasks.filter(t => (!day || t.scheduled_on === day) &&
    (!status || (status === "完了") === !!t.completed_on));

  return (
    <section>
      <h2>作業一覧 <small>{visible.length}件</small></h2>
      <div className="garden-filter">
        <label>予定日<input type="date" value={day} onChange={e => setDay(e.target.value)} /></label>
        <label>状態
          <select value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">すべて</option><option>未完了</option><option>完了</option>
          </select>
        </label>
        {(day || status) && <button className="garden-link" onClick={() => { setDay(""); setStatus(""); }}>条件をクリア</button>}
      </div>
      {visible.length ? (
        <ul className="garden-box garden-items">
          {visible.map(task => (
            <li className="garden-task" key={task.id}>
              <input type="checkbox" id={`toggle-${task.id}`} disabled={busy} checked={!!task.completed_on}
                onChange={e => onToggle(task.id, e.target.checked)} />
              <div className="task-copy">
                <label htmlFor={`toggle-${task.id}`} className={task.completed_on ? "done" : ""}>{task.title}</label>
                <div className="garden-meta">
                  <Link className="garden-link" href={`/plants/${task.plant_id}`}>{task.plant.name}</Link>
                  {task.scheduled_on ? displayDate(task.scheduled_on) : "予定日未定"}
                  {!!task.repeat_every_days && <span><Repeat2 size={14} /> {repeatLabel(task.repeat_every_days)}</span>}
                  {task.completed_on ? <span>完了日 {displayDate(task.completed_on)}</span>
                    : task.scheduled_on && task.scheduled_on < today && <span className="late">期限切れ</span>}
                </div>
                {task.memo && <p className="garden-note preserve">{task.memo}</p>}
                <PhotoView url={task.photo_url} alt={`${task.title}の写真`} />
              </div>
              <Link className="garden-link" href={`/tasks/${task.id}/edit?from=todo`}>編集</Link>
            </li>
          ))}
        </ul>
      ) : <p className="empty-state">該当する作業はありません。</p>}
    </section>
  );
}

export function DiaryList({ diaries }: { diaries: Diary[] }) {
  const [day, setDay] = useState("");
  const [ascending, setAscending] = useState(false);
  const visible = diaries.filter(d => !day || d.entry_date === day);
  // API は日記の日付、登録時刻、ID の降順。同日の複数件も一つずつ表示する。
  if (ascending) visible.reverse();

  return (
    <section>
      <h2>栽培日記 <small>{visible.length}件</small></h2>
      <div className="garden-filter">
        <label>日記の日付<input type="date" value={day} onChange={e => setDay(e.target.value)} /></label>
        <label>並び順
          <select value={ascending ? "asc" : "desc"} onChange={e => setAscending(e.target.value === "asc")}>
            <option value="desc">新しい順</option><option value="asc">古い順</option>
          </select>
        </label>
        {day && <button className="garden-link" onClick={() => setDay("")}>日付をクリア</button>}
      </div>
      {!visible.length && <p className="empty-state">該当する日記はありません。</p>}
      <ol className="diary-list">
        {visible.map(d => (
          <li key={d.id} className="garden-box">
            <div className="garden-row">
              <div className="garden-meta">
                <time dateTime={d.entry_date}>{displayDate(d.entry_date)}</time>
                <span>登録 {creationTime(d.created_at)}</span>
                <Link className="garden-link" href={`/plants/${d.plant_id}`}>{d.plant.name}</Link>
              </div>
              <Link className="garden-link" href={`/diaries/${d.id}/edit?from=diaries`}>編集</Link>
            </div>
            <p className="preserve">{d.memo}</p>
            <PhotoView url={d.photo_url} alt={`${d.plant.name}の日記の写真`} />
          </li>
        ))}
      </ol>
    </section>
  );
}
