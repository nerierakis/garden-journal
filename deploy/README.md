# 庭しごと帖のHeroku公開

Next.js、Nginx、Laravelを1つのWeb dynoで動かします。ブラウザからは同じドメインで画面とAPIにアクセスします。Macの開発環境では従来のCompose設定が使えます。

## Heroku Buttonで新規作成する場合

Ecoの有効な契約と、JawsDB Mariaの無料プランを確認します。[Herokuの作成画面](https://www.heroku.com/deploy?template=https://github.com/nerierakis/garden-journal/tree/garden-heroku) は、アプリ専用の鍵の生成と、無料DBの作成を指定しています。初期状態はWeb dynoを0台にしています。作成後に次の表のAPP_URLとGoogleの2項目を設定し、Google側にもリダイレクトURIを追加します。APP_KEYは自動で生成されるため設定は不要です。ResourcesでEcoのWeb dynoを1台にしてから動作確認を行います。

## Heroku CLIで新規作成する場合

1. Macで `heroku login` を実行し、`heroku auth:whoami` でアカウントを確認します。Herokuの [Billing](https://dashboard.heroku.com/account/billing) でEco契約と残り時間を確認します。未契約の場合、初回デプロイでBasic料金が発生し得ます。
2. このリポジトリのルートで `heroku apps:create --stack container --region us --remote garden` を実行し、庭しごと帖専用の新規アプリを作成します。既存のECサイトやそのDBには接続しません。実際のアプリ名とWeb URLを控えます。
3. 新しいアプリのResourcesで **JawsDB Maria** の **Kitefin Shared Free** が無料と表示されることを確認し、専用DBを追加します。容量は5MBです。既存DBを共有せず、プランが利用できない場合は有料プランへの変更前に費用を確認します。アドオンの `JAWSDB_MARIA_URL` が発行されるまで待ちます。代わりに専用のHeroku Postgresを選んだ場合だけ `DATABASE_URL` を使います。両方を設定すると起動を中止します。
4. 新規アプリのSettings → Config Varsに以下の4項目を設定します。値をGitやチャットに残さないでください。

| Key | 設定する値 |
| --- | --- |
| APP_URL | Herokuが発行した実際のHTTPS URL。末尾のスラッシュを除く |
| APP_KEY | 新しく生成した32バイトの鍵。Macで `printf 'base64:%s' "$(openssl rand -base64 32)" \| pbcopy` を実行し貼り付ける |
| GOOGLE_CLIENT_ID | 庭しごと帖用のGoogle OAuthウェブクライアントID |
| GOOGLE_CLIENT_SECRET | 同じクライアントのシークレット |

5. Google Cloudの対象クライアントの「承認済みのリダイレクトURI」に、実際のAPP_URLの末尾に `/auth/google/callback` を付けたURLを追加します。ローカル用の設定は残します。Google側がテスト中の場合は、利用するアカウントをテストユーザーに追加します。

## 公開と確認

`git remote get-url garden` で新しいアプリ名を確認してから実行します。

```sh
git push garden HEAD:main
heroku releases --remote garden
heroku ps --remote garden
```

リリース時に未適用のマイグレーションが実行されます。開発用のデータはインポートされません。公開後は `./deploy/smoke https://実際のホスト名` で画面と同じJSONリクエストを確認します。末尾に `--direct` を付けると、APIのURLを直接開いた場合にも未認証で401が返るか検証します。その後、Googleでログインしてテスト用の品目で「室内」「ベランダ」の絞り込みとアーカイブ、栽培再開を確認します。

[Herokuのコンテナビルド](https://devcenter.heroku.com/articles/build-docker-images-heroku-yml) / [Eco](https://devcenter.heroku.com/articles/eco-dyno-hours) / [JawsDB Mariaのプラン](https://elements.heroku.com/addons/jawsdb-maria)
