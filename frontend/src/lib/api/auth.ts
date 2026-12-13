import { getCsrfToken } from "./csrf";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000";

// ログインユーザーの型
export type LoginUser = {
  id: number;
  name: string;
  display_name: string | null;
  email: string;
};

// ログインユーザー情報取得
export async function getLoginUser(): Promise<LoginUser | null> {

  const response = await fetch(`${BACKEND_URL}/api/me`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    credentials: "include",
    cache: "no-store",
  });

  // 未ログイン
  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw new Error("ユーザー情報の取得に失敗しました");
  }

  return response.json();
}

// ログアウト
// ログアウト
export async function logout(): Promise<void> {

  const token = await getCsrfToken();

  const response = await fetch(`${BACKEND_URL}/logout`, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "X-XSRF-TOKEN": token,
    },
  });

  if (!response.ok && response.status !== 401) {
    throw new Error("ログアウトに失敗しました");
  }

}