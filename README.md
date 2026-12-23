# Better Garoon Schedule

サイボウズ株式会社のグループウェア Garoon を使いやすくするための Chrome 拡張機能（Manifest V3）です。予定の簡易登録ダイアログに ToDo を追加するタブを差し込みます。

## このプロジェクトについて

これは作者個人のサイドプロジェクトです。サイボウズの**公式製品ではありません**。本リポジトリの内容はすべて作者個人の成果物および見解であり、サイボウズの見解を示すものではありません。

「Garoon」はサイボウズ株式会社の登録商標です。本拡張機能が連携する対象を説明するためにのみ名称を使用しています。

## 機能

- **予定の簡易登録ダイアログに ToDo タブを追加**: 予定の簡易登録ダイアログ上部にタブバーを差し込み、「予定」と「ToDo」を切り替えられるようにします。「ToDo」タブから ToDo 名・締切日・メモを入力して、その場で Garoon に ToDo を登録できます。オプションページから ON/OFF を切り替え可能です。

※ この機能は Garoon の公開 API ではなく画面の DOM 構造や内部エンドポイントに依存して実装されているため、Garoon 側のアップデートにより動作しなくなる可能性があります。

## 開発

本プロジェクトは [pnpm](https://pnpm.io/)（`pnpm@10.33.0`）と webpack（`ts-loader`）を使用しています。

```sh
pnpm install
pnpm build:dev   # 開発ビルド（dist/ に出力）
pnpm build       # 本番ビルド（NODE_ENV=production）+ scripts/zip.sh で archive.zip を生成
pnpm start       # webpack --watch（ファイル変更を監視）
pnpm icons       # src/icon/calendar.svg から sharp で PNG アイコンを再生成
pnpm typecheck   # tsc --noEmit -p tsconfig.test.json
pnpm lint        # eslint src
pnpm test        # vitest run
```

`pnpm build:dev` 後に `chrome://extensions`（デベロッパーモード）から `dist/` をパッケージ化されていない拡張機能として読み込みます。

## リリース

Chrome Web Store への提出は GitHub Actions（`.github/workflows/release.yml`）で自動化しています。

1. `pnpm bump <major|minor|patch>` で `package.json` と `manifest.json` の version を上げ、PR を作る（Claude Code では「リリースしたい」と頼むか `/bump-version` を実行すると、前回のリリースからの変更を見て上げる桁を提案し、PR の作成まで行います）
2. PR を main にマージすると、その version のタグがまだ無ければ、ビルド → Chrome Web Store へのアップロードと審査への提出 → タグと GitHub Release の作成までが自動で行われる
3. 審査を通過すると自動で公開される

タグと GitHub Release は手で作りません。これらは「その version を提出した」記録で、Release ワークフローだけが作ります。Release には提出した `archive.zip` が添付されます。

途中で失敗したときは、Actions で失敗したジョブを再実行するか、Release ワークフローを main で手動実行してください。タグが既にある version は提出しないので、何度実行しても二重には提出されません。

## アイコン

[Lucide](https://lucide.dev/) を [ISC License](https://lucide.dev/license) のもとで利用しています。

## ライセンス

MIT License のもとで公開しています。詳細は [LICENSE](./LICENSE) を参照してください。
