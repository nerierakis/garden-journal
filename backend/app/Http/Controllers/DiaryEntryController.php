<?php

namespace App\Http\Controllers;

use App\Models\DiaryEntry;
use App\Models\Plant;
use Illuminate\Http\Request;

class DiaryEntryController extends Controller
{
    // 日記一覧取得
    public function index(Request $request)
    {
        // ログインユーザーを取得
        $user = $request->user();

        // 自分の品目に紐づく日記のみ取得
        $diaries = DiaryEntry::whereHas('plant', function ($query) use ($user) {
                $query->where('user_id', $user->id);
            })
            ->with('plant:id,name')
            ->orderByDesc('entry_date')
            ->orderByDesc('id')
            ->get();

        return response()->json($diaries);
    }

    // 日記詳細取得
    public function show(Request $request, int $id)
    {
        $user = $request->user();

        $diary = DiaryEntry::whereHas('plant', function ($query) use ($user) {
                $query->where('user_id', $user->id);
            })
            ->with('plant:id,name')
            ->findOrFail($id);

        return response()->json($diary);
    }
        // 日記新規登録
    public function store(Request $request)
    {
        // ログインユーザーを取得
        $user = $request->user();

        // 入力チェック
        $validated = $request->validate([
            'plant_id' => ['required', 'integer'],
            'entry_date' => ['required', 'date_format:Y-m-d'],
            'memo' => ['required', 'string', 'max:10000'],
        ]);

        // ログインユーザー自身の品目か確認
        $plant = Plant::where('user_id', $user->id)
            ->findOrFail($validated['plant_id']);

        // 日記を登録
        $diary = DiaryEntry::create([
            'plant_id' => $plant->id,
            'entry_date' => $validated['entry_date'],
            'memo' => $validated['memo'],
        ]);

        // 登録結果を返す
        return response()->json([
            'message' => '日記を登録しました',
            'id' => $diary->id,
        ], 201);
    }
        // 日記更新
    public function update(Request $request, int $id)
    {
        $user = $request->user();

        // 自分の日記のみ取得
        $diary = DiaryEntry::whereHas('plant', function ($query) use ($user) {
                $query->where('user_id', $user->id);
            })
            ->findOrFail($id);

        // 入力チェック
        $validated = $request->validate([
            'plant_id' => ['required', 'integer'],
            'entry_date' => ['required', 'date_format:Y-m-d'],
            'memo' => ['required', 'string', 'max:10000'],
        ]);

        // 変更先の品目も自分のものか確認
        $plant = Plant::where('user_id', $user->id)
            ->findOrFail($validated['plant_id']);

        // 日記を更新
        $diary->update([
            'plant_id' => $plant->id,
            'entry_date' => $validated['entry_date'],
            'memo' => $validated['memo'],
        ]);

        return response()->json([
            'message' => '日記を更新しました',
            'id' => $diary->id,
        ]);
    }
        // 日記削除
    public function destroy(Request $request, int $id)
    {
        $user = $request->user();

        // 自分の日記のみ取得
        $diary = DiaryEntry::whereHas('plant', function ($query) use ($user) {
                $query->where('user_id', $user->id);
            })
            ->findOrFail($id);

        // 日記を削除
        $diary->delete();

        return response()->json([
            'message' => '日記を削除しました',
        ]);
    }
}