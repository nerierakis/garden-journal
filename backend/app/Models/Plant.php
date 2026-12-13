<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Plant extends Model
{
    // 所有ユーザー
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    // 植物の詳細情報
    public function detail(): HasOne
    {
        return $this->hasOne(PlantDetail::class);
    }

    // 作業一覧
    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    // 次の作業
    public function nextTask(): HasOne
    {
        return $this->hasOne(Task::class)
            ->ofMany([
                'scheduled_on' => 'min',
                'id' => 'min',
            ], function ($query) {
                $query->whereNull('completed_on')
                    ->whereNotNull('scheduled_on')
                    ->where('scheduled_on', '>=', today('Asia/Tokyo')->toDateString());
            });
    }

    // 栽培日記一覧
    public function diaryEntries(): HasMany
    {
        return $this->hasMany(DiaryEntry::class);
    }

    // 収穫月一覧
    public function harvestMonths(): HasMany
    {
        return $this->hasMany(PlantHarvestMonth::class);
    }
}