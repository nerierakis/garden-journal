<?php

namespace App\Http\Controllers;

use App\Models\Task;
use App\Models\Plant;
use Illuminate\Http\Request;

class TaskController extends Controller
{
    // 作業一覧取得
    public function index(Request $request)
    {
        // ログインユーザーを取得
        $user = $request->user();

        // ログインユーザー自身の作業のみ取得
        $tasks = Task::whereHas('plant', function ($query) use ($user) {
                $query->where('user_id', $user->id);
            })

            // 関連する品目情報も取得
            ->with('plant:id,name')

            // 予定日未設定の作業は最後に表示
            ->orderByRaw('scheduled_on IS NULL')

            // 予定日の昇順
            ->orderBy('scheduled_on')

            // 同じ予定日ならID順
            ->orderBy('id')

            ->get();

        // JSON形式で返す
        return response()->json($tasks);
    }

    // 作業詳細取得
    public function show(Request $request, int $id)
    {
        // ログインユーザーを取得
        $user = $request->user();

        // ログインユーザー自身の作業のみ取得
        $task = Task::whereHas('plant', function ($query) use ($user) {
                $query->where('user_id', $user->id);
            })

            // 関連する品目情報も取得
            ->with('plant:id,name')

            // 指定された作業を取得
            ->findOrFail($id);

        // JSON形式で返す
        return response()->json($task);
    }

    // 作業新規登録
    public function store(Request $request)
    {
        // ログインユーザーを取得
        $user = $request->user();

        // 入力チェック
        $validated = $request->validate([
            'plant_id' => ['required', 'integer'],
            'title' => ['required', 'string', 'max:255'],
            'scheduled_on' => ['nullable', 'date_format:Y-m-d'],
            'completed_on' => ['nullable', 'date_format:Y-m-d'],
            'memo' => ['nullable', 'string', 'max:10000'],
        ]);

        // ログインユーザー自身の品目か確認
        $plant = Plant::where('user_id', $user->id)
            ->findOrFail($validated['plant_id']);

        // 作業を登録
        $task = Task::create([
            'plant_id' => $plant->id,
            'title' => $validated['title'],
            'scheduled_on' => $validated['scheduled_on'] ?? null,
            'completed_on' => $validated['completed_on'] ?? null,
            'memo' => $validated['memo'] ?? null,
        ]);

        // 登録結果を返す
        return response()->json([
            'message' => '作業を登録しました',
            'id' => $task->id,
        ], 201);
    }

    // 作業更新
    public function update(Request $request, int $id)
    {
        // ログインユーザーを取得
        $user = $request->user();

        // ログインユーザー自身の作業を取得
        $task = Task::whereHas('plant', function ($query) use ($user) {
            $query->where('user_id', $user->id);
        })->findOrFail($id);

        // 入力チェック
        $validated = $request->validate([
            'plant_id' => ['required', 'integer'],
            'title' => ['required', 'string', 'max:255'],
            'scheduled_on' => ['nullable', 'date_format:Y-m-d'],
            'completed_on' => ['nullable', 'date_format:Y-m-d'],
            'memo' => ['nullable', 'string', 'max:10000'],
        ]);

        // 変更先の品目も自分のものか確認
        $plant = Plant::where('user_id', $user->id)
            ->findOrFail($validated['plant_id']);

        // 作業を更新
        $task->update([
            'plant_id' => $plant->id,
            'title' => $validated['title'],
            'scheduled_on' => $validated['scheduled_on'] ?? null,
            'completed_on' => $validated['completed_on'] ?? null,
            'memo' => $validated['memo'] ?? null,
        ]);

        // 更新結果を返す
        return response()->json([
            'message' => '作業を更新しました',
            'id' => $task->id,
        ]);
    }

    // 作業削除
    public function destroy(Request $request, int $id)
    {
        // ログインユーザーを取得
        $user = $request->user();

        // ログインユーザー自身の作業を取得
        $task = Task::whereHas('plant', function ($query) use ($user) {
            $query->where('user_id', $user->id);
        })->findOrFail($id);

        // 作業を削除
        $task->delete();

        // 削除成功
        return response()->noContent();
    }

    // 作業完了・未完了切り替え
    public function updateCompletion(Request $request, int $id)
    {
        // ログインユーザーを取得
        $user = $request->user();

        // ログインユーザー自身の作業を取得
        $task = Task::whereHas('plant', function ($query) use ($user) {
            $query->where('user_id', $user->id);
        })->findOrFail($id);

        // 入力チェック
        $validated = $request->validate([
            'completed' => ['required', 'boolean'],
        ]);

        // 完了状態を変更
        if ($validated['completed']) {

            // 完了日を設定（既に完了済みなら維持）
            $task->completed_on ??= today('Asia/Tokyo')->toDateString();

        } else {

            // 未完了に戻す
            $task->completed_on = null;
        }

        // 保存
        $task->save();

        // 更新結果を返す
        return response()->json([
            'message' => '作業状態を変更しました',
            'id' => $task->id,
            'completed_on' => $task->completed_on,
        ]);
    }
}