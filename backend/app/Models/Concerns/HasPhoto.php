<?php

namespace App\Models\Concerns;

use App\Models\Photo;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Http\Response;

trait HasPhoto
{
    // PHP 8.4 で Eloquent のプロパティを再定義せず、各モデルの設定に追加する。
    public function initializeHasPhoto(): void
    {
        $this->append('photo_url');
        $this->makeHidden(['attached_photo_id', 'photo']);
    }

    public function photo(): HasOne
    {
        return $this->hasOne(Photo::class);
    }

    // 一覧に画像データを含めず、写真の有無とバージョンだけを1回のSQLで取得する。
    public function scopeWithPhotoUrl(Builder $query): Builder
    {
        return $query->withMax('photo as attached_photo_id', 'id');
    }

    public function getPhotoUrlAttribute(): ?string
    {
        $version = $this->attributes['attached_photo_id'] ?? null;

        return $version ? '/api/'.self::PHOTO_PATH."/{$this->id}/photo?v={$version}" : null;
    }

    // 親の保存と同じトランザクション内で呼ぶ。省略なら保持、null なら削除。
    public function syncPhoto(array $fields): void
    {
        if (! array_key_exists('photo', $fields)) {
            return;
        }

        $this->photo()->delete();
        if ($fields['photo'] !== null) {
            $this->photo()->create(['jpeg_base64' => $fields['photo']]);
        }
    }

    // 所有者の確認後、画像専用のAPIでのみ本体を返す。
    public function photoResponse(): Response
    {
        $photo = $this->photo()->firstOrFail();

        return response(base64_decode($photo->jpeg_base64), 200, [
            'Content-Type' => 'image/jpeg',
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
            'Cross-Origin-Resource-Policy' => 'same-site',
        ]);
    }
}
