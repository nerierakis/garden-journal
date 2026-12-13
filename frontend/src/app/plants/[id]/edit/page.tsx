"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

import PlantForm from "@/components/plants/PlantForm";
import { getPlantDetail } from "@/lib/api/plants";
import type { PlantDetailResponse } from "@/types/plant";

export default function PlantEditPage() {
  return (
    <Suspense fallback={<p>読み込み中...</p>}>
      <PlantEditContent />
    </Suspense>
  );
}

function PlantEditContent() {

  // URLから品目IDを取得
  const params = useParams<{ id: string }>();
  const id = Number(params.id);

  // 編集対象の品目情報
  const [data, setData] =
    useState<PlantDetailResponse | null>(null);

  // エラーメッセージ
  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {

    let ignore = false;

    const fetchPlant = async () => {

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
              : "品目の取得に失敗しました"
          );
        }

      }
    };

    fetchPlant();

    return () => {
      ignore = true;
    };

  }, [id]);

  // エラー表示
  if (error) {
    return (
      <main className="space-y-4 p-8">

        <p className="text-destructive">
          {error}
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

  // 読み込み中
  if (!data || data.plant.id !== id) {
    return (
      <main className="p-8">
        読み込み中...
      </main>
    );
  }

  // 共通フォームに既存データを渡す
  return (
    <PlantForm
      key={id}
      initialData={data}
    />
  );
}