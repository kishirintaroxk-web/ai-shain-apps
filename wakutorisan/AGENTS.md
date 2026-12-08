# AI Builders Camp 開発ガードレール

> **現在の開発フェーズ：フェーズ1（モック作成）。バックエンドは使わない。**

このファイルはAIエージェントへの指示が主体です。学生への説明ルールは末尾の「学生への説明のしかた」セクションにまとめています。

---

## AIエージェントへの最優先指示

作業開始前に必ず確認する。以下の制約はすべての状況で適用される。

1. **バックエンドには触れない**：`app/api/**/route.ts`・`lib/server/`・`migrations/` を変更・作成しない
2. **本番操作は実行しない**：`npm run deploy`・`npm run db:migrate:remote` は明示的な指示なしに実行しない
3. **`git push --force` は使わない**
4. **権限エラーは回避しない**：pushや操作が権限エラーで止まった場合は運営へ共有する
5. **変更前に対象ファイルを Read で確認する**
6. **確認していない画面を「成功した」と報告しない**
7. **不確かなことを「たぶん」で進めない**：確認が必要なら「要確認」として学生かメンターに確認する
8. **無関係なリファクタリングや依存パッケージの追加をしない**（デザイン・CSSフレームワークセクションで選定したパッケージの追加はこの制約の対象外）
9. **変更内容・実行したコマンド・未確認の点を日本語で短く報告する**
10. **外部サービスへの実際の送信は行わない**：外部API・メール・Slack・決済など外部サービスへの実際のリクエストは明示的な指示なしに実行しない。モックで代替する

---

## 技術スタック

- 画面とルーティング：Next.js 16 App Router
- Cloudflare Workersへの変換：OpenNext
- Worker入口：`.open-next/worker.js`（`worker/index.ts` は作らない）
- Node.js 22

`app/` と古いPages Routerを混在させない。

---

## 今回のワークショップのスコープ（モック作成）

**バックエンドは作らない。画面とダミーデータだけで完成形を作る。**

### OK（やってよいこと）

```tsx
// ダミーデータをコンポーネント内に直接書く
const items = [
  { id: 1, name: "サンプル" },
  { id: 2, name: "テスト" },
];

// useState でその場で追加・変更する（リロードで消えてよい）
const [items, setItems] = useState(dummyItems);
const handleAdd = (item) => setItems([...items, item]);

// 外部APIへのリクエストは、応答が返ってきたものとしてダミーデータで代替する
const weatherData = { temp: 24, description: "晴れ" }; // fetch の代わり

// 外部サービスへの送信（メール・通知など）もモックで代替する
const handleSend = () => {
  setSent(true); // 実際には送信せず、送信済み状態にするだけ
};
```

### NG（やってはいけないこと）

```tsx
// NG: fetch や axios で自作APIや外部APIを呼ぶ
const res = await fetch('/api/items');
const res = await fetch('https://api.example.com/data');

// NG: 外部サービスへ実際にリクエストを送る
await sendEmail({ to: '...', body: '...' });
await fetch('https://hooks.slack.com/...');

// NG: app/api/ 配下に新しい route.ts を作る
// NG: lib/server/ や migrations/ を変更・作成する
// NG: D1、KVなどのバックエンドストレージを使う
```

デザイン（配色・フォント・レイアウト）は自由。守るのはApp Routerのフォルダ構成だけ。

---

## デザイン・CSSフレームワーク

テンプレートのデザイン（配色・フォント・レイアウト）は無視してよい。守るのはApp Routerのフォルダ構成だけ。

デザインフレームワークは**構築するシステムに最もUI/UXが一致するもの**を選定すること。

### フレームワーク候補

| フレームワーク | 向いているケース |
|---|---|
| Tailwind CSS | 完全にオリジナルの世界観・Apple風の洗練・独自グラデーション |
| DaisyUI | 「Cyberpunk」「Retro」「Aqua」「Synthwave」など明確なテーマ世界観で高速開発 |
| shadcn/ui | 高品質なコンポーネントをベースにしたビジネス向けUI |
| Aceternity UI | リッチなアニメーション・光るエフェクト・近未来的なパーツ（shadcn/uiと組み合わせて使う） |
| Magic UI | アニメーション豊富なReact UIコンポーネント集 |
| NES.css / 98.css | ゲーム風・レトロPC風の尖ったコンセプトがアイデアに合致する場合 |
| UnoCSS | Tailwind互換の高速なユーティリティCSS |
| Master CSS | セマンティックなクラス名で書けるCSSフレームワーク |
| Park UI | shadcn/uiベースの高品質コンポーネント集 |

フレームワークのインストールは最優先指示 #8（無関係な依存追加の禁止）の対象外とする。

Bootstrap風・テンプレートそのままの見た目は禁止。ファーストビューでプロダクトの個性を表現する。

---

## App Routerの規約

### フォルダ構成

```text
app/
  layout.tsx                    すべてのページの共通レイアウト
  page.tsx                      `/`の画面
  globals.css                   全体のCSS
  loading.tsx                   必要な場合だけ
  error.tsx                     必要な場合だけ
  not-found.tsx                 必要な場合だけ
  events/[eventId]/page.tsx     動的な画面
  api/
    health/route.ts             Workerの動作確認API（既存・変更不要）
public/                         静的ファイル
```

今回は `api/health` 以外の `api/`・`lib/server/`・`migrations/` は使わない。

### 実装規約

- `page.tsx`・`layout.tsx` はServer Componentを基本にする
- `"use client"` の判断：
  - **付ける** → `useState` / `useEffect` / `onClick` / `onChange` などReactフックやイベントハンドラを使う
  - **付けない** → データを表示するだけ・非同期データ取得だけ
  - 迷ったら付けない。エラーになってから付ける
- Server Component → Client Component へ渡す値は、文字列・数値・真偽値・配列・単純なオブジェクトに限る。関数・Date・Map・Set・クラスのインスタンスはそのまま渡さない
- `params`・`searchParams`・`cookies()`・`headers()` は非同期として扱う。動的ルートの `params` は `Promise` として型付けし `await` する
- 画面内のデータ取得はServer Componentから直接行う。ブラウザからも呼ぶ公開APIだけをRoute Handlerにする
- 内部の更新処理はServer Actionも候補にする。外部クライアントから呼ぶ処理・Webhook・公開APIは `app/api/**/route.ts` に置く
- 同じURLのフォルダに `page.tsx` と `route.ts` を置かない
- 画像は原則 `next/image` を使う

---

## 変更後の必須チェック

変更のたびに以下を順番に実行する。どれかが失敗したら push しない。

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run cf:dry-run
```

`cf:dry-run` はCloudflareで動く形にビルドできるかの確認のみ。公開はしない。

結果は項目ごとに分けて報告する。

### ローカル環境でビルドが通らない場合（Windows等）

`npm run build` または `npm run cf:dry-run` がローカルで失敗する場合は、以下の3つだけをローカルで実行する：

```bash
npm run lint
npm run typecheck
npm test
```

ビルドの確認はPRのGitHub Actions（ubuntu-latest）に委ねる。GitHub Actionsが成功すれば開発は継続できる。

---

## ローカル開発の手順

```bash
npm ci
cp .dev.vars.example .dev.vars
npm run dev
```

`npm run dev` はAIがバックグラウンドで起動する。出力に "Ready" が現れたら **http://localhost:3000** をユーザーに伝える。作業中ずっと起動したままにする。ファイルを保存したら毎回ブラウザで確認する。今回はD1を使わないため `npm run db:migrate:local` は実行しない。

ローカルURL：**http://localhost:3000**

最初に触るファイルは次の3つ：

- `app/page.tsx`：トップ画面
- `app/globals.css`：全体の見た目
- `app/layout.tsx`：全ページ共通のHTML・タイトル・ヘッダー

---

## 開発フロー

`main` は公開中の安定版。`main` を直接変更せず、ブランチを作ってPRを出す。1回の変更は1つに絞る。

### 1. 作業ブランチを作る

```bash
git switch main
git pull --ff-only origin main
git switch -c <ブランチ名>
```

ブランチ名のルール：
- 英数字とハイフンのみ（日本語・スペース不可）、20文字以内
- `feature/<名前>`（新機能）・`fix/<名前>`（修正）・`docs/<名前>`（文書）
- 例：`feature/top-page`・`fix/header-link`・`docs/readme-update`

### 2. 変更してローカルで確認する

変更したらブラウザで動きを確認し、「変更後の必須チェック」をすべて実行する。

### 3. コミットしてpushし、PRを作る

**AIがこのステップをすべて実行する。**

```bash
git status
git add <変更したファイル>
git commit -m "変更内容を短く書く"
git push origin <ブランチ名>
gh pr create --fill
```

実行順序：
1. `git status` で予定外のファイルが含まれていないことを確認する。`git add .` や `git add -A` は使わない
2. `git add`・`git commit`・`git push` を順番に実行する
3. pushが完了したら**続けて** `gh pr create --fill` でPRを作る（pushとPR作成は必ずセットで行う）

PRの説明：何を変えたか・なぜ変えたか・実行した確認を短く書く。

**Git操作の前後は「学生への説明のしかた」セクションに従って説明する。**

### 5. CIを確認する

PRを出すと `verify` と `Cloudflare preview build` の2つが自動で走る。

1. 両方のチェックが成功（緑）になるまで待つ
2. 失敗した場合は原因を直し、同じブランチへ追加でpushする（自動的に同じPRへ反映される）
3. 両方成功すると GitHub Actions（auto-merge）が自動的に main へマージする

手動マージは不要。CIが通れば自動でマージされる。

### 6. デプロイを確認してproduction URLを報告する

マージ後の確認順序（この順番で行う）：

1. GitHubでマージされたことを確認する
2. 以下のコマンドでプロダクションURLを取得してユーザーに伝える：
   ```bash
   gh variable get PRODUCTION_URL
   ```
3. Cloudflareのデプロイ履歴でそのcommitが `Success` になったことを確認する
4. 取得したプロダクションURLを開いて画面が表示されることを確認する
5. プロダクションURLとデプロイ状態を報告する

**GitHubのCI成功とCloudflareのデプロイ成功は別の確認。** デプロイには数分かかることがある。

---

## Cloudflare / wrangler.jsonc

`wrangler.jsonc` の確認事項：

- `main`：`.open-next/worker.js`
- `compatibility_flags`：`nodejs_compat`
- `assets`：`.open-next/assets` を `ASSETS` として公開
- `observability`：Workersの観測設定

### `name` を変更するときの注意

`wrangler.jsonc` の `name` はCloudflareの実際のWorkerプロジェクトと結びつく識別子。CloudflareのGit連携（`main`マージ時の自動デプロイ）を設定した後にこの `name` だけをリポジトリ側で変更すると、Cloudflare側のWorkerはリネームされない。Git連携は変更前の名前のWorkerへデプロイし続けるため、公開URLとリポジトリの記述がズレる。この状態で `npm run deploy` をローカルから実行すると、変更後の名前で別の新しいWorkerが作られ本番URLが2つに分裂する。

- `name` の実際の値はCloudflareダッシュボードで確認する。推測で書かない
- Git連携後に `name` を変える必要が生じた場合は、Cloudflareダッシュボード側も同時にリネームするか、運営に相談してから進める

---

## セキュリティ

- APIキー・パスワード・Cloudflareトークンをファイル・ログ・README・Issueに書かない
- 実在する学生の名前・メールアドレス・学校名をテストや画面に入れない
- `NEXT_PUBLIC_` を付けた環境変数はブラウザへ公開される。秘密情報には使わない
- Cookie・認証・個人情報を扱う場合は保存目的・削除方法・閲覧権限を事前に運営へ確認する

---

## 困ったとき

| 症状 | 確認箇所 |
|---|---|
| 画面が開かない | ターミナルの最初のエラー |
| APIが失敗する | `/api/health` を開く・開発サーバーが起動しているか |
| Cloudflareのビルドが失敗する | `npm run cf:dry-run` のエラー全文 |
| 直せない | 変更したファイル・実行したコマンド・エラー全文を運営へ共有 |

---

## 学生への説明のしかた

**このセクションはGit/GitHub操作（ブランチ作成・PR作成・マージ）の前後のみ適用する。コードの変更・ファイルの読み書き・コマンドの実行には適用しない。**

参加者の多くはプログラミングやGit/GitHubにこの日初めて触れる。Git操作の前後では以下のルールで説明する。

- 専門用語（ブランチ・コミット・プッシュ・PR・レビュー・マージ・CI・デプロイなど）を使うときは、その場で一言かみくだいた説明を添える
  - 例：「PR（Pull Request）を出します。これは『このブランチの変更をmainに取り込んでください』とメンターにお願いする仕組みです」
  - 例：「いきなりmainを書き換えず、まずブランチという自分専用の作業スペースを作ります。これにより、確認が終わるまでmainの公開中の画面はそのまま安全に残ります」
- 操作を実行する前に、次に何が起きるかを短く伝えてから進める。実行したら結果（成功か失敗か）と次にすべきことを伝える
- エラーが起きたときは、「何が原因で」「次に何をすればよいか」を日本語でやさしく言い換えて伝える
- 一度に説明しすぎない。今のステップに必要な範囲にとどめる

---

## チーム展開時のセットアップ（運営向け）

このセクションは学生向けではない。テンプレートを各チームへ配布する前に運営・メンターが1チームにつき1回行う手順。各チームのWorkerプロジェクトは運営が持つ1つのCloudflareアカウントの中にチームの数だけ作成する。

1. GitHubで、このテンプレートからチーム用の新しいリポジトリを作る（「Use this template」機能）
2. チーム用リポジトリの `wrangler.jsonc` の `name`（`ai-builders-camp-template` の部分）を、チームごとに重複しない値に変更する（例：`ai-builders-camp-team-01`）。`d1_databases` など他のフィールドはこの時点では変更しない
3. Cloudflareダッシュボードで、手順2の `name` と同じ名前の新しいWorkerプロジェクトを作り、そのチームのGitHubリポジトリとGit連携を設定する
4. チーム用リポジトリでcommit & pushし、CloudflareのGit連携が自動でビルド・デプロイすることを確認する。デプロイ履歴が `Success` になり、表示された公開URLを開いて画面が表示されることを確認する

---

## バックエンド構成（今回の開発フェーズ1では利用しない）

<details>
<summary>バックエンドを追加する場合の構成（クリックで展開）</summary>

### フォルダ構成

```text
app/api/**/route.ts       HTTP入力、認証、ステータスコード、JSONレスポンス
lib/server/               業務処理、入力検証、D1への読み書き
migrations/               D1の表・列・インデックスを変更するSQL
```

`app/api` を薄く保ち、業務ルールやSQLを `lib/server/` へ分ける。

### 実装上の注意

- 入力値はAPIの境界で検証する。必須項目・IDの形式・文字数・メールアドレスを確認する
- SQLへ値を文字列連結しない。必ずD1の `prepare()` と `bind()` を使う
- エラーは利用者向けの安全なメッセージにし、秘密情報やSQLを返さない
- D1へアクセスするときは `getCloudflareContext({ async: true })` から `env.DB` を取得する
- D1の本番データをローカルへコピーしない
- 認証・決済・個人情報・外部サービスを追加する前に運営者へ確認する

### 組み込みAPI

| 方法 | URL | 内容 |
|---|---|---|
| `GET` | `/api/health` | Workersの動作確認 |

### D1スキーマ変更の手順

1. `migrations/` の既存番号を確認し、次の番号で新しいSQLを追加する（例：`0001_create_todos.sql`）
2. 適用済みのMigrationを書き換えない。新しい列を追加する場合も新しい番号のファイルに書く
3. `npm run db:migrate:local` でローカルD1へ適用し、`npx wrangler d1 migrations list ai-builders-camp-template --local` で履歴を確認する
4. `lib/server/` またはRoute HandlerのSQL・入力検証・画面・テスト（成功・失敗）を同じ変更に含める
5. SQLの値は文字列連結せず `bind()` を使う
6. 「変更後の必須チェック」の5コマンドを実行する（この時点では本番D1を変更しない）
7. 本番適用が明示的に許可された場合だけ `npm run db:migrate:remote` を実行する
8. ブランチをpushしてPRを作り、CIが成功してマージされたら、CloudflareのGit連携によるデプロイを待つ

適用済みMigrationの編集・Migrationなしのスキーマ変更・本番D1への直接SQL実行はしない。`main` へのpushやCloudflareのコードデプロイはD1 Migrationを自動適用しないため、コードの変更とDB変更を同一視しない。

</details>
