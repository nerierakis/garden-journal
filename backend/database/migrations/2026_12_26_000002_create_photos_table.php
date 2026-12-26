<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('photos', function (Blueprint $table) {
            $table->id();
            // 写真は作業・日記のいずれかに1枚。親レコードの削除と同時に消す。
            $table->foreignId('task_id')->nullable()->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('diary_entry_id')->nullable()->unique()->constrained()->cascadeOnDelete();
            $table->mediumText('jpeg_base64');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('photos');
    }
};
