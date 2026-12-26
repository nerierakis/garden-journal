"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, BookOpen, Check, ClipboardList, Trash2 } from "lucide-react";
import { getPlants } from "@/lib/api/plants";
import { returnTab, todayInJapan, validDate } from "@/lib/gardenDates";
import { createDiary, deleteDiary, getDiaryDetail, updateDiary } from "@/lib/api/diaries";
import { createTask, deleteTask, getTaskDetail, updateTask } from "@/lib/api/tasks";
import type { Plant } from "@/types/plant";
import type { Task } from "@/types/task";
import type { Diary } from "@/types/diary";
import { PhotoField } from "./PhotoField";
import { TaskFields, readInterval } from "./TaskFields";
import styles from "./EntryForm.module.css";

type Props = { kind: "task" | "diary"; edit?: boolean };
type Data = { record?: Task | Diary; plants: Plant[] };
const list = "/plants/plants?tab=plants";

function Loading() {
  return <main className={styles.page} role="status">読み込み中…</main>;
}

export function EntryForm(props: Props) {
  return <Suspense fallback={<Loading />}><RouteForm {...props} /></Suspense>;
}

function RouteForm({ kind, edit }: Props) {
  const { id } = useParams<{ id?: string }>();
  const { bfcacheId } = useRouter();
  const query = useSearchParams();
  return (
    <LoadForm
      key={`${bfcacheId}-${id}-${query}`}
      kind={kind}
      id={edit ? Number(id) : undefined}
    />
  );
}

function LoadForm({ kind, id }: Props & { id?: number }) {
  const query = useSearchParams();
  const source = returnTab(query.get("from"), query.get("month") ?? "", validDate(query.get("scheduled_on")));
  const [data, setData] = useState<Data>();
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        if (id !== undefined && (!Number.isSafeInteger(id) || id < 1)) {
          throw new Error("指定された記録が見つかりません。");
        }
        const [plants, record] = await Promise.all([
          getPlants(false),
          id === undefined ? undefined : kind === "task" ? getTaskDetail(id) : getDiaryDetail(id),
        ]);
        if (!ignore) setData({ plants, record });
      } catch (err) {
        if (!ignore) setError(err instanceof Error ? err.message : "記録を読み込めませんでした。");
      }
    }
    void load();
    return () => { ignore = true; };
  }, [id, kind]);

  if (!error && !data) return <Loading />;
  if (!data || (!data.plants.length && !data.record)) {
    return (
      <main className={styles.page}>
        <Link replace href={source?.href ?? list} className={styles.back}>
          <ArrowLeft size={16} aria-hidden /> {source?.label ?? "品目一覧"}へ戻る
        </Link>
        {error ? <p role="alert" className={styles.error}>{error}</p> : (
          <div className={styles.empty}>
            <h1>栽培中の品目がありません</h1>
            <p>記録をつけるには、品目を登録するか、アーカイブから栽培を再開してください。</p>
            <Link href="/plants/new" className={styles.primary}>品目を登録する</Link>
          </div>
        )}
      </main>
    );
  }
  return <Editor kind={kind} {...data} />;
}

function Editor({ kind, record, plants }: Data & Props) {
  const router = useRouter();
  const query = useSearchParams();
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState<string | null>();
  const [processing, setProcessing] = useState(false);
  const isTask = kind === "task";
  const task = record && "title" in record ? record : undefined;
  const diary = record && "entry_date" in record ? record : undefined;
  const date = validDate(query.get(isTask ? "scheduled_on" : "entry_date"));
  const plantId = record?.plant_id ?? plants.find(p => String(p.id) === query.get("plant_id"))?.id;
  const archived = record && !plants.some(p => p.id === record.plant_id);
  const tab = returnTab(query.get("from"), query.get("month") ?? "", date || task?.scheduled_on || "");
  const back = tab ?? (plantId
    ? { href: `/plants/${plantId}`, label: "品目詳細" }
    : { href: list, label: "品目一覧" });
  const title = (isTask ? "作業" : "日記") + (record ? "を編集" : "を登録");
  const Icon = isTask ? ClipboardList : BookOpen;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || processing) return;
    const form = new FormData(event.currentTarget);
    const plant_id = Number(form.get("plant_id"));
    const memo = String(form.get("memo") ?? "").trim();

    setError("");
    setBusy("save");
    try {
      if (!plants.some(p => p.id === plant_id) && plant_id !== record?.plant_id) {
        throw new Error("品目を選択してください。");
      }
      if (isTask) {
        const title = String(form.get("title") ?? "").trim();
        const scheduled_on = validDate(String(form.get("scheduled_on"))) || null;
        const repeat_every_days = readInterval(form);
        const completed_on = validDate(String(form.get("completed_on"))) || null;
        if (!title) throw new Error("作業名を入力してください。");
        if (repeat_every_days && !scheduled_on) throw new Error("繰り返しには予定日が必要です。");
        if (form.has("completed") && !completed_on) throw new Error("完了日を入力してください。");
        const data = { title, plant_id, scheduled_on, completed_on, repeat_every_days, memo: memo || null, photo };
        if (task) await updateTask(task.id, data);
        else await createTask(data);
      } else {
        const entry_date = validDate(String(form.get("entry_date")));
        if (!entry_date) throw new Error("記録日を入力してください。");
        if (!memo) throw new Error("日記の内容を入力してください。");
        const data = { plant_id, entry_date, memo, photo };
        if (diary) await updateDiary(diary.id, data);
        else await createDiary(data);
      }
      router.replace(tab?.href ?? `/plants/${plant_id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存に失敗しました。");
      setBusy(null);
    }
  }

  async function remove() {
    if (!record || busy || processing) return;
    const name = task ? `「${task.title}」` : "この日記";
    if (!window.confirm(`${name}を削除しますか？\nこの操作は取り消せません。`)) return;
    setBusy("delete");
    setError("");
    try {
      if (isTask) await deleteTask(record.id);
      else await deleteDiary(record.id);
      router.replace(back.href);
    } catch (err) {
      setError(err instanceof Error ? err.message : "削除に失敗しました。");
      setBusy(null);
    }
  }

  return (
    <main className={styles.page}>
      <Link replace href={back.href} className={styles.back}>
        <ArrowLeft size={16} aria-hidden /> {back.label}へ戻る
      </Link>
      <h1><Icon size={27} strokeWidth={1.6} aria-hidden /> {title}</h1>

      <form className={styles.form} onSubmit={save}>
        <fieldset aria-label={title} className={styles.fields} disabled={!!busy}>
          {isTask && (
            <div className={styles.wide}>
              <label htmlFor="title">作業名 <span className={styles.required}>必須</span></label>
              <input
                className={styles.control}
                id="title" name="title" type="text" defaultValue={task?.title}
                placeholder="例：水やり、挿し木の発根を確認" maxLength={255} required
              />
            </div>
          )}
          <div className={styles.field}>
            <label htmlFor="plant_id">品目 <span className={styles.required}>必須</span></label>
            <select className={styles.control} name="plant_id" id="plant_id" defaultValue={plantId ?? ""} required>
              <option value="">品目を選んでください</option>
              {archived && <option value={record.plant_id}>{record.plant.name}（栽培終了）</option>}
              {plants.map(plant => <option key={plant.id} value={plant.id}>{plant.name}</option>)}
            </select>
          </div>
          {isTask ? <TaskFields task={task} date={task ? task.scheduled_on ?? "" : date} /> : (
            <div className={styles.field}>
              <label htmlFor="entry_date">記録日 <span className={styles.required}>必須</span></label>
              <input
                className={styles.control}
                id="entry_date" name="entry_date" type="date" min="1000-01-01" max="9999-12-31"
                defaultValue={diary?.entry_date.slice(0, 10) || date || todayInJapan()} required
              />
            </div>
          )}

          <div className={styles.wide}>
            <label htmlFor="memo">
              {isTask ? "メモ" : <>日記の内容 <span className={styles.required}>必須</span></>}
            </label>
            <textarea
              id="memo" name="memo" className={styles.control} rows={isTask ? 3 : 7}
              maxLength={10000} required={!isTask} defaultValue={record?.memo ?? ""}
              placeholder={isTask ? "手順や、次に確認したいことなど" : "今日の変化や、収穫の感想を残しましょう。"}
            />
          </div>

          <PhotoField
            original={record?.photo_url} photo={photo} onChange={setPhoto}
            processing={processing} onProcessing={setProcessing} disabled={!!busy}
          />
          {error && <p className={styles.error} role="alert">{error}</p>}
        </fieldset>

        <div className={styles.actions}>
          {record && (
            <button type="button" className={styles.remove} onClick={remove} disabled={!!busy || processing}>
              <Trash2 aria-hidden size={16} /> {busy === "delete" ? "削除中…" : "削除"}
            </button>
          )}
          <button type="button" className={styles.secondary} disabled={!!busy} onClick={() => router.replace(back.href)}>
            キャンセル
          </button>
          <button type="submit" className={styles.primary} disabled={!!busy || processing}>
            <Check aria-hidden size={18} />
            {busy === "save" ? "保存中…" : record ? "更新する" : "登録する"}
          </button>
        </div>
      </form>
    </main>
  );
}
