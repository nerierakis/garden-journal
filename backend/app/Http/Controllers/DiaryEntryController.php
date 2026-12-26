<?php

namespace App\Http\Controllers;

use App\Models\DiaryEntry;
use App\Models\Photo;
use App\Models\Plant;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

class DiaryEntryController extends Controller
{
    private function owned(Request $request): Builder
    {
        return DiaryEntry::whereRelation('plant', 'user_id', $request->user()->id);
    }

    public function index(Request $request)
    {
        // 同じ日の複数の記録も、後から登録したものを先に表示。
        $diaries = $this->owned($request)
            ->with('plant:id,name')
            ->withPhotoUrl()
            ->orderByDesc('entry_date')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();

        return response()->json($diaries);
    }

    public function show(Request $request, int $id)
    {
        $diary = $this->owned($request)
            ->with('plant:id,name')
            ->withPhotoUrl()
            ->findOrFail($id);

        return response()->json($diary);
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
            'entry_date' => ['required', 'date_format:Y-m-d'],
            'memo' => ['required', 'string', 'max:10000'],
            'photo' => ['nullable', 'string'],
        ]);
        Plant::where('user_id', $request->user()->id)->findOrFail($fields['plant_id']);
        $fields = Photo::prepare($fields);

        $diary = DB::transaction(function () use ($request, $id, $fields) {
            $diary = $id === null ? new DiaryEntry : $this->owned($request)->lockForUpdate()->findOrFail($id);
            $diary->fill(Arr::except($fields, 'photo'))->save();
            $diary->syncPhoto($fields);

            return $diary;
        });

        return response()->json([
            'message' => $id === null ? '日記を登録しました' : '日記を更新しました',
            'id' => $diary->id,
        ], $id === null ? 201 : 200);
    }

    public function destroy(Request $request, int $id)
    {
        $this->owned($request)->findOrFail($id)->delete();

        return response()->json(['message' => '日記を削除しました']);
    }
}
