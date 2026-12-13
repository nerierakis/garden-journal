<?php

namespace App\Http\Controllers;

use App\Models\Plant;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PlantController extends Controller
{
    // 植物一覧取得
    public function index(Request $request)
    {
        // ログインユーザーを取得
        $user = $request->user();

        // 未ログインの場合は401を返す
        if (!$user) {
            return response()->json([
                'message' => 'ログインが必要です'
            ], 401);
        }

        // アーカイブの表示条件を取得
        $archived = $request->boolean('archived');

        // ログインユーザーの植物に絞り込む
        $query = Plant::where('user_id', $user->id);

        // アーカイブ状態によって取得条件を変更
        if ($archived) {
            $query->whereNotNull('archived_at');
        } else {
            $query->whereNull('archived_at');
        }

        // 収穫月と次の作業を含めて取得
        $plants = $query
            ->with(['harvestMonths', 'nextTask'])
            ->get();

        // 一覧画面用にデータを加工
        $result = $plants->map(function ($plant) {
            return [
                'id' => $plant->id,
                'name' => $plant->name,
                'category' => $plant->category,
                'location' => $plant->location,
                'cultivation_method' => $plant->cultivation_method,
                'planted_on' => $plant->planted_on,
                'archived_at' => $plant->archived_at,
                'harvest_months' => $plant->harvestMonths
                    ->pluck('harvest_month')
                    ->sort()
                    ->values(),
                'next_task' => $plant->nextTask ? [
                    'id' => $plant->nextTask->id,
                    'title' => $plant->nextTask->title,
                    'scheduled_on' => $plant->nextTask->scheduled_on,
                ] : null,
            ];
        });

        return response()->json($result);
    }

    // 植物詳細取得

    public function show(Request $request, int $id)
    {
        // ログインユーザーを取得
        $user = $request->user();

        // 未ログインの場合は401を返す
        if (!$user) {
            return response()->json([
                'message' => 'ログインが必要です'
            ], 401);
        }

        // ログインユーザーが所有する植物の詳細を取得
        $plant = Plant::where('user_id', $user->id)
            ->with([
                'detail',
                'harvestMonths',
                'tasks',
                'diaryEntries',
            ])
            ->findOrFail($id);

        // 未完了の作業予定
        $tasks = $plant->tasks
            ->whereNull('completed_on')
            ->sortBy(fn ($task) => $task->scheduled_on ?? '9999-12-31')
            ->values();

        // 完了済みの作業をタイムライン用に加工
        $taskRecords = $plant->tasks
            ->whereNotNull('completed_on')
            ->map(function ($task) {
                return [
                    'id' => $task->id,
                    'kind' => '作業',
                    'date' => $task->completed_on,
                    'title' => $task->title,
                    'memo' => $task->memo,
                ];
            });

        // 栽培日記をタイムライン用に加工
        $diaryRecords = $plant->diaryEntries
            ->map(function ($diary) {
                return [
                    'id' => $diary->id,
                    'kind' => '日記',
                    'date' => $diary->entry_date,
                    'title' => '',
                    'memo' => $diary->memo,
                ];
            });

        // 作業履歴と栽培日記を結合し、日付の降順に並べる
        $records = $taskRecords
            ->concat($diaryRecords)
            ->sortByDesc('date')
            ->values();

        // JSON形式で返す
        return response()->json([
            'plant' => $plant->withoutRelations(),
            'detail' => $plant->detail,
            'harvest_months' => $plant->harvestMonths
                ->pluck('harvest_month')->sort()->values(),
            'tasks' => $tasks,
            'records' => $records,
        ]);
    }
    // 品目新規登録
    public function store(Request $request)
    {
        // ログインユーザー取得
        $user = $request->user();

        // 入力チェック
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:50'],
            'location' => ['nullable', 'string', 'max:100'],
            'cultivation_method' => ['nullable', 'string', 'max:50'],
            'planted_on' => ['nullable', 'date_format:Y-m-d'],
            'harvest_months' => ['nullable', 'array', 'list', 'max:12'],
            'harvest_months.*' => [
                'integer',
                'between:1,12',
                'distinct',
            ],
        ]);

        // トランザクション開始
        $plant = DB::transaction(function () use ($validated, $user) {

            // 品目情報登録
            $plant = new Plant();

            $plant->user_id = $user->id;
            $plant->name = $validated['name'];
            $plant->category = $validated['category'] ?? null;
            $plant->location = $validated['location'] ?? null;

            $plant->cultivation_method =
                $validated['cultivation_method'] ?? null;

            $plant->planted_on =
                $validated['planted_on'] ?? null;

            $plant->save();

            // 収穫月登録
            foreach ($validated['harvest_months'] ?? [] as $month) {

                DB::table('plant_harvest_months')->insert([
                    'plant_id' => $plant->id,
                    'harvest_month' => $month,
                ]);

            }

            return $plant;
        });

        // 登録成功
        return response()->json([
            'message' => '品目を登録しました',
            'id' => $plant->id,
        ], 201);
    }
    // 品目更新
    public function update(Request $request, int $id)
    {
        // ログインユーザー取得
        $user = $request->user();

        // 自分が所有している品目だけ取得
        $plant = Plant::where('user_id', $user->id)
            ->findOrFail($id);

        // 入力チェック
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:50'],
            'location' => ['nullable', 'string', 'max:100'],
            'cultivation_method' => ['nullable', 'string', 'max:50'],
            'planted_on' => ['nullable', 'date_format:Y-m-d'],
            'harvest_months' => ['present', 'array', 'list', 'max:12'],
            'harvest_months.*' => [
                'integer',
                'between:1,12',
                'distinct',
            ],
        ]);

        // トランザクション開始
        DB::transaction(function () use ($plant, $validated) {

            // 品目基本情報更新
            $plant->name = $validated['name'];

            $plant->category =
                $validated['category'] ?? null;

            $plant->location =
                $validated['location'] ?? null;

            $plant->cultivation_method =
                $validated['cultivation_method'] ?? null;

            $plant->planted_on =
                $validated['planted_on'] ?? null;

            $plant->save();

            // 既存の収穫月を削除
            DB::table('plant_harvest_months')
                ->where('plant_id', $plant->id)
                ->delete();

            // 選択された収穫月を再登録
            foreach ($validated['harvest_months'] as $month) {

                DB::table('plant_harvest_months')->insert([
                    'plant_id' => $plant->id,
                    'harvest_month' => $month,
                ]);

            }
        });

        return response()->json([
            'message' => '品目を更新しました',
            'id' => $plant->id,
        ]);
    }
}