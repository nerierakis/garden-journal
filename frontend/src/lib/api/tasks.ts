import type {
  Task,
  TaskInput,
  TaskResponse,
  TaskCompletionInput,
  TaskCompletionResponse,
} from "@/types/task";
import { getCsrfToken } from "./csrf";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

// 作業管理APIの共通通信処理
async function requestTask(
  path: string,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  data?: TaskInput | TaskCompletionInput
): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };

  // データを変更するときだけCSRFトークンを送る
  if (method !== "GET") {
    headers["X-XSRF-TOKEN"] = await getCsrfToken();
  }
  if (data) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_URL}/tasks${path}`, {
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
    throw new Error("指定された作業または品目が見つかりません");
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
    throw new Error("作業データの通信に失敗しました");
  }
  return response;
}

// 作業一覧取得
export async function getTasks(): Promise<Task[]> {
  const response = await requestTask("", "GET");
  return response.json();
}

// 作業詳細取得
export async function getTaskDetail(id: number): Promise<Task> {
  const response = await requestTask(`/${id}`, "GET");
  return response.json();
}

// 作業新規登録
export async function createTask(data: TaskInput): Promise<TaskResponse> {
  const response = await requestTask("", "POST", data);
  return response.json();
}

// 作業更新
export async function updateTask(id: number, data: TaskInput): Promise<TaskResponse> {
  const response = await requestTask(`/${id}`, "PUT", data);
  return response.json();
}

// 作業削除（成功時はレスポンス本文なし）
export async function deleteTask(id: number): Promise<void> {
  await requestTask(`/${id}`, "DELETE");
}

// 作業完了・未完了の切り替え
export async function updateTaskCompletion(
  id: number,
  completed: boolean
): Promise<TaskCompletionResponse> {
  const response = await requestTask(`/${id}/completion`, "PATCH", { completed });
  return response.json();
}
