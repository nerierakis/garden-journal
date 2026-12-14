"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";

import { getPlants } from "@/lib/api/plants";
import {
  getDiaryDetail,
  updateDiary,
  deleteDiary,
} from "@/lib/api/diaries";

import type { Plant } from "@/types/plant";
import type { DiaryInput } from "@/types/diary";

import Breadcrumbs from "@/components/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

export default function EditDiaryPage() {
  return (
    <Suspense fallback={<p>読み込み中...</p>}>
      <EditDiaryForm />
    </Suspense>
  );
}

function EditDiaryForm() {
  const router = useRouter();
  const params = useParams<{ id: string }>();

  // URLから日記IDを取得
  const diaryId = Number(params.id);

  // 品目一覧
  const [plants, setPlants] = useState<Plant[]>([]);

  // 編集前の品目ID
  const [originalPlantId, setOriginalPlantId] = useState(0);

  // 入力項目
  const [plantId, setPlantId] = useState("");
  const [entryDate, setEntryDate] = useState("");
  const [memo, setMemo] = useState("");

  // 処理状態
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // エラーメッセージ
  const [error, setError] = useState<string | null>(null);

  // 初期表示
  useEffect(() => {
    let ignore = false;

    async function fetchData() {
      try {
        // 日記と品目一覧を同時に取得
        const [diary, activePlants, archivedPlants] =
          await Promise.all([
            getDiaryDetail(diaryId),
            getPlants(false),
            getPlants(true),
          ]);

        if (ignore) return;

        // 栽培中の品目と現在の日記の品目を表示
        const selectablePlants = [
          ...activePlants,
          ...archivedPlants.filter(
            plant => plant.id === diary.plant_id
          ),
        ];

        setPlants(selectablePlants);

        // 登録済みデータをフォームに反映
        setOriginalPlantId(diary.plant_id);
        setPlantId(String(diary.plant_id));
        setEntryDate(diary.entry_date.slice(0, 10));
        setMemo(diary.memo);

      } catch (err) {
        if (!ignore) {
          setError(
            err instanceof Error
              ? err.message
              : "日記の取得に失敗しました"
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    fetchData();

    return () => {
      ignore = true;
    };
  }, [diaryId]);

  // 日記更新処理
  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving || deleting || loading) return;

    const data: DiaryInput = {
      plant_id: Number(plantId),
      entry_date: entryDate,
      memo: memo.trim(),
    };

    // 入力チェック
    if (!plants.some(plant => plant.id === data.plant_id)) {
      setError("品目を選択してください");
      return;
    }

    if (!data.entry_date) {
      setError("記録日を入力してください");
      return;
    }

    if (!data.memo) {
      setError("日記の内容を入力してください");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      // 日記を更新
      await updateDiary(diaryId, data);

      // 更新後の品目詳細画面へ移動
      router.replace(`/plants/${data.plant_id}`);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "日記の更新に失敗しました"
      );

      setSaving(false);
    }
  }

  // 日記削除処理
  async function handleDelete() {
    if (saving || deleting || loading) return;

    // 削除確認
    const confirmed = window.confirm(
      "この日記を削除しますか？\n削除すると元に戻せません。"
    );

    if (!confirmed) return;

    setDeleting(true);
    setError(null);

    try {
      // 日記を削除
      await deleteDiary(diaryId);

      // 元の品目詳細画面へ移動
      router.replace(`/plants/${originalPlantId}`);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "日記の削除に失敗しました"
      );

      setDeleting(false);
    }
  }

  // 読み込み中
  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <p>読み込み中…</p>
      </main>
    );
  }

  // 初期データの取得に失敗した場合
  if (!originalPlantId) {
    return (
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-8">
        <p className="text-red-600">
          {error ?? "日記が見つかりません"}
        </p>

        <Button
          variant="outline"
          onClick={() => router.back()}
        >
          戻る
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <form onSubmit={handleSubmit}>

        <div className="space-y-6 rounded-t-xl border p-6">

          <div className="space-y-2">
            <h1 className="text-2xl font-bold">
              日記を編集する
            </h1>

            <Breadcrumbs
              label="品目詳細"
              href={`/plants/${originalPlantId}`}
              currentLabel="日記編集"
            />
          </div>

          {/* エラー表示 */}
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">

            {/* 記録日 */}
            <div className="space-y-2">
              <Label htmlFor="entry_date">
                記録日
                <span className="text-red-500">必須</span>
              </Label>

              <Input
                id="entry_date"
                name="entry_date"
                type="date"
                value={entryDate}
                onChange={e => setEntryDate(e.target.value)}
                disabled={saving || deleting}
                required
              />
            </div>

            {/* 品目 */}
            <div className="space-y-2">
              <Label htmlFor="plant_id">
                品目
                <span className="text-red-500">必須</span>
              </Label>

              <NativeSelect
                id="plant_id"
                name="plant_id"
                value={plantId}
                onChange={e => setPlantId(e.target.value)}
                disabled={saving || deleting}
                required
              >
                <NativeSelectOption value="">
                  選択してください
                </NativeSelectOption>

                {plants.map(plant => (
                  <NativeSelectOption
                    key={plant.id}
                    value={plant.id}
                  >
                    {plant.name}
                    {plant.archived_at ? "（栽培終了）" : ""}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>

          </div>

          {/* 日記本文 */}
          <div className="space-y-2">
            <Label htmlFor="memo">
              日記の内容
              <span className="text-red-500">必須</span>
            </Label>

            <Textarea
              id="memo"
              name="memo"
              rows={8}
              maxLength={10000}
              value={memo}
              onChange={e => setMemo(e.target.value)}
              disabled={saving || deleting}
              required
            />
          </div>

        </div>

        {/* ボタン */}
        <div className="flex flex-wrap justify-between gap-3 rounded-b-xl border border-t-0 p-6">

          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={saving || deleting}
          >
            {deleting ? "削除中…" : "削除する"}
          </Button>

          <div className="flex gap-3">

            <Button
              type="button"
              variant="outline"
              onClick={() =>
                router.push(`/plants/${originalPlantId}`)
              }
              disabled={saving || deleting}
            >
              キャンセル
            </Button>

            <Button
              type="submit"
              disabled={saving || deleting}
            >
              {saving ? "更新中…" : "更新する"}
            </Button>

          </div>
        </div>

      </form>
    </main>
  );
}