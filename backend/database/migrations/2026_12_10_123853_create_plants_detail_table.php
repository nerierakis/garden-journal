<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('plants_detail', function (Blueprint $table) {
            $table->id();
            $table->foreignId('plant_id')
                ->unique()
                ->constrained('plants')
                ->cascadeOnDelete();

            $table->string('region', 100)->nullable();
            $table->string('sunlight', 100)->nullable();
            $table->text('flowering_period')->nullable();
            $table->text('fertilizer_notes')->nullable();
            $table->text('fertilizing_timing_notes')->nullable();
            $table->text('pruning_timing_notes')->nullable();
            $table->text('watering_timing_notes')->nullable();
            $table->text('soil_notes')->nullable();
            $table->text('pot_notes')->nullable();
            $table->text('disease_notes')->nullable();
            $table->text('pest_notes')->nullable();
            $table->text('pesticide_notes')->nullable();
            $table->text('care_notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('plants_detail');
    }
};