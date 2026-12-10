<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * 画面確認用の架空データ。栽培方法を推奨するものではありません。
 * 日付は画面の基準月（2026年11月）と作成日（2026年12月10日）に固定。
 * 実行日が変わっても同じサンプルが追加され続けないようにしています。
 */
class GardenDemoSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        if (! app()->environment(['local', 'testing'])) {
            throw new RuntimeException('GardenDemoSeederはローカル・テスト環境専用です。');
        }

        DB::transaction(function () {
            // 既存の7品目と開発用ユーザーを再利用。空のDBでも作成できます。
            $this->call(PlantSeeder::class);

            $user = DB::table('users')->where('email', 'garden-demo@example.com')->first();

            if ($user === null) {
                throw new RuntimeException('開発用ユーザーが見つかりません。');
            }

            DB::table('users')->where('id', $user->id)->whereNull('display_name')->update([
                'display_name' => '庭しごとデモ',
                'updated_at' => now(),
            ]);

            // IDの数値を決め打ちせず、このユーザーの品目を名前から取得します。
            $plantIds = DB::table('plants')
                ->where('user_id', $user->id)
                ->pluck('id', 'name');

            foreach ($this->details() as $name => $values) {
                $plantId = $plantIds->get($name);
                $detail = DB::table('plants_detail')->where('plant_id', $plantId)->first();

                if ($detail === null) {
                    throw new RuntimeException("品目の詳細が見つかりません: {$name}");
                }

                // 最初のPlantSeederで作成した空欄を埋め、入力済みの内容は保持。
                $missing = array_filter(
                    $values,
                    fn ($value, $column) => $detail->{$column} === null,
                    ARRAY_FILTER_USE_BOTH,
                );

                if ($missing !== []) {
                    DB::table('plants_detail')->where('plant_id', $plantId)->update([
                        ...$missing,
                        'updated_at' => now(),
                    ]);
                }
            }

            foreach ($this->tasks() as $task) {
                $plantId = $plantIds->get($task['plant']);
                unset($task['plant']);

                // デモ内では作業名を品目ごとに一意にし、完了操作後も再利用。
                $this->insertMissing('tasks', [
                    'plant_id' => $plantId,
                    'title' => $task['title'],
                ], [
                    ...$task,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }

            foreach ($this->diaries() as $diary) {
                $plantId = $plantIds->get($diary['plant']);
                unset($diary['plant']);

                // デモは各品目・各日1件。再実行時も編集済みの本文を保持。
                $this->insertMissing('diary_entries', [
                    'plant_id' => $plantId,
                    'entry_date' => $diary['entry_date'],
                ], [
                    ...$diary,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }

            foreach ($this->harvestMonths() as $name => $months) {
                foreach ($months as $month) {
                    $this->insertMissing('plant_harvest_months', [
                        'plant_id' => $plantIds->get($name),
                        'harvest_month' => $month,
                    ]);
                }
            }
        });
    }

    private function insertMissing(string $table, array $identity, array $values = []): void
    {
        if (! DB::table($table)->where($identity)->exists()) {
            DB::table($table)->insert([...$identity, ...$values]);
        }
    }

    private function details(): array
    {
        return [
            'ラズベリー（赤）' => [
                'region' => '千葉県',
                'sunlight' => '日向',
                'flowering_period' => '春ごろ',
                'fertilizer_notes' => '使用した肥料の種類と量を記録する。',
                'fertilizing_timing_notes' => '次回の施肥予定は作業一覧で管理する。',
                'pruning_timing_notes' => '剪定前後の枝の状態を写真とメモに残す。',
                'watering_timing_notes' => '鉢の乾き具合を確認した日を記録する。',
                'soil_notes' => '植え替えで使った用土の袋を撮影しておく。',
                'pot_notes' => '2026年11月7日に大きな鉢へ植え替えた。',
                'disease_notes' => '気になる葉の変化を見つけたら日記に残す。',
                'pest_notes' => '葉の表と裏の様子を観察する。',
                'pesticide_notes' => '使用記録なし。',
                'care_notes' => "【表示確認用】庭の鉢で栽培中。\n作業履歴と日記を見比べて、次の予定を決める。",
            ],
            'ブラックベリー' => [
                'region' => '千葉県',
                'sunlight' => '日向',
                'flowering_period' => '春ごろ',
                'soil_notes' => '庭の地植えスペース。',
                'care_notes' => '枝の伸び方を記録している。施肥の予定を見直したい。',
            ],
            'ボイセンベリー' => [
                'region' => '千葉県',
                'sunlight' => '半日陰',
                'flowering_period' => '春ごろ',
                'pot_notes' => '庭の鉢。支柱の位置を確認中。',
                'care_notes' => '誘引する位置を決めてから作業する。',
            ],
            'じゃがいも' => [
                'region' => '千葉県',
                'sunlight' => '日向',
                'soil_notes' => '畑の手前の区画。',
                'care_notes' => '土寄せの実施日と、収穫の様子を記録する。',
            ],
            'ラディッシュ' => [
                'region' => '千葉県',
                'sunlight' => '日向',
                'pot_notes' => '庭のプランター。',
                'care_notes' => '葉の枚数と株間を写真で見比べる。',
            ],
            'ローズマリー' => [
                'sunlight' => '日向',
                'pot_notes' => '玄関に近い庭の鉢。',
                'care_notes' => '地域・開花時期・収穫月が未設定の場合の表示確認用。',
            ],
            'ミニトマト' => [
                'region' => '千葉県',
                'sunlight' => '日向',
                'pot_notes' => '栽培終了後、プランターを片付けた。',
                'care_notes' => '2026年9月30日に栽培終了。過去の作業と日記を残している。',
            ],
        ];
    }

    private function tasks(): array
    {
        return [
            [
                'plant' => 'ラズベリー（赤）', 'title' => '発根を確認する',
                'scheduled_on' => '2026-11-21', 'completed_on' => null,
                'memo' => '確認した様子を日記に残す。',
            ],
            [
                'plant' => 'ラズベリー（赤）', 'title' => '支柱を用意する',
                'scheduled_on' => null, 'completed_on' => null,
                'memo' => null,
            ],
            [
                'plant' => 'ラズベリー（赤）', 'title' => '大きな鉢に植え替える',
                'scheduled_on' => '2026-11-07', 'completed_on' => '2026-11-07',
                'memo' => '使用した鉢をメモした。',
            ],
            [
                'plant' => 'ラズベリー（赤）', 'title' => '鉢の乾き具合を確認する',
                'scheduled_on' => '2026-12-10', 'completed_on' => null,
                'memo' => '確認後に実施日を登録する。',
            ],
            [
                'plant' => 'ラズベリー（赤）', 'title' => '枝の状態を撮影する',
                'scheduled_on' => '2026-12-13', 'completed_on' => null,
                'memo' => '前回と同じ向きから撮影する。',
            ],
            [
                'plant' => 'ブラックベリー', 'title' => '施肥の予定を見直す',
                'scheduled_on' => '2026-11-23', 'completed_on' => null,
                'memo' => 'これまでの記録を確認する。',
            ],
            [
                'plant' => 'ボイセンベリー', 'title' => '誘引の位置を決める',
                'scheduled_on' => '2026-11-28', 'completed_on' => null,
                'memo' => '支柱の配置をメモしてから作業する。',
            ],
            [
                'plant' => 'じゃがいも', 'title' => '土寄せをする',
                'scheduled_on' => '2026-12-08', 'completed_on' => '2026-12-09',
                'memo' => '予定より1日遅れて実施した。',
            ],
            [
                'plant' => 'ラディッシュ', 'title' => '間引きをする',
                'scheduled_on' => '2026-12-12', 'completed_on' => null,
                'memo' => '作業前後の株の様子を記録する。',
            ],
            [
                'plant' => 'ローズマリー', 'title' => '葉の状態を確認する',
                'scheduled_on' => '2026-12-09', 'completed_on' => null,
                'memo' => '前回の日記と見比べる。',
            ],
            [
                'plant' => 'ローズマリー', 'title' => '葉を観察する',
                'scheduled_on' => null, 'completed_on' => '2026-12-05',
                'memo' => '予定を登録せず、実施した作業を記録した。',
            ],
            [
                'plant' => 'ミニトマト', 'title' => '支柱と鉢を片付ける',
                'scheduled_on' => '2026-09-30', 'completed_on' => '2026-09-30',
                'memo' => '栽培を終了し、道具を片付けた。',
            ],
        ];
    }

    private function diaries(): array
    {
        return [
            [
                'plant' => 'ラズベリー（赤）', 'entry_date' => '2026-11-18',
                'memo' => '新しい芽の様子を観察。次の確認日も決めておく。',
            ],
            [
                'plant' => 'ラズベリー（赤）', 'entry_date' => '2026-11-01',
                'memo' => '前回の手入れを見返し、次に試したいことを残した。',
            ],
            [
                'plant' => 'ラズベリー（赤）', 'entry_date' => '2026-12-10',
                'memo' => "朝、鉢と葉の様子を確認した。\n前回の写真と見比べられるように、同じ場所から撮影した。\n次回は枝の状態も記録する。長い文章と改行の表示を確認するための日記。",
            ],
            [
                'plant' => 'ブラックベリー', 'entry_date' => '2026-11-15',
                'memo' => '枝の伸び方を記録。次の作業予定を確認した。',
            ],
            [
                'plant' => 'ボイセンベリー', 'entry_date' => '2026-11-20',
                'memo' => '鉢の置き場所を撮影。誘引する位置を考えている。',
            ],
            [
                'plant' => 'じゃがいも', 'entry_date' => '2026-12-09',
                'memo' => '土寄せ後の畑の様子を記録した。',
            ],
            [
                'plant' => 'ラディッシュ', 'entry_date' => '2026-12-06',
                'memo' => '葉の枚数を確認した。次は株間の様子も見たい。',
            ],
            [
                'plant' => 'ラディッシュ', 'entry_date' => '2026-12-10',
                'memo' => '間引き前の状態を記録。作業予定を12日に登録した。',
            ],
            [
                'plant' => 'ローズマリー', 'entry_date' => '2026-12-05',
                'memo' => '葉の色と香りを観察した。',
            ],
            [
                'plant' => 'ミニトマト', 'entry_date' => '2026-09-30',
                'memo' => '今年の栽培を終了。来年の参考になるよう、最後の様子を記録した。',
            ],
        ];
    }

    private function harvestMonths(): array
    {
        return [
            'ラズベリー（赤）' => [6, 7],
            'ブラックベリー' => [6, 7, 8],
            'ボイセンベリー' => [6, 7],
            'じゃがいも' => [11, 12],
            'ラディッシュ' => [11, 12],
            'ローズマリー' => [],
            'ミニトマト' => [7, 8, 9],
        ];
    }
}
