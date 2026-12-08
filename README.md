# ai-shain-apps

AI社員（[ai-shain](https://github.com/kishirintaroxk-web/ai-shain)）が作ったアプリのうち、公開用のファイルだけを置くリポジトリです。

| フォルダ | アプリ | 元のフォルダ（ai-shain） |
|---|---|---|
| `tutor-fee-note/` | 月謝・振替ノート（個人契約の家庭教師向け） | `projects/tutor-fee-note/` |
| `koma-note/` | コマ給ノート（塾講師バイト向け） | `projects/koma-note/` |
| `wakutorisan/` | わくとりさん（Next.js。AI Builders Camp のチーム開発） | 別リポジトリ `ai-builders-camp-2026/tokyo-team-z-app` の `feature/wakutorisan` ブランチ（2026-12-08 時点、コミット bc533e4） |

一番上の `index.html` は、月謝・振替ノートとコマ給ノートへのリンク集です。`wakutorisan/` は Next.js のソースコードなので、このままでは静的ページとして開けません（動かすには `npm ci` → `npm run dev`）。

## 更新のしかた
- アプリを直すのは ai-shain の `projects/<名前>/` のほうです。直したら、次の4つとアイコンをこちらの同じ名前のフォルダに上書きコピーしてください。
  - `index.html`、`logic.js`、`sw.js`、`manifest.webmanifest`、`icons/`
- `sw.js` の `VERSION` の番号を上げ忘れると、スマホに古い画面が残ることがあります。
- テスト（`logic.test.js`）や仕様書は ai-shain のほうにだけ置きます。
