<?php

namespace App\Http\Controllers;

use App\Models\Photo;
use App\Models\Plant;
use App\Models\Task;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

class TaskController extends Controller
{
    private function owned(Request $request): Builder
    {
        return Task::whereRelation('plant', 'user_id', $request->user()->id);
    }

    // 栽培終了した品目は作業一覧・カレンダーから外す。品目詳細の履歴には残す。
    public function index(Request $request)
    {
        $tasks = $this->owned($request)
            ->whereRelation('plant', 'archived_at', null)
            ->with('plant:id,name')
            ->withPhotoUrl()
            ->orderByRaw('scheduled_on IS NULL')
            ->orderBy('scheduled_on')
            ->orderBy('id')
            ->get();

        return response()->json($tasks);
    }

    public function show(Request $request, int $id)
    {
        $task = $this->owned($request)
            ->with('plant:id,name')
            ->withPhotoUrl()
            ->findOrFail($id);

        return response()->json($task);
    }

    public function photo(Request $request, int $id)
    {
        return $this->owned($request)->findOrFail($id)->photoResponse();
    }

    public function store(Request $request)
    {
        return $this->save($request);
    }

    public function update(Request $request, int $id)
    {
        return $this->save($request, $id);
    }

    private function save(Request $request, ?int $id = null)
    {
        $fields = $request->validate([
            'plant_id' => ['required', 'integer'],
            'title' => ['required', 'string', 'max:255'],
            'scheduled_on' => ['nullable', 'date_format:Y-m-d'],
            'completed_on' => ['nullable', 'date_format:Y-m-d'],
            'memo' => ['nullable', 'string', 'max:10000'],
            'repeat_every_days' => ['nullable', 'integer', 'between:1,365'],
            'photo' => ['nullable', 'string'],
        ], [
            'repeat_every_days.integer' => '繰り返す間隔は1〜365日の整数を指定してください。',
            'repeat_every_days.between' => '繰り返す間隔は1〜365日の整数を指定してください。',
        ]);

        Plant::where('user_id', $request->user()->id)->findOrFail($fields['plant_id']);
        $fields = Photo::prepare($fields);

        $task = DB::transaction(function () use ($request, $id, $fields) {
            $task = $id === null ? new Task : $this->owned($request)->lockForUpdate()->findOrFail($id);
            $task->fill(Arr::except($fields, 'photo'));
            $task->saveWithNextOccurrence();
            $task->syncPhoto($fields);

            return $task;
        });

        return response()->json([
            'message' => $id === null ? '作業を登録しました' : '作業を更新しました',
            'id' => $task->id,
        ], $id === null ? 201 : 200);
    }

    public function destroy(Request $request, int $id)
    {
        $this->owned($request)->findOrFail($id)->delete();

        return response()->noContent();
    }

    public function updateCompletion(Request $request, int $id)
    {
        $fields = $request->validate(['completed' => ['required', 'boolean']]);

        $task = DB::transaction(function () use ($request, $id, $fields) {
            // 同じ作業を同時に完了にしても、次の予定は一度しか作らない。
            $task = $this->owned($request)->lockForUpdate()->findOrFail($id);
            $task->completed_on = $fields['completed']
                ? ($task->completed_on ?? today('Asia/Tokyo')->toDateString())
                : null;
            $task->saveWithNextOccurrence();

            return $task;
        });

        return response()->json([
            'message' => '作業状態を変更しました',
            'id' => $task->id,
            'completed_on' => $task->completed_on,
            'repeat_generated_at' => $task->repeat_generated_at,
        ]);
    }
}
