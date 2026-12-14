<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\PlantController;
use App\Http\Controllers\GoogleAuthController;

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


});