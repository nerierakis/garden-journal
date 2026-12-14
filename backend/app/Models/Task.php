<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Task extends Model
{
    // 一括登録・更新を許可するカラム
    protected $fillable = [
        'plant_id',
        'title',
        'scheduled_on',
        'completed_on',
        'memo',
    ];

    // 作業が所属する品目
    public function plant(): BelongsTo
    {
        return $this->belongsTo(Plant::class);
    }
}