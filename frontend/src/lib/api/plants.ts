import type {
  Plant,
  CreatePlantInput,
  CreatePlantResponse,
  PlantDetailResponse,
} from "@/types/plant";

import { getCsrfToken } from "./csrf";


// APIのベースURL
const API_URL =
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

// 品目一覧取得
export async function getPlants(
    archived: boolean = false
): Promise<Plant[]> {

    // クエリパラメータを作成
    const params = new URLSearchParams({
        archived: String(archived),
    });

    // Laravel APIにリクエストを送信
    const response = await fetch(
        `${API_URL}/plants?${params.toString()}`,
        {
            method: "GET",
            headers: {
                Accept: "application/json",
            },
            credentials: "include",
            cache: "no-store",
        }
    );

    // 未ログイン
    if (response.status === 401) {
        throw new Error("ログインが必要です");
    }

    // その他のエラー
    if (!response.ok) {
        throw new Error("品目一覧の取得に失敗しました");
    }

    // JSONデータを返却
    const plants: Plant[] = await response.json();

    return plants;
}

// 品目新規登録
export async function createPlant(
  data: CreatePlantInput
): Promise<CreatePlantResponse> {

  // CSRFトークン取得
  const token = await getCsrfToken();

  // Laravel APIへ送信
  const response = await fetch(`${API_URL}/plants`, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-XSRF-TOKEN": token,
    },
    body: JSON.stringify(data),
  });

  // 未ログイン
  if (response.status === 401) {
    throw new Error("ログインが必要です");
  }

  // バリデーションエラー
  if (response.status === 422) {

    const result = await response.json();

    throw new Error(
      result.message ?? "入力内容を確認してください"
    );
  }

  // その他のエラー
  if (!response.ok) {
    throw new Error("品目の登録に失敗しました");
  }

  return response.json();
}
// 品目詳細取得
export async function getPlantDetail(
  id: number
): Promise<PlantDetailResponse> {

  const response = await fetch(`${API_URL}/plants/${id}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    credentials: "include",
    cache: "no-store",
  });

  // 未ログイン
  if (response.status === 401) {
    throw new Error("ログインが必要です");
  }

  // 品目が存在しない場合
  if (response.status === 404) {
    throw new Error("指定された品目が見つかりません");
  }

  // その他のエラー
  if (!response.ok) {
    throw new Error("品目詳細の取得に失敗しました");
  }

  return response.json();
}
// 品目更新
export async function updatePlant(
  id: number,
  data: CreatePlantInput
): Promise<CreatePlantResponse> {

  // CSRFトークン取得
  const token = await getCsrfToken();

  // Laravel APIへ送信
  const response = await fetch(`${API_URL}/plants/${id}`, {
    method: "PUT",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-XSRF-TOKEN": token,
    },
    body: JSON.stringify(data),
  });

  // 未ログイン
  if (response.status === 401) {
    throw new Error("ログインが必要です");
  }

  // 品目が存在しない場合
  if (response.status === 404) {
    throw new Error("指定された品目が見つかりません");
  }

  // バリデーションエラー
  if (response.status === 422) {
    const result = await response.json();

    throw new Error(
      result.message ?? "入力内容を確認してください"
    );
  }

  // その他のエラー
  if (!response.ok) {
    throw new Error("品目の更新に失敗しました");
  }

  return response.json();
}
// 品目削除
export async function deletePlant(
  id: number
): Promise<void> {

  // CSRFトークン取得
  const token = await getCsrfToken();

  // Laravel APIへ送信
  const response = await fetch(`${API_URL}/plants/${id}`, {
    method: "DELETE",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "X-XSRF-TOKEN": token,
    },
  });

  // 未ログイン
  if (response.status === 401) {
    throw new Error("ログインが必要です");
  }

  // 品目が存在しない場合
  if (response.status === 404) {
    throw new Error("指定された品目が見つかりません");
  }

  // 作業や日記が存在する場合
  if (response.status === 409) {
    const result = await response.json();

    throw new Error(
      result.message ?? "この品目は削除できません"
    );
  }

  // その他のエラー
  if (!response.ok) {
    throw new Error("品目の削除に失敗しました");
  }
  
}

// 栽培終了
export async function archivePlant(
  id: number
): Promise<void> {

  // CSRFトークン取得
  const token = await getCsrfToken();

  // Laravel APIへ送信
  const response = await fetch(
    `${API_URL}/plants/${id}/archive`,
    {
      method: "PATCH",
      credentials: "include",
      headers: {
        Accept: "application/json",
        "X-XSRF-TOKEN": token,
      },
    }
  );

  // 未ログイン
  if (response.status === 401) {
    throw new Error("ログインが必要です");
  }

  // 品目が存在しない場合
  if (response.status === 404) {
    throw new Error("指定された品目が見つかりません");
  }

  // その他のエラー
  if (!response.ok) {
    throw new Error("栽培終了に失敗しました");
  }
}

// 栽培再開
export async function restorePlant(
  id: number
): Promise<void> {

  // CSRFトークン取得
  const token = await getCsrfToken();

  // Laravel APIへ送信
  const response = await fetch(
    `${API_URL}/plants/${id}/restore`,
    {
      method: "PATCH",
      credentials: "include",
      headers: {
        Accept: "application/json",
        "X-XSRF-TOKEN": token,
      },
    }
  );

  // 未ログイン
  if (response.status === 401) {
    throw new Error("ログインが必要です");
  }

  // 品目が存在しない場合
  if (response.status === 404) {
    throw new Error("指定された品目が見つかりません");
  }

  // その他のエラー
  if (!response.ok) {
    throw new Error("栽培再開に失敗しました");
  }
}