const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000";

// CSRFトークン取得
export async function getCsrfToken(): Promise<string> {

  const response = await fetch(
    `${BACKEND_URL}/sanctum/csrf-cookie`,
    {
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (!response.ok) {
    throw new Error("CSRFトークンの取得に失敗しました");
  }

  const token = document.cookie
    .split("; ")
    .find(cookie => cookie.startsWith("XSRF-TOKEN="))
    ?.slice("XSRF-TOKEN=".length);

  if (!token) {
    throw new Error("CSRFトークンが見つかりません");
  }

  return decodeURIComponent(token);
}