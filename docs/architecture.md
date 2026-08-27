# アーキテクチャドキュメント

## 1. システム概要

Node.js + Express + PostgreSQLで構築されたシンプルなTODO管理アプリ（`task-manager`）。
ブラウザから TODO の追加・一覧表示・完了切り替え・削除ができる。バックエンドAPIとフロントエンド（静的HTML/JS）を同一のExpressサーバーが配信する構成で、Month 1のTODOアプリと同系統だが、ファイル配置やモジュール名称が異なる（ドキュメント・コメントなしの状態で引き継いだプロジェクト）。

## 2. ディレクトリ構成と各ファイルの役割

```
inherited-todo/
├── src/
│   ├── index.js                  # Expressサーバーのエントリポイント。ミドルウェア登録、todo-handlerのマウント、起動
│   ├── api/
│   │   └── todo-handler.js       # /todos の CRUD エンドポイント実装（ルーター）
│   └── database/
│       └── connection.js         # PostgreSQL接続プール（pg.Pool）の生成・エクスポート
├── public/
│   └── index.html                # フロントエンド一式（HTML構造・CSS・JSを1ファイルに内包）
├── db/
│   └── migrations/
│       └── 001_create_todos.sql  # todos テーブルを作成するマイグレーションSQL
├── package.json                   # 依存パッケージ・npm scripts定義
└── jest.config.js                 # Jestの設定
```

**ファイル間の依存関係**: `index.js` は `api/todo-handler.js` のみを直接 `require` する。`todo-handler.js` が `database/connection.js` を `require` してDBアクセスを行う（`index.js` はDB接続の詳細を直接は知らない）。

## 3. APIエンドポイント一覧

| メソッド | パス | リクエスト | レスポンス |
|---|---|---|---|
| `GET` | `/todos` | クエリ: `completed`（`true`/`false`、任意）, `q`（タイトル部分一致検索、大文字小文字区別なし、任意、組み合わせ可） | `200` TODO配列 |
| `GET` | `/todos/:id` | - | `200` TODO単体 / `404` 存在しない場合 |
| `POST` | `/todos` | body: `{ title }` | `201` 作成されたTODO / `400` titleが空の場合 |
| `PATCH` | `/todos/:id` | body: `{ title?, completed? }`（指定したフィールドのみ更新） | `200` 更新後のTODO / `400` 更新項目なし / `404` |
| `DELETE` | `/todos/:id` | - | `204` No Content / `404` |

エラー時は `{ error: "メッセージ" }` 形式で 400/404/500 を返す。

## 4. DBスキーマ

`todos` テーブル（`db/migrations/001_create_todos.sql`）:

| カラム | 型 | 説明 |
|---|---|---|
| `id` | `BIGSERIAL PRIMARY KEY` | 主キー、自動採番 |
| `title` | `TEXT NOT NULL` | TODOのタイトル |
| `completed` | `BOOLEAN NOT NULL DEFAULT false` | 完了状態 |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | 作成日時 |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | 更新日時（トリガーで自動更新） |

`todos_updated_at` トリガーが `UPDATE` の度に `updated_at` を自動的に現在時刻へ更新する。

## 5. 環境変数一覧

| 変数名 | 説明 | 例 |
|---|---|---|
| `DB_HOST` | PostgreSQLのホスト名 | `localhost` |
| `DB_PORT` | PostgreSQLのポート番号 | `5432` |
| `DB_NAME` | データベース名 | `todo_db` |
| `DB_USER` | DB接続ユーザー | `todo_user` |
| `DB_PASSWORD` | DB接続パスワード | （秘匿情報） |
| `PORT` | Expressサーバーの待受ポート | `3000` |
