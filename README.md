# 庭しごと帖

植物ごとに、水やり・施肥・剪定と成長の様子を記録する栽培日誌アプリ。

## 使い方

- 栽培中の品目を登録し、品目詳細から作業や日記を追加します。収穫の目安月は複数選べます。
- カレンダーの日付または空いている場所を押すと、その日の作業を追加できます。予定の見出しから編集できます。登録・変更・キャンセル後は開いていた月へ戻ります。
- 水やりなどの繰り返しは 1〜365 日ごとに設定できます。完了後に、元の予定日を基準として完了日より後の次回分を 1 件作ります。作業名・品目・メモ・間隔を引き継ぎ、写真は元の記録に残します。未完了に戻しても次回分は消えません。停止は次回分の「繰り返し」を「なし」にするか、その予定を削除します。
- 日記は同じ日に何件でも登録できます。日記の日付、登録時刻、ID の順で並びます。日記一覧と品目詳細で「新しい順」「古い順」を切り替えられます。日付の横の登録時刻は日本時間です。
- 日記・作業それぞれに写真を 1 枚添付できます。JPEG、PNG、WebP の 12 MB 以下が対象です。長辺は最大 8,192 px、総画素数は 4,800 万画素までです。ブラウザで縮小した JPEG をサーバー側で再処理し、専用テーブルに保存します。写真の差し替えと削除、一覧や詳細での拡大表示に対応しています。元画像は別途保管してください。

## 実行手順

**[AWS への公開準備から動作確認まで](deploy/aws/README.md)**。今回の試験公開には Lightsail の標準 HTTPS アドレスを使います。初回は専用の空の MySQL で開始します。[既存の Heroku 用手順](deploy/README.md)も残しています。

### 以前の Mac 環境で確認する場合

これまでの `backend/.env`、Google 認証設定と開発用 DB がある作業フォルダ向けです。Docker Desktop を起動し、対象が開発用 DB であることを確認してください。必要なデータのバックアップを取ってから、プロジェクトのルートで実行します。

```sh
docker compose up -d --build db backend
docker compose exec backend composer install
docker compose exec backend php artisan migrate:status
docker compose exec backend php artisan migrate
docker compose up -d frontend
```

画像処理に必要な PHP GD を追加したため、最初はバックエンドを再ビルドします。開発用 DB の初期化は不要です。起動後は [localhost:3000](http://localhost:3000/) を開きます。既存の Heroku 用 DB は容量を確認してから写真を保存してください。

### テスト

```sh
cd frontend
npm ci
npm run build -- --webpack
npm run lint
node --test tests/garden.test.mjs
cd ../backend
APP_ENV=testing DB_CONNECTION=sqlite DB_DATABASE=:memory: DB_URL='' php vendor/bin/phpunit
cd ..
python3 deploy/aws/test_garden.py -v
```

Node.js 24、PHP 8.4 以上と GD、PDO SQLite、Composer でインストールした依存パッケージを想定します。最後のテストは AWS へ接続しません。

## 構成

| 担当 | 採用案 | 「庭しごと帖」での役割 |
|---|---|---|
| フロントエンド | **Next.js＋React＋TypeScript** | S01〜S06の画面、フォーム、カレンダー、一覧表示 |
| バックエンド | **PHP＋Laravel** | 入力チェック、品目・作業・日記の登録や取得、利用者ごとのアクセス制御 |
| データベース | **MySQL 8.4系** | 作成済みER図のユーザー・品目・作業・日記などを保存 |
| Googleログイン | **Laravel Socialite** | Googleアカウントによる認証 |
| APIの認証 | **Laravel SanctumのCookie認証** | ログイン中の利用者からのAPI操作を受け付ける |
| アプリの公開先 | **AWS Lightsail Containers（試験公開用）** | Next.jsとLaravelを実行 |
| DBの公開環境 | **Lightsail マネージド MySQL（試験公開用）** | 本番データを保存 |
| リクエストの振り分け | **Nginx** | 画面へのアクセスをNext.js、APIへのアクセスをLaravelへ送る |
| ローカル開発環境 | **Docker Compose** | PHP・MySQLなどのバージョンを揃える |
| ソース管理 | **Git／GitHub** | アプリと設計資料の変更履歴を管理 |
