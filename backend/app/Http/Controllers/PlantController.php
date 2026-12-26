<?php

namespace App\Http\Controllers;

use App\Models\Plant;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PlantController extends Controller
{
    // 育て方メモの共通入力チェック
    private function detailRules(): array
    {
        return [
            'region' => ['nullable', 'string', 'max:100'],
            'sunlight' => ['nullable', 'string', 'max:100'],
            'flowering_period' => ['nullable', 'string', 'max:1000'],
            'fertilizer_notes' => ['nullable', 'string', 'max:10000'],
            'fertilizing_timing_notes' => ['nullable', 'string', 'max:10000'],
            'pruning_timing_notes' => ['nullable', 'string', 'max:10000'],
            'watering_timing_notes' => ['nullable', 'string', 'max:10000'],
            'soil_notes' => ['nullable', 'string', 'max:10000'],
            'pot_notes' => ['nullable', 'string', 'max:10000'],
            'disease_notes' => ['nullable', 'string', 'max:10000'],
            'pest_notes' => ['nullable', 'string', 'max:10000'],
            'pesticide_notes' => ['nullable', 'string', 'max:10000'],
            'care_notes' => ['nullable', 'string', 'max:10000'],
        ];
    }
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
                'tasks' => fn ($query) => $query->withPhotoUrl(),
                'diaryEntries' => fn ($query) => $query->withPhotoUrl(),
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
                    'created_at' => $task->created_at->toISOString(),
                    'photo_url' => $task->photo_url,
                    'repeat_every_days' => $task->repeat_every_days,
                ];
            });

        // 栽培日記をタイムライン用に加工
        $diaryRecords = $plant->diaryEntries
            ->map(function ($diary) {
                return [
                    'id' => $diary->id,
                    'kind' => '日記',
                    'date' => $diary->entry_date->toDateString(),
                    'title' => '',
                    'memo' => $diary->memo,
                    'created_at' => $diary->created_at->toISOString(),
                    'photo_url' => $diary->photo_url,
                ];
            });

        // 作業履歴と栽培日記を結合し、日付の降順に並べる
        $records = $taskRecords
            ->concat($diaryRecords)
            ->sortBy([
                ['date', 'desc'],
                ['created_at', 'desc'],
                ['id', 'desc'],
            ])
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
            ...$this->detailRules(),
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


            // 育て方メモを登録
            $detailData = array_intersect_key(
                $validated,
                $this->detailRules()
            );

            if (!empty($detailData)) {
                $plant->detail()->create($detailData);
            }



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
            ...$this->detailRules(),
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

            // 育て方メモを登録・更新
            $detailData = array_intersect_key(
                $validated,
                $this->detailRules()
            );

            if (!empty($detailData)) {
                $plant->detail()->updateOrCreate(
                    [],
                    $detailData
                );
            }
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
    // 品目削除
    public function destroy(Request $request, int $id)
    {
        // ログインユーザー自身の品目を取得
        $plant = Plant::where('user_id', $request->user()->id)
            ->findOrFail($id);

        // 作業や日記がある場合は削除を禁止
        if ($plant->tasks()->exists() ||
            $plant->diaryEntries()->exists()) {

            return response()->json([
                'message' => '作業や日記があるため削除できません。栽培終了をご利用ください。'
            ], 409);
        }

        // トランザクション処理
        DB::transaction(function () use ($plant) {

            // 収穫月を削除
            $plant->harvestMonths()->delete();

            // 品目を削除
            $plant->delete();
        });

        return response()->noContent();
    }
    // 栽培終了（アーカイブ）
    public function archive(Request $request, int $id)
    {
        // ログインユーザー自身の品目を取得
        $plant = Plant::where('user_id', $request->user()->id)
            ->findOrFail($id);

        // 栽培終了日時を設定
        if ($plant->archived_at === null) {
            $plant->archived_at = now();
            $plant->save();
        }

        return response()->json([
            'message' => '栽培を終了しました',
            'id' => $plant->id,
        ]);
    }
    // 栽培再開（アーカイブから復元）
    public function restore(Request $request, int $id)
    {
        // ログインユーザー自身の品目を取得
        $plant = Plant::where('user_id', $request->user()->id)
            ->findOrFail($id);

        // 栽培終了日時を解除
        $plant->archived_at = null;
        $plant->save();

        return response()->json([
            'message' => '栽培を再開しました',
            'id' => $plant->id,
        ]);
    }
}