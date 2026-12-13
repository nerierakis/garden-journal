<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // マイグレーション実行
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {

            // Googleログイン対応のためNULLを許可
            $table->string('password')->nullable()->change();

        });
    }

    // ロールバック
    public function down(): void
    {
        // パスワード未設定のユーザーがいる場合は中断
        if (DB::table('users')->whereNull('password')->exists()) {
            throw new RuntimeException(
                'パスワード未設定のユーザーが存在します。'
            );
        }

        Schema::table('users', function (Blueprint $table) {

            $table->string('password')->nullable(false)->change();

        });
    }
};