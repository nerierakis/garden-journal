"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

import Breadcrumbs from "@/components/breadcrumbs";
import { PhotoView } from "@/components/entries/PhotoView";
import { creationTime, displayDate, repeatLabel } from "@/lib/gardenDates";
import { Plus } from "lucide-react";

import {
  getPlantDetail,
  archivePlant,
  restorePlant,
} from "@/lib/api/plants";

import type { PlantDetailResponse } from "@/types/plant";
import { updateTaskCompletion } from "@/lib/api/tasks";
import { careFields } from "@/components/plants/careFields";

// 詳細画面
export default function PlantDetailPage() {
  return (
    <Suspense fallback={<p>読み込み中...</p>}>
      <PlantDetailContent />
    </Suspense>
  );
}

function PlantDetailContent() {

  // URLから品目IDを取得
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [filter, setFilter] = useState("");
  const [ascending, setAscending] = useState(false);

  const [data, setData] = useState<PlantDetailResponse | null>(null);
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let current = true;
    getPlantDetail(id).then(result => {
      if (current) {
        setData(result);
        setError("");
      }
    }).catch(err => {
      if (current) setError(err instanceof Error ? err.message : "品目の取得に失敗しました");
    });
    return () => { current = false; };
  }, [id]);

  if (error) {
    return (
      <main className="garden-width plant-detail">
        <p role="alert" className="garden-error">{error}</p>
        <Link href="/plants/plants?tab=plants" className="garden-link">品目一覧に戻る</Link>
      </main>
    );
  }
  if (!data || data.plant.id !== id) {
    return <main className="empty-state" role="status">読み込み中…</main>;
  }

  const isArchived = !!data.plant.archived_at;
  const plant = { ...data.plant, status: isArchived ? "栽培終了" : "栽培中" };

  // 完了・再開・栽培終了後は次回の予定と履歴を含めて読み直す。
  async function applyChange(save: () => Promise<unknown>) {
    if (processing) return;
    setProcessing(true);
    setActionError("");
    try {
      await save();
      setData(await getPlantDetail(id));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "更新できませんでした");
    } finally {
      setProcessing(false);
    }
  }

  function handleTaskCompletion(taskId: number, completed: boolean) {
    return applyChange(() => updateTaskCompletion(taskId, completed));
  }

  function handleArchive() {
    const action = isArchived ? "再開" : "終了";
    if (window.confirm(`「${plant.name}」の栽培を${action}しますか？`)) {
      return applyChange(() => isArchived ? restorePlant(id) : archivePlant(id));
    }
  }

  // 品目詳細情報
  const detail = data.detail;

  // 基本情報の表示用配列
  const plantInfo = [
    {
      label: "植付日",
      value: plant.planted_on?.replaceAll("-", "/") ?? "未設定",
    },
    {
      label: "分類",
      value: plant.category ?? "未設定",
    },
    {
      label: "地域",
      value: detail?.region ?? "未設定",
    },
    {
      label: "栽培形態",
      value: plant.cultivation_method ?? "未設定",
    },
    {
      label: "栽培場所",
      value: plant.location ?? "未設定",
    },
    {
      label: "日当たり",
      value: detail?.sunlight ?? "未設定",
    },
    {
      label: "収穫の目安",
      value: data.harvest_months.length > 0
        ? data.harvest_months.map(m => `${m}月`).join("・")
        : "未設定",
    },
    {
      label: "開花時期",
      value: detail?.flowering_period ?? "未設定",
    },
  ];

  const records = data.records.filter(record => !filter || filter === record.kind);
  if (ascending) records.reverse();

  return (
    <main className="garden-width plant-detail">
      <Breadcrumbs label={isArchived ? "アーカイブ" : "品目一覧"}
        href={isArchived ? "/plants/plants?tab=archive" : "/plants/plants?tab=plants"}
        currentLabel={plant.name} />
      <div className="garden-row garden-title">
        <h1>{plant.name} <small>{plant.status}</small></h1>
        <div className="garden-actions">
          <Link className="garden-button" href={`/plants/${plant.id}/edit`}>品目を編集</Link>
          <button className="garden-button" disabled={processing} onClick={handleArchive}>
            {isArchived ? "栽培を再開" : "栽培を終了"}
          </button>
        </div>
      </div>
      {actionError && <p className="garden-error" role="alert">{actionError}</p>}
      <div className="detail-columns">
        <aside className="garden-box">
          <h2>栽培情報</h2>
          <dl className="garden-facts">
            {plantInfo.map(({ label, value }) => (
              <div key={label} className="contents"><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
          <details className="care-notes">
            <summary>育て方メモ</summary>
            <dl className="garden-facts">
              {careFields.map(field => (
                <div key={field.name} className="contents">
                  <dt>{field.label}</dt>
                  <dd>{detail?.[field.name]?.trim() || "未設定"}</dd>
                </div>
              ))}
            </dl>
          </details>
        </aside>
        <div className="detail-main">
          <section className="garden-box">
            <div className="garden-row">
              <h2>これからの作業 <small>{data.tasks.length}件</small></h2>
              {!isArchived && <Link className="garden-button primary" href={`/tasks/new?plant_id=${id}`}><Plus />作業を追加</Link>}
            </div>
            {!data.tasks.length && <p className="garden-note mt-3">予定されている作業はありません。</p>}
            <ul>
              {data.tasks.map(task => (
                <li key={task.id} className="garden-task">
                  <input id={`task-${task.id}`} type="checkbox" checked={false} disabled={processing || isArchived}
                    aria-label={`${task.title}を完了にする`} onChange={() => handleTaskCompletion(task.id, true)} />
                  <div className="task-copy">
                    <label htmlFor={`task-${task.id}`}>{task.title}</label>
                    <p className="garden-note">
                      {task.scheduled_on ? displayDate(task.scheduled_on) : "予定日未定"}
                      {task.repeat_every_days ? " ・ " + repeatLabel(task.repeat_every_days) : ""}
                    </p>
                    <PhotoView url={task.photo_url} alt={`${task.title}の写真`} />
                  </div>
                  <Link className="garden-link" href={`/tasks/${task.id}/edit`}>編集</Link>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <div className="garden-row">
              <h2>作業・日記の記録</h2>
              {!isArchived && <Link className="garden-button primary" href={`/diaries/new?plant_id=${id}`}><Plus />日記を書く</Link>}
            </div>
            <div className="garden-filter">
              <label>種類
                <select value={filter} onChange={e => setFilter(e.target.value)}>
                  <option value="">すべて</option><option>日記</option><option>作業</option>
                </select>
              </label>
              <label>並び順
                <select value={ascending ? "asc" : "desc"} onChange={e => setAscending(e.target.value === "asc")}>
                  <option value="desc">新しい順</option><option value="asc">古い順</option>
                </select>
              </label>
            </div>
            {!records.length && <p className="garden-note">該当する記録はありません。</p>}
            <ol className="diary-list timeline">
              {records.map(record => (
                <li key={`${record.kind}-${record.id}`} className="garden-box record">
                  <div className="garden-row">
                    <div className="garden-meta">
                      <strong>{record.kind}</strong>
                      <time dateTime={record.date}>{displayDate(record.date)}</time>
                      {record.kind === "日記" && <span>登録 {creationTime(record.created_at)}</span>}
                    </div>
                    <div className="garden-actions">
                      {record.kind === "作業" && !isArchived && (
                        <button className="garden-link" disabled={processing} onClick={() => handleTaskCompletion(record.id, false)}>
                          未完了に戻す
                        </button>
                      )}
                      <Link className="garden-link" href={`/${record.kind === "作業" ? "tasks" : "diaries"}/${record.id}/edit`}>編集</Link>
                    </div>
                  </div>
                  {record.title && <h3 className="font-semibold">{record.title}</h3>}
                  {record.memo && <p className="preserve">{record.memo}</p>}
                  <PhotoView url={record.photo_url} alt={`${plant.name}の${record.kind}の写真`} />
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </main>
  );
}
