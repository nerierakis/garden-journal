# 庭しごと帖を AWS に試験公開する

Mac のターミナルで、この変更が入った `garden-journal` のルートから実行します。デプロイするのは手元のファイルです。GitHub への push や Heroku の変更は不要です。

**料金を確認してください。** 東京リージョンで下の構成を 1 か月利用する場合、通常の基本料金は合計 **40 米ドル**です。税、転送量超過、手動スナップショットなどは別です。キャンペーンやクレジットは計算に入れていません。作成後は公開失敗時も課金が続きます。[公式料金](https://aws.amazon.com/jp/lightsail/pricing/)と対象アカウントを確認し、費用が合わなければ手順 1 で止めてください。

| リソース | 設定 | 基本料金の目安 |
|---|---|---|
| niwashigoto-app | Lightsail コンテナ Micro 1 GB × 1 台。標準 HTTPS ドメイン | 月 10 米ドル |
| niwashigoto-mysql | Lightsail MySQL 8 系 Standard 2 GB。保存時暗号化、非公開、TLS 接続 | 月 30 米ドル |

Next.js、Nginx、Laravel を 1 イメージにまとめます。独自ドメインや S3 は使いません。写真とセッションも専用 DB に保存します。**初回は空の DB** です。Mac や Heroku のデータは移しません。発表前にテスト用の品目と写真を用意してください。

## 1. 課金前の準備

Docker Desktop を起動してから、アプリのルートで次を実行します。

```sh
bash deploy/aws/prepare-mac
export AWS_PROFILE=garden
```

不足するツールだけを確認付きで導入し、コンテナをローカルでビルドします。続いて AWS のログインと読み取り確認を行います。既存のプロファイルを使う場合は `bash deploy/aws/prepare-mac 名前` と `export AWS_PROFILE=名前` に置き換えてください。**準備完了と表示されたら手順 2 へ**。起動中の Docker に接続できない場合は、Mac 本体のターミナルから実行してください。

### ひとつずつ実行する場合

1. Docker Desktop を起動します。Python 3 と Homebrew のある Mac を想定しています。AWS CLI v2 または Lightsail 用プラグインがなければ、下の `brew install` を実行します。
2. 対象アカウントにログインします。新規プロファイルなら、AWS CLI v2.32.0 以降で下の `aws login` を使い、リージョンを聞かれたら `ap-northeast-1` を選びます。既存の IAM Identity Center を使う場合は、既存のプロファイル名を指定し、`aws sso login --profile 名前` で認証します。ルートユーザーは使えません。
3. `check` は CLI、Docker 接続、アカウント、東京のプランと同名リソースを読み取り確認します。作成権限やクォータは実際の作成時にも確認が必要です。`build` は Apple シリコンでも Linux AMD64 用にビルドし、コンテナ内で GD、Nginx、PHP-FPM、メモリ上の SQLite マイグレーションと API ルートを確認します。初回はビルドに時間がかかります。

```sh
./deploy/aws/garden plan
brew install awscli aws/tap/lightsailctl
aws login --profile garden
export AWS_PROFILE=garden
./deploy/aws/garden check
./deploy/aws/garden build
```

新しいターミナルを開くたびに `export AWS_PROFILE=garden` を指定してください。実行権限が消えた場合は `python3 deploy/aws/garden check` のように起動できます。通信も課金もない模擬テストは `python3 deploy/aws/test_garden.py -v` です。

権限の目安は、東京の Lightsail のコンテナ・DB とプランの参照、専用リソースの作成・タグ付け、DB パスワード取得、レジストリへのログイン、イメージ登録、デプロイ作成です。初回のサービス連携ロール作成権限が必要な場合があります。既存の AWS 設定や IAM ポリシーをスクリプトから変更することはありません。

## 2. 専用リソースを作る

```sh
./deploy/aws/garden create
```

ビルドに成功したら、表示されたアカウント番号と料金を確認します。**`CREATE` とアカウント番号を入力すると有料リソースの作成が始まります。** 同名でプロジェクトタグが異なるリソースには書き込みません。途中で止まったら `./deploy/aws/garden status` を実行し、[Lightsail 管理画面](https://lightsail.aws.amazon.com/)でも東京を確認してください。片方だけ作成済みなら、再度 `create` で不足分を作れます。

## 3. Google の戻り先を追加する

1. 準備待ちの間に、表示された **承認済みのリダイレクト URI** をコピーします。`status` でも確認できます。末尾は `/auth/google/callback` です。
2. [Google Auth Platform のクライアント](https://console.cloud.google.com/auth/clients)で、庭しごと帖用のウェブアプリケーションを開きます。承認済みのリダイレクト URI に 1 件追加して保存します。localhost と Heroku の既存 URI は残します。テストユーザーを指定する設定なら、発表で使うアカウントも確認します。
3. 同じクライアントの ID とシークレットを手元に用意します。秘密情報は Git・チャット・画面共有やシェルのコマンド行に残さないでください。

## 4. 公開して確認する

```sh
./deploy/aws/garden deploy
```

コンテナが READY または RUNNING、DB が available になってから実行します。ビルド後、表示された `DEPLOY` とアカウント番号を入力します。初回のみ Google の ID とシークレットを非表示で入力します。DB パスワードは AWS から取得し、Laravel の APP_KEY は初回に生成します。次回以降は稼働中の鍵を引き継ぎます。**デプロイ設定に DB 管理ユーザーの認証情報、APP_KEY、Google の秘密情報が入ります。** 設定・履歴・ログを読める IAM 権限は必要な管理者に限定してください。この手順は専用の試験環境向けです。継続運用前には実行用 DB ユーザーの分離と秘密管理を見直してください。

起動時に未適用のマイグレーションを実行し、`/up` が成功してから公開します。同時に複数のデプロイを実行しないでください。公開後に HTTP の自動確認を行います。もう一度確認する場合は次のコマンドを使います。

```sh
./deploy/aws/garden status
./deploy/aws/garden verify
```

### 実演前のチェック

- [ ] 公開 URL をプライベートウインドウで開き、Google ログイン後に一覧へ移る。
- [ ] テスト品目を登録し、同じ日付で写真付き日記を 2 件作る。表示順と再読み込み後の写真を確認する。
- [ ] 翌月の日付から作業を開き、キャンセルと保存の両方で元の月に戻る。
- [ ] 写真付きの定期水やりを完了し、次の予定が 1 件作られる。編集で写真を差し替え・削除できる。
- [ ] ログアウト後に写真 URL を開き直しても画像が見えない。

## つまずいたら

| 状況 | 対応 |
|---|---|
| Docker に接続できない | Mac 本体のターミナルで Docker Desktop の起動後に `docker info` を確認。作成前の `build` からやり直す |
| 認証・権限エラー | `aws sts get-caller-identity --region ap-northeast-1` で対象を確認。ログイン期限、プロファイル、Lightsail 権限、アカウントの利用制限を確認 |
| 公開が失敗・待機中 | 再送前に Lightsail の Containers → niwashigoto-app → Deployments で状態とログを確認。DB が同じリージョンで available か、マイグレーションの失敗がないかを確認。DB の公開モードは有効にしない |
| redirect_uri_mismatch | `status` の URI と Google に登録した値を、末尾のスラッシュを含めて照合。別クライアントを使った場合は `deploy` で Google の設定を更新 |
| 直前の版に戻したい | Deployments の以前成功したバージョンから新規デプロイを作成。認証情報の変更があれば最新値を設定。古いアプリが現在の DB と互換か確認。アプリのロールバックだけでは DB は戻りません |

更新前には必要な DB スナップショットを取得してください。DB の復元は別インスタンスになるため、上の簡易スクリプトでは切り替えません。データが必要なときに `migrate:fresh`、再作成、DB 削除を行わないでください。初回公開が間に合わないときは、既存の Heroku 試験版とローカルでの新機能実演を分けられます。

## 利用を終了する

[Lightsail 管理画面](https://lightsail.aws.amazon.com/)でアカウント、東京、リソース名を再確認します。必要な記録の退避を済ませてからコンテナ `niwashigoto-app` と DB `niwashigoto-mysql` を削除してください。DB 削除で日記・写真・その他の記録が消えます。保持する最終スナップショットは別料金です。停止しただけでは課金が残り得ます。Google の承認済み URI から今回追加した 1 件だけを外し、[請求ダッシュボード](https://console.aws.amazon.com/billing/home)でも確認します。

## 公式資料

- [AWS CLI のログイン](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sign-in.html) ・ [Lightsail 用ツール](https://docs.aws.amazon.com/ja_jp/lightsail/latest/userguide/amazon-lightsail-install-software.html)
- [コンテナと DB の接続](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-connecting-container-service-to-database.html) ・ [MySQL の TLS](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-connecting-to-mysql-database-using-ssl.html)
- [Google のリダイレクト URI](https://developers.google.com/identity/protocols/oauth2/web-server) ・ [デプロイ履歴と再公開](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-container-services-deployment-versions.html) ・ [停止と課金](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-frequently-asked-questions-faq-billing-and-account-management.html)
