# SNS運用アシスタント

SNS運用チームの6つの役割（戦略責任者・リサーチ担当・企画担当・編集担当・マーケティング担当・秘書担当）ごとに、視点の異なるAIアシスタントと相談できるチャットアプリです。

## 役割一覧

| 役割 | 担当領域 |
| --- | --- |
| 戦略責任者 | 発信方針・方向性の設計 |
| リサーチ担当 | 競合分析・市場調査 |
| 企画担当 | 投稿企画・ネタ出し |
| 編集担当 | 投稿作成・改善提案 |
| マーケティング担当 | note導線・販売設計 |
| 秘書担当 | タスク管理・進行管理 |

役割ごとのシステムプロンプトは `src/lib/roles.ts` で定義しています。

## セットアップ

```bash
npm install
cp .env.example .env.local
# .env.local に ANTHROPIC_API_KEY を設定
npm run dev
```

[http://localhost:3000](http://localhost:3000) を開き、左側のサイドバーから役割を選んでチャットしてください。

上部ナビゲーションの「動画スタジオ」（[http://localhost:3000/studio](http://localhost:3000/studio)）では、テーマ・想定視聴者・尺を入力するとショート動画（TikTok/Reels/Shorts）のフック・構成案・テロップ台本をAIが生成します。まずは企画フェーズのみの実装で、動画そのものの編集・書き出し機能は今後追加予定です。

## 構成

- Next.js (App Router) + TypeScript + Tailwind CSS
- `src/app/api/chat/route.ts`: Anthropic API (`@anthropic-ai/sdk`) を呼び出すサーバーサイドAPIルート。`ANTHROPIC_API_KEY` はサーバー側のみで使用し、クライアントには露出しません。
- `src/app/ChatApp.tsx`: 役割選択と会話履歴を管理するクライアントコンポーネント。役割ごとに会話履歴を分けて保持します。
- `src/app/NavBar.tsx`: 「SNS運用アシスタント」「動画スタジオ」間の画面遷移用ナビゲーション。
- `src/app/studio/`: 動画スタジオ（企画フェーズ）のページとクライアントコンポーネント。
- `src/app/api/studio/plan/route.ts`: テーマ等を受け取り、Anthropic APIでショート動画の企画案（JSON）を生成するAPIルート。

## 環境変数

| 変数名 | 説明 |
| --- | --- |
| `ANTHROPIC_API_KEY` | Anthropic APIキー。未設定の場合、チャットAPIは500エラーを返します。 |
