"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { getPlants } from "@/lib/api/plants";
import { createDiary } from "@/lib/api/diaries";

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

const listUrl = "/plants/plants?tab=plants";

export default function NewDiaryPage() {
  const router = useRouter();

  // 品目一覧
  const [plants, setPlants] = useState<Plant[]>([]);

  // 読み込み状態
  const [loading, setLoading] = useState(true);

  // 登録処理中
  const [saving, setSaving] = useState(false);

  // エラーメッセージ
  const [error, setError] = useState<string | null>(null);

  // 記録日
  const [entryDate, setEntryDate] = useState("");

  // 選択中の品目ID
  const [plantId, setPlantId] = useState("");

  // 初期表示
  useEffect(() => {
    let ignore = false;

    async function fetchPlants() {
      try {
        // 栽培中の品目を取得
        const result = await getPlants(false);

        if (!ignore) {
          setPlants(result);

          // URLから品目IDを取得
        const params = new URLSearchParams(window.location.search);
        const selectedPlantId = params.get("plant_id");

        // 自分の栽培中の品目に存在する場合のみ自動選択
        if (
        selectedPlantId &&
        result.some(plant => String(plant.id) === selectedPlantId)
        ) {
        setPlantId(selectedPlantId);
        }

          // 日本時間の今日の日付を設定
          const today = new Date().toLocaleDateString(
            "sv-SE",
            { timeZone: "Asia/Tokyo" }
          );

          setEntryDate(today);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err instanceof Error
              ? err.message
              : "品目一覧の取得に失敗しました"
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    fetchPlants();

    return () => {
      ignore = true;
    };
  }, []);

  // 日記登録処理
  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving || loading) return;

    const form = new FormData(event.currentTarget);

    // 登録するデータを作成
    const data: DiaryInput = {
      plant_id: Number(form.get("plant_id")),
      entry_date: entryDate,
      memo: String(form.get("memo") ?? "").trim(),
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
      // Laravelの日記登録APIを呼び出す
      await createDiary(data);

      // 登録した品目の詳細画面へ移動
      router.replace(`/plants/${data.plant_id}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "日記の登録に失敗しました"
      );

      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <form onSubmit={handleSubmit}>

        <div className="space-y-6 rounded-t-xl border p-6">

          <div className="space-y-2">
            <h1 className="text-2xl font-bold">
              日記を登録する
            </h1>

            <Breadcrumbs
              label="品目一覧"
              href={listUrl}
              currentLabel="日記登録"
            />
          </div>

          {/* エラー表示 */}
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          {/* 読み込み中 */}
          {loading && (
            <p>読み込み中…</p>
          )}

          {/* 品目が未登録の場合 */}
          {!loading && !error && plants.length === 0 && (
            <p className="text-gray-500">
              栽培中の品目がありません。
              先に品目を登録してください。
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
                disabled={loading || saving}
                required
              />
            </div>

            {/* 品目選択 */}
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
                disabled={loading || saving}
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
              placeholder="植物の様子、収穫の感想、次に試したいことなどを記入します。"
              disabled={loading || saving}
              required
            />
          </div>

        </div>

        {/* ボタン */}
        <div className="flex justify-end gap-3 rounded-b-xl border border-t-0 p-6">

          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={saving}
          >
            キャンセル
          </Button>

          <Button
            type="submit"
            disabled={loading || saving || plants.length === 0}
          >
            {saving ? "登録中…" : "登録する"}
          </Button>

        </div>

      </form>
    </main>
  );
}