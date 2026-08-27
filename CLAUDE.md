# CLAUDE.md

## プロジェクト概要

`task-manager`（inherited-todo）: Node.js + Express + PostgreSQL で構築されたシンプルなTODO管理アプリ。
ブラウザから TODO の追加・一覧表示・完了切り替え・削除ができる。バックエンドAPIとフロントエンド（静的HTML/JS）を同一のExpressサーバーが配信する。

詳細な構成・API・DBスキーマは `docs/architecture.md` を参照。

## ファイル構成

```
inherited-todo/
├── src/
│   ├── index.js                  # Expressサーバーのエントリポイント
│   ├── api/
│   │   └── todo-handler.js       # /todos の CRUD エンドポイント（ルーター）
│   └── database/
│       └── connection.js         # PostgreSQL接続プール
├── public/
│   └── index.html                # フロントエンド一式（HTML/CSS/JS）
├── db/
│   └── migrations/
│       └── 001_create_todos.sql  # todosテーブルのマイグレーション
└── docs/
    └── architecture.md           # アーキテクチャドキュメント
```

`index.js` は `api/todo-handler.js` のみを直接読み込み、`todo-handler.js` が `database/connection.js` 経由でDBにアクセスする（`index.js`はDB接続の詳細を持たない）。

## コーディング規約（既存コードの実際のスタイルに準拠）

- **コメントは英語・簡潔な1行**: `// List all todos` のように、各ルートハンドラの直前に処理内容を1行で書くスタイル。日本語コメントは使われていない。
- **エラーメッセージも英語**: `{ error: 'Not found' }` `{ error: 'Internal server error' }` のように、レスポンスのエラー文言は英語の短い定型文。日本語化はされていない。
- **ルーターの構造**: `express.Router()` を使い、`src/api/` 配下にリソースごとのハンドラファイルを置く（例: `todo-handler.js`）。`index.js` 側で `app.use('/リソース名', ハンドラ)` としてマウントする。
- **DBアクセス**: 生SQL + パラメータ化クエリ（`$1, $2...`）を使う。ORMは使用しない。`INSERT`/`UPDATE`は`RETURNING *`で更新後の行を取得し、そのままレスポンスに使う。
- **エラーハンドリング**: 各ルートハンドラは `try/catch` で囲み、失敗時は `catch` 内で `500` を返す。存在チェックが必要な操作（`GET/:id`, `PATCH/:id`, `DELETE/:id`）は事前に行を検索するか `rowCount` を確認し、無ければ `404` を返す。
- **未使用コードが残っている場合がある**: `src/database/connection.js` の `formatTimestamp` のように、開発初期の残骸と思われる未使用関数が存在することがある。新規実装時に紛らわしい場合は、削除するか用途を明確にすること。
