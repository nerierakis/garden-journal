import { Card, CardContent } from "@/components/ui/card";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 px-4">

      <Card className="w-full max-w-md border-stone-200 shadow-sm">

        <CardContent className="space-y-8 px-8 py-10 text-center">

          {/* アプリタイトル */}
          <div className="space-y-3">

            <div className="text-5xl">
              🌱
            </div>

            <h1 className="text-3xl font-bold tracking-widest text-emerald-900">
              庭しごと帖
            </h1>

            <p className="text-sm text-stone-500">
              育てる楽しみを記録に残そう。
            </p>

          </div>

          {/* アプリの説明 */}
          <div className="space-y-2 text-sm text-stone-600">

           {/* <p>植物の成長を記録する。</p>
            <p>日々のお手入れを管理する。</p>
            <p>次の収穫を楽しみに待つ。</p>*/}

          </div>

          {/* Googleログイン */}
          <a
            href={`${BACKEND_URL}/auth/google/redirect`}
            className="flex w-full items-center justify-center rounded-lg border border-stone-300 bg-white px-4 py-3 font-medium text-stone-800 transition-colors hover:bg-stone-100"
          >
            Googleでログイン
          </a>

          <p className="text-xs text-stone-500">
            初めての方はログイン時にアカウントが作成されます。
          </p>

        </CardContent>

      </Card>

    </main>
  );
}