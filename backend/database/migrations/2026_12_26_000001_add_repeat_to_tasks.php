<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->unsignedSmallInteger('repeat_every_days')->nullable();
            // 次回を作成済みなら、再度完了にしたときに重複させない。
            $table->dateTime('repeat_generated_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->dropColumn(['repeat_every_days', 'repeat_generated_at']);
        });
    }
};
