import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus, Repeat2, Check } from "lucide-react";
import type { Task } from "@/types/task";
import { calendarGrid, shiftMonth } from "@/lib/gardenDates";

type Props = {
  month: string;
  today: string;
  tasks: Task[];
  onMonthChange: (month: string) => void;
};

export default function GardenCalendar({ month, today, tasks, onMonthChange }: Props) {
  const byDay = new Map<string, Task[]>();
  for (const task of tasks) {
    const date = task.scheduled_on;
    if (!date?.startsWith(month)) continue;
    const group = byDay.get(date) ?? [];
    group.push(task);
    byDay.set(date, group);
  }

  return (
    <section aria-label="月間カレンダー">
      <div className="garden-row calendar-heading">
        <h2 aria-live="polite">{month.slice(0, 4)}年{Number(month.slice(5))}月</h2>
        <div className="garden-actions">
          <button className="garden-button" onClick={() => onMonthChange(shiftMonth(month, -1))} aria-label="前月"><ChevronLeft size={18} /></button>
          <button className="garden-button" onClick={() => onMonthChange(today.slice(0, 7))}>今月</button>
          <button className="garden-button" onClick={() => onMonthChange(shiftMonth(month, 1))} aria-label="翌月"><ChevronRight size={18} /></button>
        </div>
      </div>
      <p className="garden-note">日付を押して作業を追加、予定を押して編集できます。</p>
      <div className="month-grid">
        {Array.from("日月火水木金土", day => <div key={day} className="weekday">{day}</div>)}
        {calendarGrid(month).map((date, index) => {
          if (!date) return <div key={index} className="off-day" aria-hidden />;
          return (
            <div key={date} className={date === today ? "day today" : "day"}>
              {/* 日付と空白部分は登録、予定の見出しは編集。リンク同士は入れ子にしない。 */}
              <Link className="add-on-day" prefetch={false}
                href={`/tasks/new?scheduled_on=${date}&from=calendar&month=${month}`}
                aria-label={`${date}の作業を登録する`} aria-current={date === today ? "date" : undefined}>
                <span>{Number(date.slice(8))}</span><Plus size={15} aria-hidden />
              </Link>
              {byDay.get(date)?.map(task => {
                const state = task.completed_on ? "完了" : date < today ? "期限切れ" : "予定";
                return (
                  <Link key={task.id} className="calendar-event" data-status={state}
                    prefetch={false} href={`/tasks/${task.id}/edit?from=calendar&month=${month}`}
                    title={`${task.title}（${task.plant.name}・${state}）`}
                    aria-label={`${task.title} ${task.plant.name} ${state}を編集`}>
                    <span>{task.completed_on ? <Check size={12} /> : task.repeat_every_days ? <Repeat2 size={12} /> : null}{task.title}</span>
                    <small>{task.plant.name}</small>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </div>
    </section>
  );
}
