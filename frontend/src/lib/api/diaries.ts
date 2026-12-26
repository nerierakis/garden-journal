import type {
  Diary,
  DiaryInput,
  DiaryResponse,
} from "@/types/diary";

import { getCsrfToken } from "./csrf";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

// 日記APIの共通通信処理
async function requestDiary(
  path: string,
  method: "GET" | "POST" | "PUT" | "DELETE",
  data?: DiaryInput
): Promise<Response> {

  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  // データを変更するときだけCSRFトークンを送る
  if (method !== "GET") {
    headers["X-XSRF-TOKEN"] = await getCsrfToken();
  }

  if (data) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_URL}/diaries${path}`, {
    method,
    headers,
    credentials: "include",
    cache: "no-store",
    body: data ? JSON.stringify(data) : undefined,
  });

  if (response.status === 401) {
    throw new Error("ログインが必要です");
  }

  if (response.status === 404) {
    throw new Error("指定された日記または品目が見つかりません");
  }

  if (response.status === 419) {
    throw new Error("ページを再読み込みして再度お試しください");
  }

  if (response.status === 413) {
    throw new Error("送信できる容量を超えています。小さい写真でお試しください。");
  }

  if (response.status === 422) {
    const result = await response.json();
    throw new Error(result.message ?? "入力内容を確認してください");
  }

  if (!response.ok) {
    throw new Error("日記データの通信に失敗しました");
  }

  return response;
}

// 日記一覧取得
export async function getDiaries(): Promise<Diary[]> {
  const response = await requestDiary("", "GET");
  return response.json();
}

// 日記詳細取得
export async function getDiaryDetail(id: number): Promise<Diary> {
  const response = await requestDiary(`/${id}`, "GET");
  return response.json();
}

// 日記新規登録
export async function createDiary(
  data: DiaryInput
): Promise<DiaryResponse> {
  const response = await requestDiary("", "POST", data);
  return response.json();
}

// 日記更新
export async function updateDiary(
  id: number,
  data: DiaryInput
): Promise<DiaryResponse> {
  const response = await requestDiary(`/${id}`, "PUT", data);
  return response.json();
}

// 日記削除
export async function deleteDiary(id: number): Promise<void> {
  await requestDiary(`/${id}`, "DELETE");
}
