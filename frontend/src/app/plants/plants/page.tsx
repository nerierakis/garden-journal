"use client";

import { Suspense, useState, useEffect } from "react";
import { getPlants } from "@/lib/api/plants";
import {
  getTasks,
  updateTaskCompletion,
} from "@/lib/api/tasks";

import type { Task } from "@/types/task";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { plantLocations } from "@/components/plants/plantLocations";
import type { Plant } from "@/types/plant";
import { getLoginUser, logout } from "@/lib/api/auth";
import type { LoginUser } from "@/lib/api/auth";

const tabs = ["カレンダー", "品目一覧", "アーカイブ", "TODO"] as const;

const control = "rounded-md border bg-background px-3 py-2 text-sm";
const heading = "text-lg font-semibold";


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

// DBから取得した作業一覧
const [todoTasks, setTodoTasks] = useState<Task[]>([]);

// 作業一覧の読み込み状態
const [taskLoading, setTaskLoading] = useState(true);

// 作業一覧のエラー
const [taskError, setTaskError] =
  useState<string | null>(null);

// 作業更新中の状態
const [taskProcessing, setTaskProcessing] = useState(false);
  const [category, setCategory] = useState("");
  const [place, setPlace] = useState("");
  const [status, setStatus] = useState("");
  const [day, setDay] = useState("");
  // 本日の日付（日本時間）
const [today, setToday] = useState("");

useEffect(() => {

  const updateToday = () => {
    setToday(
      new Date().toLocaleDateString("sv-SE", {
        timeZone: "Asia/Tokyo",
      })
    );
  };

  updateToday();

  // 日付が変わった場合にも対応
  const timer = setInterval(updateToday, 60000);

  return () => clearInterval(timer);

}, []);

// 今月の年月を取得
const currentMonth = today.slice(0, 7);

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

  // 作業一覧をAPIから取得する
useEffect(() => {

  let ignore = false;

  const fetchTasks = async () => {

    try {

      const result = await getTasks();

      if (!ignore) {
        setTodoTasks(result);
      }

    } catch (err) {

      if (!ignore) {
        setTaskError(
          err instanceof Error
            ? err.message
            : "作業一覧の取得に失敗しました"
        );
      }

    } finally {

      if (!ignore) {
        setTaskLoading(false);
      }

    }
  };

  fetchTasks();
    return () => {
    ignore = true;
  };

}, []);

  // 作業完了・未完了切り替え
const handleTaskCompletion = async (
  taskId: number,
  completed: boolean
) => {

  if (taskProcessing) return;

  try {

    setTaskProcessing(true);
    setTaskError(null);

    // DBの完了状態を更新
    const result = await updateTaskCompletion(
      taskId,
      completed
    );

    // 対象の作業だけ画面上でも更新
    setTodoTasks(prev =>
      prev.map(task =>
        task.id === taskId
          ? {
              ...task,
              completed_on: result.completed_on,
            }
          : task
      )
    );

  } catch (err) {

    setTaskError(
      err instanceof Error
        ? err.message
        : "作業状態の変更に失敗しました"
    );

  } finally {

    setTaskProcessing(false);

  }
};



  const visiblePlants = plants.filter(p =>
    p.name.includes(search.trim()) &&
    (p.archived_at !== null) === (tab === "アーカイブ") &&
    (!category || p.category === category) &&
    (!place || p.location === place)
  );

// 今月の未完了作業を取得
const upcoming = todoTasks
  .filter(task =>
    currentMonth &&
    task.completed_on === null &&
    task.scheduled_on?.startsWith(currentMonth)
  )
  .sort((a, b) =>
    (a.scheduled_on ?? "").localeCompare(
      b.scheduled_on ?? ""
    )
  );

// 作業一覧の絞り込み
const visibleTasks = todoTasks.filter(task =>

  // 完了・未完了の絞り込み
  (!status ||
    (status === "完了") === (task.completed_on !== null)
  ) &&

  // 予定日の絞り込み
  (!day || task.scheduled_on === day)

);

// 現在の年と月を取得
const currentYear = Number(today.slice(0, 4));
const currentMonthNumber = Number(today.slice(5, 7));
// 今月が収穫時期に含まれる栽培中の品目を抽出
const harvestPlants = plants.filter(
  plant =>
    plant.archived_at === null &&
    plant.harvest_months.includes(currentMonthNumber)
);

// URLから表示する年月を取得
const urlMonth = query.get("month");

// 正しい年月が指定されていればその月、なければ今月
const month = urlMonth && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(urlMonth)
  ? new Date(`${urlMonth}-01T00:00:00`)
  : new Date(currentYear, currentMonthNumber - 1, 1);
  // カレンダーの表示月を変更する
function changeMonth(delta: -1 | 0 | 1) {

  const params = new URLSearchParams(query.toString());

  if (delta === 0) {
    // 今月に戻す
    params.delete("month");

  } else {
    // 前月または翌月を取得
    const next = new Date(
      month.getFullYear(),
      month.getMonth() + delta,
      1
    );

    const mm = String(next.getMonth() + 1).padStart(2, "0");

    params.set("month", `${next.getFullYear()}-${mm}`);
  }

  router.replace("?" + params.toString(), {
    scroll: false
  });
}
// 表示月の最終日を取得
const days = new Date(
  month.getFullYear(),
  month.getMonth() + 1,
  0
).getDate();

// カレンダー表示用の年月（例：2026-12）
const calendarMonth =
  `${month.getFullYear()}-${String(
    month.getMonth() + 1
  ).padStart(2, "0")}`;

// 表示対象月の作業を抽出
const calendarTasks = todoTasks.filter(task =>
  task.scheduled_on?.startsWith(calendarMonth)
);
  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">

      <header className="flex flex-wrap items-end justify-between gap-4">

        <div>
          <p className="text-sm text-muted-foreground">
            庭しごと帖 ／
          {today && (
            <>
              {today.slice(0, 4)}年
              {Number(today.slice(5, 7))}月
            </>
          )}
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

            {/* 読み込み中 */}
{taskLoading && (
  <p>読み込み中...</p>
)}

{/* エラー表示 */}
{taskError && (
  <p className="text-red-600">
    {taskError}
  </p>
)}

{/* 今月のTODO */}
{upcoming.map(task => (

  <div
    key={task.id}
    className="border-t pt-2 text-sm"
  >

    {/* 予定日 */}
    <strong>
      {task.scheduled_on
        ?.slice(5)
        .replace("-", "/")}
    </strong>

    {/* 作業名 */}
    <Link
      href={`/tasks/${task.id}/edit`}
      className="ml-3 hover:underline"
    >
      {task.title}
    </Link>

    {/* 期限切れ判定 */}
    {task.scheduled_on &&
      task.scheduled_on < today && (
        <span className="text-destructive">
          （期限切れ）
        </span>
    )}

    {/* 品目名 */}
    <span className="block text-muted-foreground">
      {task.plant.name}
    </span>

  </div>

))}

{/* 該当データなし */}
{today &&
  !taskLoading &&
  !taskError &&
  !upcoming.length && (
    <p>今月の未完了作業はありません。</p>
)}

          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">

            <h2 className={heading}>
              今月の収穫
            </h2>

            {loading && (
  <p>読み込み中…</p>
)}

{error && (
  <p className="text-red-600">{error}</p>
)}

{harvestPlants.map(plant => (
  <div key={plant.id} className="border-t pt-2">
    <Link
      href={`/plants/${plant.id}`}
      className="font-medium hover:underline"
    >
      {plant.name}
    </Link>

    <p className="text-sm text-gray-500">
      収穫の目安　
      {plant.harvest_months.map(m => `${m}月`).join("・")}
    </p>
  </div>
))}

{today && !loading && !error &&
  harvestPlants.length === 0 && (
    <p className="border-t pt-2 text-gray-500">
      今月収穫できる品目はありません。
    </p>
)}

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
                {plantLocations.map(location => (
                  <option key={location} value={location}>{location}</option>
                ))}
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

          {/* 読み込み中 */}
{taskLoading && (
  <p>作業一覧を読み込んでいます...</p>
)}

{/* エラー表示 */}
{taskError && (
  <p role="alert" className="text-red-600">
    {taskError}
  </p>
)}

{/* 作業一覧 */}
<ul className="divide-y">

  {visibleTasks.map(task => (

    <li
      key={task.id}
      className="flex items-center justify-between gap-3 py-3"
    >

      <label className="flex items-start gap-3">

        {/* 完了チェック */}
        <input
          type="checkbox"
          className="mt-1"
          checked={task.completed_on !== null}
          disabled={taskProcessing}
          onChange={e =>
            handleTaskCompletion(
              task.id,
              e.target.checked
            )
          }
        />

        <span>

          {/* 作業名 */}
          <span
            className={
              task.completed_on
                ? "line-through text-muted-foreground"
                : ""
            }
          >
            {task.title}
          </span>

          {/* 品目名・予定日 */}
          <small className="block text-muted-foreground">

            {task.plant.name} ／

            {task.scheduled_on
              ? task.scheduled_on.replaceAll("-", "/")
              : "予定日未定"}

          </small>

          {/* 完了日 */}
          {task.completed_on && (
            <small className="block text-emerald-700">
              完了日：
              {task.completed_on.replaceAll("-", "/")}
            </small>
          )}

        </span>

      </label>

      {/* 編集画面へのリンク */}
      <Link
        href={`/tasks/${task.id}/edit`}
        className="text-sm underline"
      >
        編集
      </Link>

    </li>

  ))}

</ul>

{/* 該当データなし */}
{!taskLoading && !taskError && !visibleTasks.length && (
  <p>条件に合う作業はありません。</p>
)}

        </section>
      )}

     {tab === "カレンダー" && today && (

        <section className="space-y-4">

          <div className="flex flex-wrap items-center gap-2">

            <h2 className={heading}>
              {month.getFullYear()}年{month.getMonth() + 1}月
            </h2>

            <button
              className={control}
              onClick={() => changeMonth(-1)}
            >
              前月
            </button>

            <button
              className={control}
              onClick={() => changeMonth(0)}
            >
              今月
            </button>

            <button
              className={control}
              onClick={() => changeMonth(1)}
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
  (_, i) => {

    // 日付を作成（例：2026-12-21）
    const date =
      `${calendarMonth}-${String(i + 1).padStart(2, "0")}`;

    // 本日かどうか
    const isToday = date === today;

    // その日の作業を取得
    const dayTasks = calendarTasks.filter(
      task => task.scheduled_on === date
    );

    return (
      <div
        key={date}
        className={`
          min-h-24 p-1 sm:p-2
          ${isToday
            ? "bg-emerald-50"
            : "bg-background"}
        `}
      >

        {/* 日付 */}
        <Link
          href={`/tasks/new?scheduled_on=${date}&from=calendar`}
          aria-label={`${date}の作業を登録する`}
          className={`
            mb-1 flex h-7 w-7 items-center
            justify-center rounded-full
            transition-colors
            ${isToday
              ? "bg-emerald-700 text-white hover:bg-emerald-800"
              : "hover:bg-emerald-100 hover:text-emerald-800"}
          `}
        >
          {i + 1}
        </Link>

        {/* 作業一覧 */}
        <div className="space-y-1">

          {dayTasks.map(task => (

            <Link
              key={task.id}
              href={`/tasks/${task.id}/edit`}
              className={`
                block rounded px-1 py-1
                text-xs break-words
                hover:opacity-70
                ${task.completed_on
                  ? "bg-emerald-100 text-emerald-800"
                  : date < today
                    ? "bg-red-100 text-red-700"
                    : "bg-blue-100 text-blue-800"}
              `}
            >

              {/* 完了マーク */}
              {task.completed_on && "✓ "}

              {/* 作業名 */}
              {task.title}

              {/* 品目名 */}
              <span className="block text-xs">
                {task.plant.name}
              </span>

            </Link>

          ))}

        </div>

      </div>
    );
  }
)}

          </div>

        </section>
      )}

    </main>
  );
}
