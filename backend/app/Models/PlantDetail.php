<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlantDetail extends Model
{
    // 使用するテーブル名
    protected $table = 'plants_detail';

    // 一括登録・更新を許可するカラム
    protected $fillable = [
        'plant_id',
        'region',
        'sunlight',
        'flowering_period',
        'fertilizer_notes',
        'fertilizing_timing_notes',
        'pruning_timing_notes',
        'watering_timing_notes',
        'soil_notes',
        'pot_notes',
        'disease_notes',
        'pest_notes',
        'pesticide_notes',
        'care_notes',
    ];

    // 所属する品目
    public function plant(): BelongsTo
    {
        return $this->belongsTo(Plant::class);
    }
}