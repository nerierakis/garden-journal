<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Validation\ValidationException;

class Photo extends Model
{
    protected $fillable = ['jpeg_base64'];

    protected $hidden = ['jpeg_base64'];

    private const PREFIX = 'data:image/jpeg;base64,';

    private const MAX_BYTES = 700 * 1024;

    private const MAX_EDGE = 2048;

    // ブラウザの縮小処理を通らないリクエストも、保存前に検査する。
    public static function prepare(array $fields): array
    {
        if (isset($fields['photo'])) {
            $fields['photo'] = self::encodeJpeg($fields['photo']);
        }

        return $fields;
    }

    private static function encodeJpeg(string $data): string
    {
        if (! str_starts_with($data, self::PREFIX) || strlen($data) > strlen(self::PREFIX) + 4 * ceil(self::MAX_BYTES / 3)) {
            self::reject();
        }

        $bytes = base64_decode(substr($data, strlen(self::PREFIX)), true);
        if ($bytes === false || strlen($bytes) > self::MAX_BYTES || ! str_ends_with($bytes, "\xff\xd9")) {
            self::reject();
        }

        $info = @getimagesizefromstring($bytes);
        if (! $info || $info[2] !== IMAGETYPE_JPEG || max($info[0], $info[1]) > self::MAX_EDGE) {
            self::reject();
        }

        $image = @imagecreatefromstring($bytes);
        if (! $image) {
            self::reject();
        }

        // EXIFの位置情報などを残さないよう、画素からJPEGを作り直す。
        foreach ([85, 72, 55, 35, 20] as $quality) {
            ob_start();
            try {
                imagejpeg($image, null, $quality);
                $jpeg = ob_get_contents();
            } finally {
                ob_end_clean();
            }

            if ($jpeg && strlen($jpeg) <= self::MAX_BYTES) {
                return base64_encode($jpeg);
            }
        }

        self::reject();
    }

    private static function reject(): never
    {
        throw ValidationException::withMessages([
            'photo' => '写真を読み込めません。長辺2048px、700KB以内のJPEG画像を選択してください。',
        ]);
    }
}
