<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // SQLite は後から CHECK 制約を追加できないため、作成時に指定する。
        if (DB::getDriverName() === 'sqlite') {
            DB::statement('CREATE TABLE plant_harvest_months (
                plant_id INTEGER NOT NULL REFERENCES plants(id),
                harvest_month INTEGER NOT NULL CHECK (harvest_month BETWEEN 1 AND 12),
                PRIMARY KEY (plant_id, harvest_month)
            )');

            return;
        }

        Schema::create('plant_harvest_months', function (Blueprint $table) {
            $table->foreignId('plant_id')->constrained('plants');
            $table->unsignedTinyInteger('harvest_month');

            $table->primary(['plant_id', 'harvest_month']);
        });

        DB::statement(
            'ALTER TABLE plant_harvest_months '
            .'ADD CONSTRAINT plant_harvest_months_month_check '
            .'CHECK (harvest_month BETWEEN 1 AND 12)'
        );
    }

    public function down(): void
    {
        Schema::dropIfExists('plant_harvest_months');
    }
};