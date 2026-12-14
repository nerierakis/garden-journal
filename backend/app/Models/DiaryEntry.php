<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DiaryEntry extends Model
{
    protected $fillable = [
        'plant_id',
        'entry_date',
        'memo',
    ];

    protected $casts = [
        'entry_date' => 'date:Y-m-d',
    ];

    // 日記が所属する品目
    public function plant(): BelongsTo
    {
        return $this->belongsTo(Plant::class);
    }
}