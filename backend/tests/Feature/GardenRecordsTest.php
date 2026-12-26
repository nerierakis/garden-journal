<?php

namespace Tests\Feature;

use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class GardenRecordsTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    private int $plantId;

    // RefreshDatabase による既存データの初期化を防止する。
    protected function beforeRefreshingDatabase(): void
    {
        $driver = config('database.default');
        $database = config("database.connections.{$driver}.database");
        $safe = ($driver === 'sqlite' && $database === ':memory:')
            || (in_array($driver, ['mysql', 'mariadb'], true) && $database === 'garden_journal_test');
        if (! app()->environment('testing') || ! $safe || config("database.connections.{$driver}.url")) {
            throw new \RuntimeException('テスト専用のDBを指定してください。');
        }
    }

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo(Carbon::parse('2026-12-26 21:00:00 UTC')); // 日本時間 12/27 06:00
        $this->owner = User::factory()->create();
        $this->actingAs($this->owner);
        $this->plantId = $this->postJson('/api/plants', ['name' => 'ラズベリー'])
            ->assertCreated()->json('id');
    }

    private function signInAs(?User $user): void
    {
        $this->app['auth']->forgetGuards();
        if ($user) {
            $this->actingAs($user);
        }
    }

    private function jpeg(int $width = 12): string
    {
        $image = imagecreatetruecolor($width, 10);
        ob_start();
        imagejpeg($image);
        $jpeg = ob_get_clean();

        // JPEGコメントを足して、画像本体以外の情報が保存されないことを確認する。
        $comment = 'private camera data';
        $jpeg = substr($jpeg, 0, 2)."\xff\xfe".pack('n', strlen($comment) + 2).$comment.substr($jpeg, 2);

        return 'data:image/jpeg;base64,'.base64_encode($jpeg);
    }

    private function task(array $fields = []): array
    {
        return array_merge([
            'plant_id' => $this->plantId,
            'title' => '水やり',
            'memo' => '朝、土を確認',
            'scheduled_on' => '2026-12-19',
        ], $fields);
    }

    private function diary(string $memo, string $day = '2026-12-27'): array
    {
        return ['plant_id' => $this->plantId, 'memo' => $memo, 'entry_date' => $day];
    }

    public static function endpoints(): array
    {
        return [['tasks'], ['diaries']];
    }

    #[DataProvider('endpoints')]
    public function test_photo_is_private_and_not_in_list_payloads(string $resource): void
    {
        $body = $resource === 'tasks' ? $this->task() : $this->diary('新芽が出た');
        $uri = '/api/'.$resource;
        $id = $this->postJson($uri, $body + ['photo' => $this->jpeg()])->assertCreated()->json('id');
        $record = "$uri/$id";
        $item = $this->getJson($record)->assertOk();
        $url = $item->json('photo_url');
        $this->assertStringStartsWith("$record/photo?v=", $url);
        $item->assertJsonMissingPath('photo')->assertJsonMissingPath('attached_photo_id');
        $list = $this->getJson($uri)->assertOk()->assertJsonPath('0.photo_url', $url);
        $this->assertStringNotContainsString('jpeg_base64', $list->getContent());
        $path = $resource === 'tasks' ? 'tasks' : 'records';
        $this->getJson('/api/plants/'.$this->plantId)->assertOk()->assertJsonPath("$path.0.photo_url", $url);

        $response = $this->get($url)->assertOk()->assertHeader('Content-Type', 'image/jpeg')
            ->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));
        $this->assertStringContainsString('private', $response->headers->get('Cache-Control'));
        $this->assertSame(12, getimagesizefromstring($response->getContent())[0]);
        $this->assertStringNotContainsString('private camera data', $response->getContent());

        $this->signInAs(null);
        $this->get($url)->assertUnauthorized();
        $this->signInAs(User::factory()->create());
        $anotherPlant = $this->postJson('/api/plants', ['name' => '別の庭'])->assertCreated()->json('id');
        $this->get($url)->assertNotFound();
        $this->getJson($record)->assertNotFound();
        $this->getJson($uri)->assertExactJson([]);
        $this->postJson($uri, $body + ['photo' => $this->jpeg()])->assertNotFound();
        $this->putJson($record, array_merge($body, ['plant_id' => $anotherPlant, 'photo' => null]))->assertNotFound();
        $this->deleteJson($record)->assertNotFound();
        $this->assertDatabaseCount('photos', 1);
    }

    public function test_photo_can_be_loaded_by_a_browser_using_the_frontend_session_cookie(): void
    {
        $id = $this->postJson('/api/diaries', $this->diary('写真') + ['photo' => $this->jpeg()])
            ->assertCreated()->json('id');
        $this->signInAs(null);

        config(['sanctum.stateful' => ['localhost:3000']]);
        $this->withSession([auth('web')->getName() => $this->owner->id]);
        $session = session()->getId();
        session()->save();
        session()->flush();

        $this->withCookie(config('session.cookie'), $session)
            ->get("/api/diaries/$id/photo", [
                'Accept' => 'image/webp,image/*,*/*;q=0.8',
                'Referer' => 'http://localhost:3000/',
                'Origin' => 'http://localhost:3000',
            ])
            ->assertOk()
            ->assertHeader('Content-Type', 'image/jpeg')
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:3000')
            ->assertHeader('Access-Control-Allow-Credentials', 'true');
    }

    #[DataProvider('endpoints')]
    public function test_photo_keep_replace_clear_and_cascade_delete(string $resource): void
    {
        $body = $resource === 'tasks' ? $this->task() : $this->diary('花が咲いた');
        $uri = '/api/'.$resource;
        $id = $this->postJson($uri, $body)->assertCreated()->json('id');
        $record = "$uri/$id";
        $this->getJson($record)->assertJsonPath('photo_url', null);
        $this->get("$record/photo")->assertNotFound();

        $this->putJson($record, $body + ['photo' => $this->jpeg()])->assertOk();
        $original = $this->getJson($record)->json('photo_url');

        $this->putJson($record, $body)->assertOk();
        $this->getJson($record)->assertJsonPath('photo_url', $original);
        $this->putJson($record, $body + ['photo' => 'data:image/jpeg;base64,AAAA'])->assertUnprocessable();
        $this->getJson($record)->assertJsonPath('photo_url', $original);

        $this->putJson($record, $body + ['photo' => $this->jpeg(33)])->assertOk();
        $new = $this->getJson($record)->json('photo_url');
        $this->assertNotSame($original, $new);
        $this->assertSame(33, getimagesizefromstring($this->get($new)->assertOk()->getContent())[0]);
        $this->assertDatabaseCount('photos', 1);

        $this->putJson($record, $body + ['photo' => null])->assertOk();
        $this->assertDatabaseCount('photos', 0);
        $this->get($new)->assertNotFound();

        $this->putJson($record, $body + ['photo' => $this->jpeg()])->assertOk();
        $this->deleteJson($record)->assertSuccessful();
        $this->assertDatabaseCount('photos', 0);
    }

    public function test_photo_validation_rejects_spoofed_oversized_or_invalid_image_without_partial_save(): void
    {
        foreach ([
            'data:image/png;base64,SGVsbG8=',
            'data:image/jpeg;base64,!!!!',
            'data:image/jpeg;base64,'.base64_encode("invalid\xff\xd9"),
            'data:image/jpeg;base64,'.base64_encode(str_repeat('a', 700 * 1024 + 1)),
            $this->jpeg(2049),
            ['file' => $this->jpeg()],
        ] as $photo) {
            $this->postJson('/api/diaries', $this->diary('test') + ['photo' => $photo])
                ->assertUnprocessable()->assertJsonValidationErrors('photo');
        }

        $this->assertDatabaseCount('diary_entries', 0);
        $this->assertDatabaseCount('photos', 0);
    }

    public function test_same_day_diaries_and_completed_tasks_are_newest_first_even_after_an_edit(): void
    {
        $morning = $this->postJson('/api/diaries', $this->diary('朝'))->assertCreated()->json('id');
        $this->postJson('/api/diaries', $this->diary('昼'))->assertCreated(); // 同じ秒はIDで順序を決める
        $this->travel(1)->hour();
        $task = $this->postJson('/api/tasks', $this->task([
            'completed_on' => '2026-12-27',
            'photo' => $this->jpeg(),
        ]))->assertCreated()->json('id');
        $this->travel(1)->hour();
        $this->postJson('/api/diaries', $this->diary('夜'))->assertCreated();
        $this->postJson('/api/diaries', $this->diary('前日', '2026-12-26'))->assertCreated();
        $this->putJson('/api/diaries/'.$morning, $this->diary('朝・訂正'))->assertOk();

        $diaries = $this->getJson('/api/diaries')->assertOk()->json();
        $this->assertSame(['夜', '昼', '朝・訂正', '前日'], array_column($diaries, 'memo'));
        $records = $this->getJson('/api/plants/'.$this->plantId)->assertOk()->json('records');
        $this->assertSame(['夜', '朝、土を確認', '昼', '朝・訂正', '前日'], array_column($records, 'memo'));
        $this->assertSame('2026-12-27', $records[0]['date']);
        $this->assertStringStartsWith("/api/tasks/$task/photo?", $records[1]['photo_url']);
    }

    public function test_recurrence_creates_a_single_next_task_when_completed_and_can_be_stopped(): void
    {
        $id = $this->postJson('/api/tasks', $this->task([
            'repeat_every_days' => 3,
            'photo' => $this->jpeg(),
        ]))->assertCreated()->json('id');
        $this->assertDatabaseCount('tasks', 1);

        $endpoint = "/api/tasks/$id/completion";
        $this->patchJson($endpoint, ['completed' => true])->assertOk()->assertJsonPath('completed_on', '2026-12-27');
        $this->patchJson($endpoint, ['completed' => true])->assertOk();
        $this->patchJson($endpoint, ['completed' => false])->assertOk();
        $this->patchJson($endpoint, ['completed' => true])->assertOk();
        $this->assertDatabaseCount('tasks', 2);
        $this->assertDatabaseCount('photos', 1);

        $tasks = $this->getJson('/api/tasks')->assertOk()->json();
        $this->assertNotNull($tasks[0]['repeat_generated_at']);
        $next = $tasks[1];
        $this->assertSame('2026-12-28', $next['scheduled_on']); // 19,22,25,28
        $this->assertSame('水やり', $next['title']);
        $this->assertSame('朝、土を確認', $next['memo']);
        $this->assertSame(3, $next['repeat_every_days']);
        $this->assertNull($next['completed_on']);
        $this->assertNull($next['repeat_generated_at']);
        $this->assertNull($next['photo_url']);

        $this->putJson('/api/tasks/'.$next['id'], $this->task([
            'scheduled_on' => $next['scheduled_on'], 'repeat_every_days' => null,
        ]))->assertOk();
        $this->patchJson('/api/tasks/'.$next['id'].'/completion', ['completed' => true])->assertOk();
        $this->assertDatabaseCount('tasks', 2);
    }

    public function test_already_completed_task_and_editing_a_task_also_generate_exactly_one_next_occurrence(): void
    {
        $body = $this->task([
            'scheduled_on' => '2028-02-28', 'completed_on' => '2028-02-27', 'repeat_every_days' => 1,
        ]);
        $id = $this->postJson('/api/tasks', $body)->assertCreated()->json('id');
        $this->putJson("/api/tasks/$id", $body)->assertOk();
        $this->assertDatabaseCount('tasks', 2);
        $next = Task::whereNull('completed_on')->sole();
        $this->assertSame('2028-02-29', $next->scheduled_on);

        $nextBody = $this->task([
            'scheduled_on' => '2028-02-29', 'completed_on' => '2028-02-29', 'repeat_every_days' => 1,
        ]);
        $this->putJson("/api/tasks/{$next->id}", $nextBody)->assertOk();
        $this->putJson("/api/tasks/{$next->id}", $nextBody)->assertOk();
        $this->assertDatabaseCount('tasks', 3);
        $this->assertSame('2028-03-01', Task::whereNull('completed_on')->sole()->scheduled_on);
    }

    public function test_invalid_intervals_and_repeated_tasks_without_a_date_are_not_saved(): void
    {
        foreach ([0, -1, 366, 1.5, 'weekly'] as $days) {
            $this->postJson('/api/tasks', $this->task(['repeat_every_days' => $days]))
                ->assertUnprocessable()->assertJsonValidationErrors('repeat_every_days');
        }

        $this->postJson('/api/tasks', $this->task(['scheduled_on' => null, 'repeat_every_days' => 3]))
            ->assertUnprocessable()->assertJsonValidationErrors('scheduled_on');
        $this->postJson('/api/tasks', $this->task([
            'scheduled_on' => '9999-12-31', 'completed_on' => '9999-12-31', 'repeat_every_days' => 1,
        ]))->assertUnprocessable()->assertJsonValidationErrors('scheduled_on');
        $this->assertDatabaseCount('tasks', 0);

        $id = $this->postJson('/api/tasks', $this->task(['scheduled_on' => null]))
            ->assertCreated()->json('id');
        $this->patchJson("/api/tasks/$id/completion", ['completed' => true])->assertOk();
        $this->assertDatabaseCount('tasks', 1);
    }

    public function test_archived_tasks_are_excluded_from_calendar_and_restored_without_losing_data(): void
    {
        $this->postJson('/api/tasks', $this->task(['photo' => $this->jpeg()]))->assertCreated();
        $path = '/api/plants/'.$this->plantId;

        $this->patchJson("$path/archive")->assertOk();
        $this->getJson('/api/tasks')->assertOk()->assertExactJson([]);
        $this->getJson($path)->assertOk()->assertJsonCount(1, 'tasks');

        $this->patchJson("$path/restore")->assertOk();
        $this->getJson('/api/tasks')->assertOk()->assertJsonCount(1);
        $this->assertDatabaseCount('photos', 1);
    }
}
