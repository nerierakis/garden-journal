<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\GoogleAuthController;

Route::get('/', function () {
    return view('welcome');
});

// Googleログイン開始
Route::get(
    '/auth/google/redirect',
    [GoogleAuthController::class, 'redirect']
);

// Google認証後のコールバック
Route::get(
    '/auth/google/callback',
    [GoogleAuthController::class, 'callback']
);

// ログアウト
Route::post(
    '/logout',
    [GoogleAuthController::class, 'logout']
)->middleware('auth:web');