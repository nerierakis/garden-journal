<?php

namespace App\Models;

use App\Models\Concerns\HasPhoto;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DiaryEntry extends Model
{
    use HasPhoto;

    private const PHOTO_PATH = 'diaries';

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
