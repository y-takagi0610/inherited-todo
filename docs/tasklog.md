# タスクログ

## PHASE1: コードを読む

### 自分のメモ（STEP1-1）
- エントリポイント：src/index.js
- ルート定義ファイル：src/api/todo-handler.js
- DB接続ファイル：src/database/connection.js
- フロントエンドファイル：public/index.html
- 気になった箇所：index.jsはtodo-handler.jsしか直接requireしていない。DB接続(connection.js)はtodo-handler.js経由。connection.js内のformatTimestamp関数はコメントで「Unused helper function left from early development」とあり、実際どこからも呼ばれていない未使用コード。

### API一覧（自分で読んで書く、STEP1-2）
- GET    /todos      : 全TODO一覧取得。completedクエリパラメータで絞り込み可能
- POST   /todos      : 新規TODO作成。titleが空なら400
- PATCH  /todos/:id  : title・completedを部分更新。存在しない場合404
- DELETE /todos/:id  : 削除。存在しない場合404、成功時204
- 上記以外：GET /todos/:id（単一TODO取得。存在しない場合404）

## PHASE3: 検索機能の追加

### 課題B-3：検索機能の追加
- ゴール：フロントエンドに追加した検索フォームから大文字小文字区別なくタイトルを検索（部分検索）して、正しい検索結果を画面に表示できること
- 要件：
  1. GET /todos?q=キーワード でタイトルの部分一致検索ができる
  2. 大文字・小文字を区別しない
  3. qパラメータがない場合は全件を返す（既存の動作を維持）
  4. フロントエンドに検索フォームを追加する
  5. テストを追加してカバレッジ70%以上を維持する
- 分解：
  - STEP1: バックエンド側の処理に対して、検索用クエリを用意する
  - STEP2: todo-handler.js側で検索機能を整える
  - STEP3: フロントエンド側に項目追加する
  - STEP4: フロントエンド側で入力したキーワードで検索できるロジックにつなげる
  - STEP5: テストを追加して、実際にカバレッジ等を計測する
- 検証：正常に検索できた場合、200 OK。異常時はサーバーエラー等を返却する
- 失敗予測：フロントエンドのフォームとバックエンド側で用意した処理の変数や処理のつなぎが噛み合わずにエラーとなる
- 実施結果：
  - curlで `GET /todos?q=milk` `GET /todos?q=MILK` の両方で"Buy Milk"のみ部分一致・大文字小文字区別なしでヒットすることを確認
  - `q`なし・空文字時は全件返却、`completed`と`q`の組み合わせ絞り込みも実装
  - `public/index.html`に検索フォーム（入力欄・検索ボタン・クリアボタン）を追加
  - `__tests__/routes/todos.test.js`を新規作成し21件のテストを追加（既存CRUD + 検索機能）。全件グリーン、カバレッジ100%（todo-handler.js、jest.config.jsの閾値lines70%/functions70%/branches60%を上回る）
