import { Sprout } from "lucide-react";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000";

export default function Home() {
  return (
    <main className="login-page">
      <section className="garden-box login-panel">
        <Sprout size={38} aria-hidden />
        <h1>庭しごと帖</h1>
        <p>育てている植物の予定と日々の記録を、一か所に。</p>
        <a href={`${BACKEND_URL}/auth/google/redirect`} className="garden-button primary">
          Googleでログイン
        </a>
        <small>初回ログイン時にアカウントを作成します。</small>
      </section>
    </main>
  );
}
