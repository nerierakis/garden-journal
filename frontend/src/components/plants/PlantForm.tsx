"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";

import Breadcrumbs from "@/components/breadcrumbs";
import {
  createPlant,
  updatePlant,
  deletePlant,
} from "@/lib/api/plants";

import type {
  CreatePlantInput,
  PlantDetailResponse,
} from "@/types/plant";

// 肥料・剪定・水やりの入力項目
import { careFields } from "@/components/plants/careFields";
import { plantLocations } from "@/components/plants/plantLocations";

// 親コンポーネントから受け取るデータ
type Props = {
  initialData?: PlantDetailResponse;
};

export default function PlantForm({ initialData }: Props) {

  // 編集モード判定
  const isEdit = !!initialData;

  // 戻り先
  const returnUrl = initialData
    ? `/plants/${initialData.plant.id}`
    : "/plants/plants?tab=plants";

  const router = useRouter();

  // 登録処理中
  const [saving, setSaving] = useState(false);

  // エラーメッセージ
  const [error, setError] = useState<string | null>(null);

  // 入力欄の共通スタイル
  const inputStyle =
    "mt-1 block w-full rounded-md border bg-background px-3 py-2";


  // 品目削除処理
  const handleDelete = async () => {

    // 新規登録画面では処理しない
    if (!initialData || saving) return;

    // 削除確認
    const confirmed = window.confirm(
      `「${initialData.plant.name}」を削除しますか？\nこの操作は取り消せません。`
    );

    if (!confirmed) return;

    try {

      setSaving(true);
      setError(null);

      // 削除APIを実行
      await deletePlant(initialData.plant.id);

      // 品目一覧へ戻る
      router.replace("/plants/plants?tab=plants");

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "品目の削除に失敗しました"
      );

      setSaving(false);
    }
  };

  // 品目登録処理
  const handleSubmit = async (
    e: FormEvent<HTMLFormElement>
  ) => {

    // フォーム送信時の画面再読み込みを防止
    e.preventDefault();

    if (saving) return;

    // フォームの入力内容を取得
    const formData = new FormData(e.currentTarget);

    // API送信用データ
    const data: CreatePlantInput = {
      name: String(formData.get("name") ?? "").trim(),

      category:
        String(formData.get("category") ?? "") || null,

      location:
        String(formData.get("location") ?? "") || null,

      cultivation_method:
        String(formData.get("cultivation_method") ?? "") || null,

      planted_on:
        String(formData.get("planted_on") ?? "") || null,

      harvest_months:
        formData.getAll("harvest_months").map(Number),
    };

    // 育て方メモの項目一覧
    const detailKeys = [
      "region",
      "sunlight",
      "flowering_period",
      ...careFields.map(field => field.name),
    ] as const;

    // 育て方メモの送信データを設定
    for (const key of detailKeys) {

      // フォームに存在しない項目はスキップ
      if (!formData.has(key)) continue;

      // 入力値を取得
      const value = String(formData.get(key) ?? "").trim();

      // 入力されていれば設定
      if (value) {
        data[key] = value;

      // 登録済みの値を空欄にした場合
      } else if (initialData?.detail?.[key]) {
        data[key] = null;
      }
    }

    if (!data.name) {
      setError("品目名を入力してください");
      return;
    }

    try {

      setSaving(true);
      setError(null);

    if (initialData) {

      // 更新
      await updatePlant(initialData.plant.id, data);

    } else {

      // 新規登録
      await createPlant(data);

    }

    // 保存成功後に画面遷移
    router.replace(returnUrl);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "登録に失敗しました"
      );

      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">

      <h1 className="mb-3 text-2xl font-semibold">
        {isEdit ? "品目を編集する" : "品目を登録する"}
      </h1>

      <Breadcrumbs
        label={isEdit ? "品目詳細" : "品目一覧"}
        href={returnUrl}
        currentLabel={isEdit ? "品目編集" : "品目登録"}
      />

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border p-6"
      >

        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        {/* 基本情報 */}
        <section className="space-y-4">

          <h2 className="border-b pb-2 text-lg font-semibold">
            基本情報
          </h2>

          {/* 品目名 */}
          <label className="block">
            品目名
            <span className="ml-2 text-xs text-red-600">
              必須
            </span>

            <input
            type="text"
            name="name"
            defaultValue={initialData?.plant.name ?? ""}
            placeholder="例：ブラックベリー"
            className={inputStyle}
            maxLength={255}
            required
          />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">

            {/* 植付日 */}
            <label>
              植付日

              <input
                type="date"
                name="planted_on"
                defaultValue={initialData?.plant.planted_on ?? ""}
                className={inputStyle}
              />

              <span className="text-xs text-muted-foreground">
                不明の場合は空欄
              </span>
            </label>

            {/* 分類 */}
            <label>
              分類
              <select
                name="category"
                defaultValue={initialData?.plant.category ?? ""}
                className={inputStyle}
              >
                <option value="">選択してください</option>
                <option value="果樹">果樹</option>
                <option value="野菜">野菜</option>
                <option value="ハーブ">ハーブ</option>
              </select>
            </label>

            {/* 栽培形態 */}
            <label>
              栽培形態
              <select
                name="cultivation_method"
                defaultValue={initialData?.plant.cultivation_method ?? ""}
                className={inputStyle}
              >
                <option value="">選択してください</option>
                <option value="地植え">地植え</option>
                <option value="鉢植え">鉢植え</option>
                <option value="プランター">プランター</option>
              </select>
            </label>

            {/* 栽培場所 */}
            <label>
              栽培場所

              <select
                name="location"
                defaultValue={initialData?.plant.location ?? ""}
                className={inputStyle}
              >
                <option value="">選択してください</option>
                {plantLocations.map(location => (
                  <option key={location} value={location}>{location}</option>
                ))}
              </select>
            </label>

          </div>

        </section>

        {/* 収穫月 */}
        <fieldset>

          <legend className="mb-3 font-medium">
            収穫の目安月（複数選択）
          </legend>

          <div className="grid grid-cols-6 gap-2">

            {Array.from(
              { length: 12 },
              (_, index) => index + 1
            ).map(month => (

              <label
                key={month}
                className="cursor-pointer"
              >

                <input
                  type="checkbox"
                  name="harvest_months"
                  value={month}
                  defaultChecked={
                    initialData?.harvest_months.includes(month) ?? false
                  }
                  className="peer sr-only"
                />

                <span
                  className="
                    grid min-h-10 place-items-center
                    rounded-md border text-sm
                    peer-checked:border-green-700
                    peer-checked:bg-green-100
                    peer-checked:font-bold
                    peer-checked:text-green-900
                    peer-focus-visible:ring-2
                  "
                >
                  {month}月
                </span>

              </label>

            ))}

          </div>

        </fieldset>

        {/* 育て方メモ */}
        <section className="space-y-4">
          <h2 className="border-b pb-2 text-lg font-semibold">
            育て方メモ（任意）
          </h2>

          <label className="block">
            地域
            <input
              type="text"
              name="region"
              defaultValue={initialData?.detail?.region ?? ""}
              placeholder="例：千葉県柏市"
              className={inputStyle}
              maxLength={100}
            />
          </label>

          {/* 日当たり */}
          <label className="block">
            日当たり
            <input
              type="text"
              name="sunlight"
              defaultValue={initialData?.detail?.sunlight ?? ""}
              placeholder="例：日向、半日陰、午前中のみ日が当たる"
              className={inputStyle}
              maxLength={100}
            />
          </label>

          {/* 開花時期 */}
          <label className="block">
            開花時期
            <textarea
              name="flowering_period"
              defaultValue={initialData?.detail?.flowering_period ?? ""}
              placeholder="例：5月上旬～6月中旬"
              className={inputStyle}
              maxLength={1000}
              rows={3}
            />
          </label>
                    {careFields.map(field => (
            <label key={field.name} className="block">
              {field.label}
              <textarea
                name={field.name}
                defaultValue={initialData?.detail?.[field.name] ?? ""}
                className={inputStyle}
                maxLength={10000}
                rows={3}
              />
            </label>
          ))}
        </section>

        {/* ボタン */}
        <div className="flex justify-end gap-3 border-t pt-5">

          {/* 編集画面のみ削除ボタンを表示 */}
          {isEdit && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={saving}
              className="
                mr-auto rounded-md border border-red-500
                px-5 py-2 text-red-600
                hover:bg-red-50
                disabled:opacity-50
              "
            >
              削除する
            </button>
          )}

          <button
            type="button"
            className="rounded-md border px-5 py-2"
            disabled={saving}
            onClick={() =>
              router.push(returnUrl)
            }
          >
            キャンセル
          </button>

          <button
            type="submit"
            disabled={saving}
            className="
              rounded-md bg-emerald-800
              px-6 py-2 text-white
              hover:bg-emerald-900
              disabled:opacity-50
            "
          >
            {saving
            ? "保存中..."
            : isEdit
              ? "更新する"
              : "登録する"
          }
          </button>

        </div>

      </form>

    </main>
  );
}
