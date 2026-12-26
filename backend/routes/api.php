<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\PlantController;
use App\Http\Controllers\GoogleAuthController;
use App\Http\Controllers\TaskController;
use App\Http\Controllers\DiaryEntryController;

// ログインが必要なAPI
Route::middleware('auth:sanctum')->group(function () {

    // ログインユーザー情報取得
    Route::get('/me', [
        GoogleAuthController::class,
        'me'
    ]);

    // 品目一覧取得
    Route::get('/plants', [
        PlantController::class,
        'index'
    ]);

    // 品目詳細取得
    Route::get('/plants/{id}', [
        PlantController::class,
        'show'
    ])->whereNumber('id');

    // 品目新規登録
    Route::post('/plants', [
        PlantController::class,
        'store'
    ]);
    // 品目更新
    Route::put('/plants/{id}', [
        PlantController::class,
        'update'
    ])->whereNumber('id');

    //削除（物理）
    Route::delete('/plants/{id}', [PlantController::class, 'destroy']);
    
    // 栽培終了
    Route::patch('/plants/{id}/archive', [
        PlantController::class,
        'archive'
    ])->whereNumber('id');

    // 栽培再開
    Route::patch('/plants/{id}/restore', [
        PlantController::class,
        'restore'
    ])->whereNumber('id');

    // ========================================
    // 作業管理API
    // ========================================

    // 作業一覧取得
    Route::get('/tasks', [
        TaskController::class,
        'index'
    ]);

    // 作業詳細取得
    Route::get('/tasks/{id}', [
        TaskController::class,
        'show'
    ])->whereNumber('id');

    Route::get('/tasks/{id}/photo', [TaskController::class, 'photo'])->whereNumber('id');

    // 作業新規登録
    Route::post('/tasks', [
        TaskController::class,
        'store'
    ]);

    // 作業更新
    Route::put('/tasks/{id}', [
        TaskController::class,
        'update'
    ])->whereNumber('id');

    // 作業削除
    Route::delete('/tasks/{id}', [
        TaskController::class,
        'destroy'
    ])->whereNumber('id');

    // 作業完了・未完了切り替え
    Route::patch('/tasks/{id}/completion', [
        TaskController::class,
        'updateCompletion'
    ])->whereNumber('id');

    // 日記一覧取得
    Route::get('/diaries', [
        DiaryEntryController::class,
        'index'
    ]);

    // 日記詳細取得
    Route::get('/diaries/{id}', [
        DiaryEntryController::class,
        'show'
    ])->whereNumber('id');

    Route::get('/diaries/{id}/photo', [DiaryEntryController::class, 'photo'])->whereNumber('id');

    // 日記新規登録
    Route::post('/diaries', [
        DiaryEntryController::class,
        'store'
    ]);

    // 日記更新
    Route::put('/diaries/{id}', [
        DiaryEntryController::class,
        'update'
    ])->whereNumber('id');

    // 日記削除
    Route::delete('/diaries/{id}', [
        DiaryEntryController::class,
        'destroy'
    ])->whereNumber('id');
});
