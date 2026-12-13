"use client";

import { Suspense, useState, useEffect } from "react";
import { getPlants } from "@/lib/api/plants";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import type { Plant } from "@/types/plant";
import { getLoginUser, logout } from "@/lib/api/auth";
import type { LoginUser } from "@/lib/api/auth";


const mockPlants: Plant[] = [
  {
    id: 1,
    name: "ラズベリー（赤）",
    category: "果樹",
    location: "庭",
    cultivation_method: "鉢植え",
    planted_on: "2025-04-12",
    archived_at: null,
    harvest_months: [6, 7],
    next_task: {
      id: 5,
      title: "枝の状態を撮影する",
      scheduled_on: "2026-12-13",
    },
  },
  {
    id: 2,
    name: "ブラックベリー",
    category: "果樹",
    location: "庭",
    cultivation_method: "地植え",
    planted_on: "2025-04-12",
    archived_at: null,
    harvest_months: [6, 7, 8],
    next_task: null,
  },
  {
    id: 3,
    name: "ボイセンベリー",
    category: "果樹",
    location: "庭",
    cultivation_method: "鉢植え",
    planted_on: "2025-05-03",
    archived_at: null,
    harvest_months: [6, 7],
    next_task: null,
  },
  {
    id: 4,
    name: "じゃがいも",
    category: "野菜",
    location: "畑",
    cultivation_method: "地植え",
    planted_on: "2026-09-01",
    archived_at: null,
    harvest_months: [11, 12],
    next_task: null,
  },
  {
    id: 5,
    name: "ラディッシュ",
    category: "野菜",
    location: "庭",
    cultivation_method: "プランター",
    planted_on: "2026-10-05",
    archived_at: null,
    harvest_months: [11, 12],
    next_task: {
      id: 9,
      title: "間引きをする",
      scheduled_on: "2026-12-12",
    },
  },
  {
    id: 6,
    name: "ローズマリー",
    category: "ハーブ",
    location: "庭",
    cultivation_method: "鉢植え",
    planted_on: "2026-05-18",
    archived_at: null,
    harvest_months: [],
    next_task: null,
  },
  {
    id: 7,
    name: "ミニトマト",
    category: "野菜",
    location: "庭",
    cultivation_method: "プランター",
    planted_on: null,
    archived_at: "2026-09-30 00:00:00",
    harvest_months: [7, 8, 9],
    next_task: null,
  },
];

const initialTasks = [
  { id: 1, plant: 1, title: "発根を確認する", day: 21, done: false },
  { id: 2, plant: 1, title: "支柱を用意する", day: 0, done: false },
  { id: 3, plant: 2, title: "施肥の予定を見直す", day: 23, done: false },
  { id: 4, plant: 3, title: "剪定の準備をする", day: 28, done: false },
  { id: 5, plant: 1, title: "大きな鉢に植え替える", day: 7, done: true },
];

const tabs = ["カレンダー", "品目一覧", "アーカイブ", "TODO"] as const;

const control = "rounded-md border bg-background px-3 py-2 text-sm";
const heading = "text-lg font-semibold";

const plantName = (id: number) =>
  mockPlants.find(p => p.id === id)?.name;

// ワイヤーフレームと比較できるよう、基準日は2026年11月22日に固定。
export default function PlantsPage() {
  return (
    <Suspense fallback={<p>読み込み中…</p>}>
      <GardenHome />
    </Suspense>
  );
}

const tabKeys = {
  カレンダー: "calender",
  品目一覧: "plants",
  アーカイブ: "archive",
  TODO: "todo"
} as const;

function GardenHome() {

  const router = useRouter();
  const query = useSearchParams();

  const tab =
    tabs.find(item => tabKeys[item] === query.get("tab"))
    ?? "カレンダー";

  function setTab(item: typeof tabs[number]) {
    const params = new URLSearchParams(query.toString());

    params.set("tab", tabKeys[item]);

    router.push("?" + params.toString(), {
      scroll: false
    });
  }

  const [search, setSearch] = useState("");
  const [tasks, setTasks] = useState(initialTasks);
  const [category, setCategory] = useState("");
  const [place, setPlace] = useState("");
  const [status, setStatus] = useState("");
  const [day, setDay] = useState("");
  const [monthOffset, setMonthOffset] = useState(0);

  // 品目一覧データ
  const [plants, setPlants] = useState<Plant[]>([]);

  // 読み込み状態
  const [loading, setLoading] = useState(true);

  // エラーメッセージ
  const [error, setError] = useState<string | null>(null);

  // ログインユーザー情報
  const [user, setUser] = useState<LoginUser | null>(null);

  // ログアウト処理中
  const [loggingOut, setLoggingOut] = useState(false);

  // 認証エラー
  const [authError, setAuthError] = useState<string | null>(null);


    // ログインユーザー情報取得
  useEffect(() => {

      let ignore = false;

      const fetchUser = async () => {

        try {

          const loginUser = await getLoginUser();

          if (ignore) return;

          // 未ログインの場合はトップページへ移動
          if (!loginUser) {
            router.replace("/");
            return;
          }

          setUser(loginUser);

        } catch (err) {

          if (!ignore) {
            setAuthError(
              err instanceof Error
                ? err.message
                : "ユーザー情報の取得に失敗しました"
            );
          }

        }
      };

      fetchUser();

      return () => {
        ignore = true;
      };

    }, [router]);


    // ログアウト処理
    const handleLogout = async () => {

      try {

        setLoggingOut(true);
        setAuthError(null);

        await logout();

        // ログイン画面に戻る
        window.location.replace("/");

      } catch (err) {

        setAuthError(
          err instanceof Error
            ? err.message
            : "ログアウトに失敗しました"
        );

        setLoggingOut(false);

      }
    };

  // 品目一覧をAPIから取得する
  useEffect(() => {

    let ignore = false;

    const fetchPlants = async () => {

      try {

        // 栽培中とアーカイブ済みの品目を取得
        const [activePlants, archivedPlants] = await Promise.all([
          getPlants(false),
          getPlants(true),
        ]);

        if (!ignore) {
          // 取得したデータを結合して保存
          setPlants([...activePlants, ...archivedPlants]);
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

        if (!ignore) {
          setLoading(false);
        }

      }
    };

    fetchPlants();

    return () => {
      ignore = true;
    };

  }, []);

  const visiblePlants = plants.filter(p =>
    p.name.includes(search.trim()) &&
    (p.archived_at !== null) === (tab === "アーカイブ") &&
    (!category || p.category === category) &&
    (!place || p.location === place)
  );

  const upcoming = tasks
    .filter(t => !t.done && t.day > 0)
    .sort((a, b) => a.day - b.day);

  const visibleTasks = tasks.filter(t =>
    (!status || (status === "完了") === t.done) &&
    (!day || day === "2026-11-" + String(t.day).padStart(2, "0"))
  );

  const month = new Date(2026, 10 + monthOffset, 1);
  const days = new Date(2026, 11 + monthOffset, 0).getDate();

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">

      <header className="flex flex-wrap items-end justify-between gap-4">

        <div>
          <p className="text-sm text-muted-foreground">
            庭しごと帖 ／ 2026年11月
          </p>

          <h1 className="mt-1 text-3xl font-semibold">
            今月の庭しごと
          </h1>
        </div>

        <nav className="flex flex-wrap gap-2">
          {/* ログインユーザー名 */}
        {user && (
          <span className="self-center text-sm text-muted-foreground">
            {user.display_name ?? user.name} さん
          </span>
        )}

        {/* ログアウトボタン */}
        <button
          type="button"
          className={control}
          onClick={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? "ログアウト中..." : "ログアウト"}
        </button>
          <Link className={control} href="/plants/new">
            ＋ 品目
          </Link>

          <Link className={control} href="/tasks/new">
            ＋ 作業
          </Link>

          <Link className={control} href="/diaries/new">
            ＋ 日記
          </Link>
        </nav>

      </header>
      {authError && (
        <p className="text-sm text-destructive" role="alert">
          {authError}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">

        <Card>
          <CardContent className="space-y-3">

            <div className="flex items-center justify-between">

              <h2 className={heading}>
                今月のTODO
              </h2>

              <button
                className="text-sm underline"
                onClick={() => {
                  setStatus("");
                  setDay("");
                  setTab("TODO");
                }}
              >
                すべて見る
              </button>

            </div>

            {upcoming.map(t => (
              <p key={t.id} className="border-t pt-2 text-sm">

                <strong>11/{t.day}</strong>
                　{t.title}{" "}

                {t.day < 22 && (
                  <span className="text-destructive">
                    （期限切れ）
                  </span>
                )}

                <span className="block text-muted-foreground">
                  {plantName(t.plant)}
                </span>

              </p>
            ))}

            {!upcoming.length && (
              <p>今月の予定作業はすべて完了しました。</p>
            )}

          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">

            <h2 className={heading}>
              今月の収穫
            </h2>

            <p className="border-t pt-2">
              じゃがいも（秋植え）　11/1〜11/15
            </p>

            <p className="border-t pt-2">
              ラディッシュ　11/1〜11/30
            </p>

          </CardContent>
        </Card>

      </div>

      <nav
        aria-label="一覧の表示切替"
        className="flex flex-wrap gap-2 border-b pb-3"
      >

        {tabs.map(item => (
          <button
            key={item}
            aria-pressed={tab === item}
            onClick={() => setTab(item)}
            className={
              tab === item
                ? "rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground"
                : control
            }
          >
            {item}
          </button>
        ))}

      </nav>

      {(tab === "品目一覧" || tab === "アーカイブ") && (

        <section className="space-y-4">
          {/* 読み込み中 */}
          {loading && (
            <p className="text-sm text-muted-foreground">
              品目一覧を読み込んでいます...
            </p>
          )}

          {/* エラー表示 */}
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
)}

          <div className="flex flex-wrap items-center gap-3">

            <h2 className={heading}>
              {tab === "品目一覧" ? "栽培中の品目" : "終了した品目"}
              （{visiblePlants.length}件）
            </h2>

            <label>
              品目を検索　
              <input
                className={control}
                placeholder="品目名を入力"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </label>

            <label>
              分類　
              <select
                className={control}
                value={category}
                onChange={e => setCategory(e.target.value)}
              >
                <option value="">すべて</option>

                {["果樹", "野菜", "ハーブ"].map(v => (
                  <option key={v}>{v}</option>
                ))}

              </select>
            </label>

            <label>
              栽培場所　
              <select
                className={control}
                value={place}
                onChange={e => setPlace(e.target.value)}
              >
                <option value="">すべて</option>
                <option>庭</option>
                <option>畑</option>
              </select>
            </label>

          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

            {visiblePlants.map(p => (

              <Card key={p.id}>
                <CardContent className="space-y-2">

                  <h3 className={heading}>
                    <Link
                      className="underline underline-offset-4"
                      href={`/plants/${p.id}`}
                    >
                      {p.name}
                    </Link>
                  </h3>

                  <p>
                    {p.category ?? "未分類"} ／
                    {p.location ?? "未設定"}・
                    {p.cultivation_method ?? "未設定"}
                  </p>

                  <p className="text-sm text-muted-foreground">
                    植付日　
                    {p.planted_on?.replaceAll("-", "/") ?? "未設定"}
                  </p>

                  <p className="text-sm text-muted-foreground">
                    収穫時期　
                    {p.harvest_months.length > 0
                      ? p.harvest_months.map(m => `${m}月`).join("・")
                      : "未設定"}
                  </p>

                  <p className="text-sm">
                    状態　{p.archived_at ? "栽培終了" : "栽培中"}
                  </p>

                  {!p.archived_at && (
                    <p className="border-t pt-2 text-sm">
                      次の作業　
                      {p.next_task
                        ? `${p.next_task.scheduled_on.replaceAll("-", "/")} ${p.next_task.title}`
                        : "予定なし"}
                    </p>
                  )}

                </CardContent>
              </Card>

            ))}

          </div>

         {!loading && !error && !visiblePlants.length && (
            <p>条件に合う品目はありません。</p>
         )}

        </section>
      )}

      {tab === "TODO" && (

        <section className="space-y-4">

          <h2 className={heading}>
            作業一覧
          </h2>

          <div className="flex flex-wrap gap-3">

            <label>
              予定日　
              <input
                className={control}
                type="date"
                value={day}
                onChange={e => setDay(e.target.value)}
              />
            </label>

            <label>
              状態　
              <select
                className={control}
                value={status}
                onChange={e => setStatus(e.target.value)}
              >
                <option value="">すべて</option>
                <option>未完了</option>
                <option>完了</option>
              </select>
            </label>

          </div>

          <ul className="divide-y">

            {visibleTasks.map(t => (

              <li key={t.id} className="py-3">

                <label className="flex items-start gap-3">

                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={t.done}
                    onChange={() =>
                      setTasks(prev =>
                        prev.map(row =>
                          row.id === t.id
                            ? { ...row, done: !row.done }
                            : row
                        )
                      )
                    }
                  />

                  <span>
                    {t.title}

                    <small className="block text-muted-foreground">
                      {plantName(t.plant)} ／
                      {t.day ? "11/" + t.day : "予定日未定"}
                    </small>

                  </span>

                </label>

              </li>

            ))}

          </ul>

          {!visibleTasks.length && (
            <p>条件に合う作業はありません。</p>
          )}

        </section>
      )}

      {tab === "カレンダー" && (

        <section className="space-y-4">

          <div className="flex flex-wrap items-center gap-2">

            <h2 className={heading}>
              {month.getFullYear()}年{month.getMonth() + 1}月
            </h2>

            <button
              className={control}
              onClick={() => setMonthOffset(n => n - 1)}
            >
              前月
            </button>

            <button
              className={control}
              onClick={() => setMonthOffset(0)}
            >
              今月
            </button>

            <button
              className={control}
              onClick={() => setMonthOffset(n => n + 1)}
            >
              翌月
            </button>

          </div>

          <div className="grid grid-cols-7 gap-px bg-border text-sm">

            {Array.from("日月火水木金土").map(d => (
              <div
                key={d}
                className="bg-muted p-1 text-center"
              >
                {d}
              </div>
            ))}

            {Array.from(
              { length: month.getDay() },
              (_, i) => (
                <div
                  key={"blank" + i}
                  className="bg-muted"
                />
              )
            )}

            {Array.from(
              { length: days },
              (_, i) => (
                <div
                  key={i}
                  className="min-h-16 bg-background p-1 sm:p-2"
                >

                  {i + 1}

                  {monthOffset === 0 &&
                    tasks
                      .filter(t => t.day === i + 1)
                      .map(t => (
                        <small
                          key={t.id}
                          className="block break-words"
                        >
                          {t.done && "済 "}
                          {t.title}
                        </small>
                      ))
                  }

                </div>
              )
            )}

          </div>

        </section>
      )}

    </main>
  );
}