//作業編集画面
'use client';
import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { getTaskDetail, updateTask, deleteTask } from "@/lib/api/tasks";
import { getPlants } from "@/lib/api/plants";

import type { Task } from "@/types/task";
import type { Plant } from "@/types/plant";

//ぱんくずリスト 「例：品目詳細/作業編集」
import Breadcrumbs from "@/components/breadcrumbs";

// 新規と編集でコンポーネント名を分ける
export default function EditTaskPage() {
    return (
        <Suspense fallback={<p>読み込み中...</p>}>
            <EditTaskContent />
        </Suspense>
    );
}

function EditTaskContent() {
// URLから作業IDを取得
const params = useParams<{ id: string }>();
const id = Number(params.id);

const router = useRouter();

// 作業詳細
const [task, setTask] = useState<Task | null>(null);

// 品目一覧
const [plants, setPlants] = useState<Plant[]>([]);

// 予定日
const [scheduledDate, setScheduledDate] = useState("");

// 完了日
const [completedDate, setCompletedDate] = useState("");

// 完了状態
const [completed, setCompleted] = useState(false);

// 読み込み状態
const [loading, setLoading] = useState(true);

// 保存状態
const [saving, setSaving] = useState(false);

// エラーメッセージ
const [error, setError] = useState<string | null>(null);

// 初期データ取得
useEffect(() => {

    let ignore = false;

        const fetchData = async () => {

            try {

                // 作業詳細と品目一覧を並行取得
                const [taskData, plantData] = await Promise.all([
                    getTaskDetail(id),
                    getPlants(false),
                ]);

                if (!ignore) {

                    setTask(taskData);
                    setPlants(plantData);

                    setScheduledDate(taskData.scheduled_on ?? "");
                    setCompletedDate(taskData.completed_on ?? "");
                    setCompleted(!!taskData.completed_on);

                }

            } catch (err) {

                if (!ignore) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "データの取得に失敗しました"
                    );
                }

            } finally {

                if (!ignore) {
                    setLoading(false);
                }

            }
        };

        fetchData();

        return () => {
            ignore = true;
        };

    }, [id]);

    // 作業更新処理
const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
) => {

    // ブラウザ標準のフォーム送信を停止
    e.preventDefault();

    // 二重送信防止
    if (!task || saving) return;

    // フォームの入力値を取得
    const formData = new FormData(e.currentTarget);

    // 送信データを作成
    const data = {
        plant_id: Number(formData.get("plant_id")),
        title: String(formData.get("title") ?? "").trim(),
        scheduled_on: scheduledDate || null,
        completed_on: completed ? completedDate : null,
        memo: String(formData.get("memo") ?? "").trim() || null,
    };

    // 入力チェック
    if (!data.title) {
        setError("作業名を入力してください");
        return;
    }

    if (!data.plant_id) {
        setError("品目を選択してください");
        return;
    }

    try {

        setSaving(true);
        setError(null);

        // 作業更新APIを実行
        await updateTask(id, data);

        // 更新後の品目詳細画面へ戻る
        router.replace(`/plants/${data.plant_id}`);

    } catch (err) {

        setError(
            err instanceof Error
                ? err.message
                : "作業の更新に失敗しました"
        );

        setSaving(false);
    }
};

// 作業削除処理
const handleDelete = async () => {

    if (!task || saving) return;

    // 削除確認
    const confirmed = window.confirm(
        `「${task.title}」を削除しますか？\nこの操作は取り消せません。`
    );

    // キャンセル時は処理を終了
    if (!confirmed) return;

    try {

        setSaving(true);
        setError(null);

        // 作業削除APIを実行
        await deleteTask(id);

        // 品目詳細画面へ戻る
        router.replace(`/plants/${task.plant_id}`);

    } catch (err) {

        setError(
            err instanceof Error
                ? err.message
                : "作業の削除に失敗しました"
        );

        setSaving(false);
    }
};

    // 読み込み中
    if (loading) {
        return <p className="p-8">読み込み中...</p>;
    }

    // 取得失敗
    if (!task || task.id !== id) {
        return (
            <p className="p-8 text-red-600">
                {error ?? "作業が見つかりません"}
            </p>
        );
    }
        return (
        <main className="mx-auto max-w-3xl px-4 py-8">

            <form onSubmit={handleSubmit}>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border border-gray-800 p-6">

                    {/* タイトル */}
                    <div className="col-span-full">
                        <h1>作業を編集する</h1>

                        <Breadcrumbs
                            label="品目詳細"
                            href={`/plants/${task.plant_id}`}
                            currentLabel="作業編集"
                        />
                    </div>

                    {/* 作業名 */}
                    <div className="col-span-full">
                        <label>
                            作業名 *
                            <input
                                type="text"
                                name="title"
                                defaultValue={task.title}
                                className="border block mt-1 w-full"
                                maxLength={255}
                                required
                            />
                        </label>
                    </div>

                    {/* 品目 */}
                    <div>
                        <label>
                            品目 *
                            <select
                                name="plant_id"
                                defaultValue={task.plant_id}
                                className="border block mt-1 w-full"
                                required
                            >
                                <option value="">
                                    選択してください
                                </option>

                                {/* 栽培終了済みの品目にも対応 */}
                                {!plants.some(
                                    plant => plant.id === task.plant_id
                                ) && (
                                    <option value={task.plant_id}>
                                        {task.plant.name}
                                    </option>
                                )}

                                {plants.map((plant) => (
                                    <option
                                        key={plant.id}
                                        value={plant.id}
                                    >
                                        {plant.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    {/* 予定日 */}
                    <div>
                        <label>
                            予定日
                            <input
                                type="date"
                                name="scheduled_on"
                                value={scheduledDate}
                                className="border block mt-1 w-full"
                                onChange={(e) =>
                                    setScheduledDate(e.target.value)
                                }
                            />
                        </label>
                    </div>

                    {/* 完了チェック */}
                    <div className="flex items-center gap-2">
                        <label>
                            <input
                                type="checkbox"
                                name="completed"
                                checked={completed}
                                onChange={(e) => {
                                    const checked = e.target.checked;

                                    setCompleted(checked);

                                    if (checked && !completedDate) {
                                        setCompletedDate(
                                            new Date().toLocaleDateString(
                                                "sv-SE",
                                                { timeZone: "Asia/Tokyo" }
                                            )
                                        );
                                    }
                                }}
                            />
                            完了した作業として記録する
                        </label>
                    </div>

                    {/* 完了日 */}
                    <div>
                        <label>
                            完了日
                            <input
                                type="date"
                                name="completed_on"
                                value={completedDate}
                                disabled={!completed}
                                required={completed}
                                className="border block mt-1 w-full"
                                onChange={(e) =>
                                    setCompletedDate(e.target.value)
                                }
                            />
                        </label>
                    </div>

                    {/* メモ */}
                    <div className="col-span-full">
                        <label>
                            メモ
                            <textarea
                                name="memo"
                                defaultValue={task.memo ?? ""}
                                className="border block mt-1 w-full"
                                maxLength={10000}
                            />
                        </label>
                    </div>

                    {/* エラーメッセージ */}
                    {error && (
                        <p className="col-span-full text-red-600">
                            {error}
                        </p>
                    )}

                </div>

                {/* ボタン */}
<div className="flex justify-end gap-2 border border-gray-800 p-6">

    {/* 削除ボタン */}
    <button
        type="button"
        className="border mr-auto text-red-600 px-4 py-2 rounded-md"
        onClick={handleDelete}
        disabled={saving}
    >
        削除
    </button>

        {/* キャンセルボタン */}
        <button
            type="button"
            className="border px-4 py-2 rounded-md"
            onClick={() =>
                router.push(`/plants/${task.plant_id}`)
            }
            disabled={saving}
        >
            キャンセル
        </button>

        {/* 更新ボタン */}
        <button
            type="submit"
            className="border bg-emerald-800 text-white px-4 py-2 rounded-md"
            disabled={saving}
        >
            {saving ? "処理中..." : "更新する"}
        </button>

    </div>

            </form>

        </main>
    );
}