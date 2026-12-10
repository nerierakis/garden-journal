<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class PlantSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            $user = User::firstOrCreate(
                ['email' => 'garden-demo@example.com'],
                [
                    'name' => '開発用ユーザー',
                    'password' => Hash::make(Str::random(32)),
                ]
            );

            $plants = [
                [
                    'name' => 'ラズベリー（赤）', 'category' => '果樹',
                    'location' => '庭', 'cultivation_method' => '鉢植え',
                    'planted_on' => '2025-04-12',
                ],
                [
                    'name' => 'ブラックベリー', 'category' => '果樹',
                    'location' => '庭', 'cultivation_method' => '地植え',
                    'planted_on' => '2025-04-12',
                ],
                [
                    'name' => 'ボイセンベリー', 'category' => '果樹',
                    'location' => '庭', 'cultivation_method' => '鉢植え',
                    'planted_on' => '2025-05-03',
                ],
                [
                    'name' => 'じゃがいも', 'category' => '野菜',
                    'location' => '畑', 'cultivation_method' => '地植え',
                    'planted_on' => '2026-09-01',
                ],
                [
                    'name' => 'ラディッシュ', 'category' => '野菜',
                    'location' => '庭', 'cultivation_method' => 'プランター',
                    'planted_on' => '2026-10-05',
                ],
                [
                    'name' => 'ローズマリー', 'category' => 'ハーブ',
                    'location' => '庭', 'cultivation_method' => '鉢植え',
                    'planted_on' => '2026-05-18',
                ],
                [
                    'name' => 'ミニトマト', 'category' => '野菜',
                    'location' => '庭', 'cultivation_method' => 'プランター',
                    'planted_on' => null,
                    'archived_at' => '2026-09-30 00:00:00',
                ],
            ];

            $now = now();

            foreach ($plants as $plant) {
                // 同じ開発用ユーザー・同じ名前の品目があれば再利用する
                $plantId = DB::table('plants')
                    ->where('user_id', $user->id)
                    ->where('name', $plant['name'])
                    ->value('id');

                if ($plantId === null) {
                    $plantId = DB::table('plants')->insertGetId([
                        ...$plant,
                        'user_id' => $user->id,
                        'archived_at' => $plant['archived_at'] ?? null,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }

                // 品目に対応する詳細データを1件作る（内容は後で入力）
                if (! DB::table('plants_detail')->where('plant_id', $plantId)->exists()) {
                    DB::table('plants_detail')->insert([
                        'plant_id' => $plantId,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }
            }
        });
    }
}