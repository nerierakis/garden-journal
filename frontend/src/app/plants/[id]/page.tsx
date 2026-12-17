"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";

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

  // 品目詳細データ
  const [data, setData] =
    useState<PlantDetailResponse | null>(null);

  // 読み込み状態
  const [loading, setLoading] = useState(true);

  // エラーメッセージ
  const [error, setError] =
    useState<string | null>(null);

    // 栽培状態の変更処理中
    const [processing, setProcessing] = useState(false);

    // 栽培状態変更時のエラー
    const [actionError, setActionError] =
    useState<string | null>(null);

  // 品目詳細取得
  useEffect(() => {

    let ignore = false;

    const fetchDetail = async () => {

      try {

        const result = await getPlantDetail(id);

        if (!ignore) {
          setData(result);
          setError(null);
        }

      } catch (err) {

        if (!ignore) {
          setError(
            err instanceof Error
              ? err.message
              : "品目詳細の取得に失敗しました"
          );
        }

      } finally {

        if (!ignore) {
          setLoading(false);
        }

      }

    };

    fetchDetail();

    return () => {
      ignore = true;
    };

  }, [id]);

  // 読み込み中
  if (loading) {
    return (
      <main className="p-8">
        読み込み中...
      </main>
    );
  }

  // エラー発生時
  if (error || !data) {
    return (
      <main className="space-y-4 p-8">

        <p className="text-destructive">
          {error ?? "品目が見つかりません"}
        </p>

        <Link
          href="/plants/plants?tab=plants"
          className="underline"
        >
          品目一覧に戻る
        </Link>

      </main>
    );
  }

  // 品目基本情報
  const plant = {
    ...data.plant,
    status: data.plant.archived_at
      ? "栽培終了"
      : "栽培中",
  };

  // 栽培終了済みかどうか
const isArchived = !!plant.archived_at;

// 作業完了・未完了切り替え処理
const handleTaskCompletion = async (
    taskId: number,
    completed: boolean
) => {

    // 二重送信防止
    if (processing) return;

    try {

        setProcessing(true);
        setActionError(null);

        // 作業完了状態を更新
        await updateTaskCompletion(taskId, completed);

        // 最新の品目詳細を取得
        const result = await getPlantDetail(plant.id);

        // 画面に反映
        setData(result);

    } catch (err) {

        setActionError(
            err instanceof Error
                ? err.message
                : "作業状態の変更に失敗しました"
        );

    } finally {

        setProcessing(false);

    }
};


// 栽培終了・復元処理
const handleArchive = async () => {

  // 二重送信防止
  if (processing) return;

  // 確認メッセージ
  const message = isArchived
    ? `「${plant.name}」の栽培を再開しますか？`
    : `「${plant.name}」の栽培を終了しますか？`;

  // キャンセル時は処理を終了
  if (!window.confirm(message)) return;

  try {

    setProcessing(true);
    setActionError(null);

    if (isArchived) {

      // 栽培再開
      await restorePlant(plant.id);

    } else {

      // 栽培終了
      await archivePlant(plant.id);

    }

    // 最新の品目情報を再取得
    const result = await getPlantDetail(plant.id);

    // 画面に反映
    setData(result);

  } catch (err) {

    setActionError(
      err instanceof Error
        ? err.message
        : "栽培状態の変更に失敗しました"
    );

  } finally {

    setProcessing(false);

  }
};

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

  // 作業予定
  const tasks = data.tasks.map(task => ({
    ...task,
    date: task.scheduled_on?.replaceAll("-", "/") ?? "未定",
  }));

  // 作業・日記の記録
  const records = data.records.map(record => ({
    ...record,
    date: record.date.slice(0, 10).replaceAll("-", "/"),
  }));


    return (
        <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8">
            {/* パンくず・品目名・編集ボタン */}
            <header className="space-y-3">
                <nav
                    aria-label="パンくず"
                    className="flex flex-wrap gap-2 text-sm text-muted-foreground"
                >
                    <Link href="/">ホーム</Link>
                    <span aria-hidden="true">/</span>
                   <Link href="/plants/plants?tab=plants">
                    品目一覧
                    </Link>
                    <span aria-hidden="true">/</span>
                    <span aria-current="page">{plant.name}</span>
                </nav>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                        <h1 className="text-2xl font-bold">{plant.name}</h1>
                        <Badge variant="secondary">{plant.status}</Badge>
                    </div>

                <div className="flex flex-wrap items-center gap-3">

                {/* 栽培終了・復元ボタン */}
                <Button
                    type="button"
                    variant="outline"
                    onClick={handleArchive}
                    disabled={processing}
                    className={
                    isArchived
                        ? "border-emerald-600 text-emerald-700"
                        : "border-orange-500 text-orange-600"
                    }
                >
                    {processing
                    ? "処理中..."
                    : isArchived
                        ? "栽培再開"
                        : "栽培終了"
                    }
                </Button>

                {/* 品目編集ボタン */}
                <Link
                    href={`/plants/${plant.id}/edit`}
                    className={buttonVariants({ variant: "outline" })}
                >
                    品目を編集
                </Link>

                </div>
                </div>
            </header>

            {/* 栽培状態変更時のエラー */}
            {actionError && (
                <p role="alert" className="text-sm text-red-600">
                    {actionError}
                </p>
            )}
            {/* ここから左1：右2 */}
            <div className="grid items-start gap-6 lg:grid-cols-3">
                <aside>
                    <Card>
                        <CardContent className="space-y-6">
                            <section>
                                <h2 className="mb-4 text-xl font-semibold">
                                    栽培情報
                                </h2>

                                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
                                    {plantInfo.map(({ label, value }) => (
                                        <div key={label} className="contents">
                                            <dt className="text-muted-foreground">
                                                {label}
                                            </dt>
                                            <dd>{value}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </section>

                            <section className="space-y-3 border-t pt-5">
                                <h2 className="text-xl font-semibold">
                                    育て方メモ
                                </h2>
                                <dl className="space-y-3 text-sm">
                                {careFields.map(field => (
                                    <div key={field.name}>
                                    <dt className="text-muted-foreground">
                                        {field.label}
                                    </dt>
                                    <dd className="mt-1 whitespace-pre-wrap wrap-anywhere">
                                        {detail?.[field.name]?.trim() || "未設定"}
                                    </dd>
                                    </div>
                                ))}
                                </dl>
                            </section>
                        </CardContent>
                    </Card>
                </aside>

                {/* 右側は、この中で上から順に並べる */}
                <div className="min-w-0 space-y-6 lg:col-span-2">
                    <Card>
                        <CardContent>
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <h2 className="text-xl font-semibold">
                                    これからの作業
                                </h2>
                                <Link
                                    href={`/tasks/new?plant_id=${plant.id}`}
                                    className={buttonVariants({ variant: "outline" })}
                                >
                                    ＋ 作業
                                </Link>
                            </div>

                            <ul className="divide-y">
                                {tasks.length === 0 && (
                                <li className="py-3 text-sm text-muted-foreground">
                                    予定されている作業はありません。
                                </li>
                                )}
                                {tasks.map((task) => (
                                    <li
                                        key={task.id}
                                        className="grid grid-cols-[auto_auto_1fr_auto] items-center gap-3 py-3 text-sm"
                                    >
                                        <Checkbox
                                            id={`task-${task.id}`}
                                            aria-label={`${task.title}を完了にする`}
                                            checked={false}
                                            disabled={processing}
                                            onCheckedChange={(checked) =>
                                                handleTaskCompletion(task.id, checked === true)
                                            }
                                        />
                                        <span className="text-muted-foreground">
                                            {task.date}
                                        </span>
                                        <label htmlFor={`task-${task.id}`}>
                                            {task.title}
                                        </label>
                                        <Link
                                            href={`/tasks/${task.id}/edit`}
                                            className="underline underline-offset-4"
                                        >
                                            編集
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                    </Card>

                    <section className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 className="text-xl font-semibold">
                                作業・日記の記録
                            </h2>
                            <div className="flex gap-2">
                                <Button variant="outline" size="sm">すべて</Button>
                                <Link
                                href={`/diaries/new?plant_id=${plant.id}`}
                                className={buttonVariants({ size: "sm" })}
                                >
                                ＋ 日記
                                </Link>
                            </div>
                        </div>

                        {/* 左の縦線と、各記録の丸印 */}
                        <ol className="ml-2 space-y-4 border-l pl-5">
                            {records.length === 0 && (
                            <li className="py-3 text-sm text-muted-foreground">
                                まだ記録がありません。
                            </li>
                            )}
                            {records.map((record) => (
                                <li
                                    key={`${record.kind}-${record.id}`}
                                    className="relative"
                                    >
                                    <span
                                        aria-hidden="true"
                                        className="absolute -left-[1.625rem] top-5 size-3 rounded-full border bg-background"
                                    />
                                    <Card>
                                        <CardContent className="space-y-2">
                                            <div className="flex flex-wrap items-center gap-3">
                                                <Badge variant="outline">
                                                    {record.kind}
                                                </Badge>
                                                <span className="text-sm text-muted-foreground">
                                                    {record.date}
                                                </span>
                                                {record.kind === "作業" ? (

                                                <div className="ml-auto flex gap-2">

                                                    {/* 未完了に戻す */}
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        disabled={processing}
                                                        onClick={() =>
                                                            handleTaskCompletion(record.id, false)
                                                        }
                                                    >
                                                        未完了に戻す
                                                    </Button>

                                                    {/* 作業編集 */}
                                                    <Link
                                                        href={`/tasks/${record.id}/edit`}
                                                        className={buttonVariants({
                                                            variant: "ghost",
                                                            size: "sm",
                                                        })}
                                                    >
                                                        編集
                                                    </Link>

                                                </div>

                                            ) : (

                                                <Link
                                                href={`/diaries/${record.id}/edit`}
                                                className={buttonVariants({
                                                    variant: "ghost",
                                                    size: "sm",
                                                    className: "ml-auto",
                                                })}
                                                >
                                                編集
                                                </Link>

                                            )}
                                            </div>
                                            {record.title && (
                                                <h3 className="font-semibold">
                                                    {record.title}
                                                </h3>
                                            )}
                                            <p className="text-sm">{record.memo}</p>
                                        </CardContent>
                                    </Card>
                                </li>
                            ))}
                        </ol>
                    </section>
                </div>
            </div>
        </main>
    );
}