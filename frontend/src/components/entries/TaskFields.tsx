import { useState } from "react";
import { Repeat2 } from "lucide-react";
import { todayInJapan } from "@/lib/gardenDates";
import type { Task } from "@/types/task";
import styles from "./EntryForm.module.css";

const presets = [
  ["", "なし"],
  ["1", "毎日"],
  ["3", "3日ごと"],
  ["7", "毎週"],
  ["custom", "日数を指定"],
];

export function readInterval(data: FormData) {
  const preset = data.get("repeat");
  if (!preset) return null;
  const days = Number(preset === "custom" ? data.get("repeat_every_days") : preset);
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    throw new Error("繰り返しは1〜365日の整数で指定してください。");
  }
  return days;
}

export function TaskFields({ task, date }: { task?: Task; date: string }) {
  const interval = String(task?.repeat_every_days ?? "");
  const [preset, setPreset] = useState(presets.some(([key]) => key === interval) ? interval : "custom");
  const [completed, setCompleted] = useState(Boolean(task?.completed_on));
  const [completedDate, setCompletedDate] = useState(task?.completed_on ?? "");
  const generated = Boolean(task?.repeat_generated_at);
  const dateRange = { min: "1000-01-01", max: "9999-12-31" };

  return (
    <>
      <div className={styles.field}>
        <label htmlFor="scheduled_on">
          予定日 {preset && <span className={styles.required}>必須</span>}
        </label>
        <input
          id="scheduled_on"
          name="scheduled_on"
          type="date"
          className={styles.control}
          defaultValue={date}
          required={Boolean(preset)}
          {...dateRange}
        />
      </div>

      <fieldset className={styles.repeat} aria-describedby="repeat-hint">
        <legend><Repeat2 aria-hidden size={17} /> 繰り返し</legend>
        <div className={styles.choices}>
          {presets.map(([key, label]) => (
            <label key={key}>
              <input
                type="radio"
                name="repeat"
                value={key}
                checked={preset === key}
                onChange={() => setPreset(key)}
              />
              {label}
            </label>
          ))}
        </div>
        {preset === "custom" && (
          <div className={styles.custom}>
            <label htmlFor="repeat_every_days">間隔</label>
            <input
              id="repeat_every_days"
              name="repeat_every_days"
              type="number"
              className={styles.control}
              inputMode="numeric"
              defaultValue={interval || "2"}
              min={1}
              max={365}
              step={1}
              required
            />
            日ごと（1〜365日）
          </div>
        )}
        <p id="repeat-hint" className={styles.hint}>
          {generated
            ? "次の作業は作成済みです。この記録を変更したり再度完了したりしても、次の予定は変わりません。次回以降の変更は、次の作業を編集してください。"
            : preset
              ? "完了すると、予定日を起点に完了日より後の予定を1件作ります。過ぎた回は飛ばします。"
              : "水やりや追肥など、定期的な作業に使えます。"}
        </p>
      </fieldset>

      <div className={styles.completion}>
        <label className={styles.checkbox}>
          <input
            id="completed"
            name="completed"
            type="checkbox"
            checked={completed}
            onChange={(event) => {
              setCompleted(event.target.checked);
              if (event.target.checked && !completedDate) setCompletedDate(todayInJapan());
            }}
          />
          完了した作業として記録する
        </label>
        {completed && (
          <div className={styles.field}>
            <label htmlFor="completed_on">完了日 <span className={styles.required}>必須</span></label>
            <input
              id="completed_on"
              name="completed_on"
              type="date"
              className={styles.control}
              value={completedDate}
              onChange={(event) => setCompletedDate(event.target.value)}
              {...dateRange}
              required
            />
          </div>
        )}
      </div>
    </>
  );
}
