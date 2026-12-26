<?php

namespace App\Models;

use App\Models\Concerns\HasPhoto;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Validation\ValidationException;

class Task extends Model
{
    use HasPhoto;

    private const PHOTO_PATH = 'tasks';

    protected $fillable = [
        'plant_id',
        'title',
        'scheduled_on',
        'completed_on',
        'memo',
        'repeat_every_days',
    ];

    protected $casts = [
        'repeat_every_days' => 'integer',
        'repeat_generated_at' => 'datetime',
    ];

    public function plant(): BelongsTo
    {
        return $this->belongsTo(Plant::class);
    }

    // 新規・編集・完了ボタンはすべて同じ経路を通す。更新時は呼出元で行ロックする。
    public function saveWithNextOccurrence(): void
    {
        $interval = $this->repeat_every_days;
        if ($interval && ! $this->scheduled_on) {
            throw ValidationException::withMessages([
                'scheduled_on' => '繰り返す場合は作業予定日を指定してください。',
            ]);
        }

        $this->save();
        if (! $interval || ! $this->completed_on || $this->repeat_generated_at) {
            return;
        }

        // 元の予定日が基準。遅れて完了した場合は、完了日を過ぎるまで間隔を進める。
        $start = CarbonImmutable::parse($this->scheduled_on, 'Asia/Tokyo');
        $completed = CarbonImmutable::parse($this->completed_on, 'Asia/Tokyo');
        $days = (int) $start->diffInDays($completed, false);
        $steps = max(1, intdiv($days, $interval) + 1);
        $next = $start->addDays($steps * $interval);

        if ($next->year > 9999) {
            throw ValidationException::withMessages([
                'scheduled_on' => '次回の予定日を計算できません。指定日を確認してください。',
            ]);
        }

        // 写真と完了日は今回の記録だけに残す。次回は独立した未完了の作業になる。
        self::create([
            'plant_id' => $this->plant_id,
            'title' => $this->title,
            'memo' => $this->memo,
            'scheduled_on' => $next->toDateString(),
            'repeat_every_days' => $interval,
        ]);

        $this->repeat_generated_at = now();
        $this->save();
    }
}
