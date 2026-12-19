# log-app

日記、習慣トラッカー、ToDo をまとめて管理する PC 向けデスクトップアプリです。

Electron + React + TypeScript + Vite + SQLite で開発しています。Windows 用インストーラーとポータブル版をビルドできます。

## 開発環境

- Node.js
- npm
- Electron
- React
- TypeScript
- Vite
- SQLite
- Electron内蔵SQLite (`node:sqlite`)

## 初回セットアップ

```bash
cd log-app
npm install
cp .env.example .env
```

`.env` には必要に応じて SQLite の保存先を書きます。未指定の場合は Electron の `userData` フォルダに保存されます。

```env
# Optional. If omitted, the app stores data in Electron's userData folder.
# SQLITE_DB_PATH=C:\Users\your_name\AppData\Roaming\log-app\log-app.db
```

## 開発用に起動

```bash
npm run dev
```

## 動作確認

```bash
npx tsc --noEmit
npm run lint
npx vite build
node --experimental-strip-types --test tests/foodFrequency.test.mjs
```

Windows 用インストーラーまで作る場合:

```bash
npm run build
```

生成物は `log-app/release/` 配下に出力されます。

## 主な機能

- 日記の作成、編集、削除
- 日付ごとの下書きの自動保存と再起動時の復元
- 日記ごとの気分・体調の5段階記録
- 朝食・昼食・夕食ごとの食事内容と写真の記録
- 固定タグと自由入力タグによる分類
- 履歴の一覧・カレンダー表示、キーワード・日付範囲検索、タグ絞り込み
- カレンダーで選択した日付からの日記作成
- [出来事メモ（5W1H）の入力・本文への追記](docs/event-notes.png)
- 箇条書きメモの入力補助
- OpenAI APIによる日記本文の生成・文章修正
- 習慣項目の曜日設定、日記画面でのチェック記録
- レポート画面での習慣達成率表示
- よく食べるもののランキング、日記と履歴編集での料理名の入力補助
- ToDo の追加、完了切り替え、絞り込み、削除

## 書きかけの日記を再開する

「日記」で入力を止めると約0.6秒後に、この端末の SQLite に下書きが保存されます。続けて入力している間も約5秒ごとに保存し、画面上部に保存状況を表示します。タイトル・本文、出来事メモ、箇条書きメモ、食事と写真、気分・体調、タグ、習慣チェックが対象です。

- 下書きは日付ごとに1件です。アプリを起動し直して「日記」を開くと、最後に更新した下書きを復元します。
- 日付を切り替えると、移動先の下書きが開きます。「ほかの下書き」や履歴のカレンダーからも選べます。別の日の内容は元の日付に残ります。
- 「保存する」で日記を履歴に登録し、その日の下書きを削除します。下書きは履歴やレポートに含まれません。
- 「クリア」から「下書きを破棄」を選ぶと、その日の入力内容と下書きの写真を削除します。全項目を手動で空にした場合も下書きは消えます。
- 履歴での編集は自動保存の対象外です。「更新する」で確定してください。

## よく食べるものを確認する

「レポート」→「よく食べるもの」に、料理ごとの記録回数と最後に食べた日を表示します。朝食・昼食・夕食で絞り込み、全期間または今日を含む直近7日・30日・90日を選べます。最初の10品に続く料理は「さらに表示」で確認できます。

- 食事欄で「トースト、ヨーグルト」のように読点・カンマ・改行などで区切ると、料理ごとに集計されます。
- 同じ日の同じ食事に重複した料理は、複数の日記に書いても1回です。朝食と夕食の両方に書くと2回です。
- 写真だけの記録、空欄、「なし」や「朝食抜き」などの欠食を表す入力、未来の日付は対象外です。全角・半角や英字の大小をまとめますが、「味噌汁」と「みそ汁」は別の料理として数えます。
- 日記の作成・編集時は各食事欄の「よく食べるもの」から、全期間でその食事の上位5品を選んで追記できます。

## 食事の写真を残す

「日記」→「今日の食事」の「写真を追加」から、朝食・昼食・夕食に各1枚まで選べます。食事欄へのドラッグ＆ドロップや、入力欄での画像の貼り付けにも対応します。食事名や本文が空でも「保存する」で写真を残せます。

- JPEG・PNG・WebP（1枚20MB以下）を取り込み、長辺が1,920pxを超える場合は縮小して、端末内の SQLite に JPEG で保存します。元ファイルは変更しません。
- 「履歴」→「詳細」で写真をクリックすると拡大できます。「編集」で「写真を変更」または「外す」を選び、「更新する」で確定します。日記を削除すると、その日記の写真も削除されます。
- 写真は AI アシストの送信対象に含まれません。

## 出来事メモの使い方

日記のタイトルの下にある「何があった？」に、ひとこと書くだけで始められます。「詳しく書く」を開くと、いつ・どこで・誰と・なぜ・どんなふうに、を好きな項目だけ補えます。別の出来事は「＋ 出来事を追加」で記録できます。

「本文に追記」を押すと、表示中の書き出しが本文の末尾に入り、そのまま続きを書けます。書き出しは端末内で作ります。本文への追記をせずに「保存する」を押しても、メモは箇条書きと別に保存され、履歴から検索・編集できます。

## ファイル構成

```text
log-app/
├── README.md
└── log-app/
    ├── electron/
    │   ├── ai/
    │   │   ├── aiSettings.ts
    │   │   └── openAiDiary.ts
    │   ├── main.ts
    │   ├── preload.ts
    │   └── electron-env.d.ts
    ├── src/
    │   ├── App.tsx
    │   ├── main.tsx
    │   ├── index.css
    │   ├── features/
    │   │   ├── ai/
    │   │   │   └── AiSettingsPage.tsx
    │   │   ├── diary/
    │   │   │   ├── AiDraftPreviewModal.tsx
    │   │   │   ├── EventNotesEditor.tsx
    │   │   │   ├── eventNotes.css
    │   │   │   ├── DiaryPage.tsx
    │   │   │   ├── Meals.tsx
    │   │   │   ├── mealPhoto.ts
    │   │   │   └── meals.css
    │   │   ├── history/HistoryPage.tsx
    │   │   ├── reports/ReportsPage.tsx
    │   │   ├── tags/TagsPage.tsx
    │   │   └── todos/TodoPage.tsx
    │   └── shared/
    │       ├── bulletPoints.ts
    │       ├── date.ts
    │       ├── DeleteConfirmationModal.tsx
    │       ├── eventNotes.ts
    │       ├── habits.ts
    │       ├── meals.ts
    │       └── types.ts
    ├── package.json
    ├── tsconfig.json
    └── vite.config.ts
```

## 主なファイル

- `log-app/src/features/diary/DiaryPage.tsx`: 日記の入力、タグ、箇条書きメモ、習慣チェックを担当します。
- `log-app/src/features/ai/AiSettingsPage.tsx`: OpenAI APIキーと使用モデルの設定を担当します。
- `log-app/src/features/history/HistoryPage.tsx`: 日記の検索、編集、削除を担当します。
- `log-app/src/features/reports/ReportsPage.tsx`: 料理の記録回数と習慣達成率のレポートを担当します。
- `log-app/src/features/tags/TagsPage.tsx`: 固定タグと習慣項目の管理を担当します。
- `log-app/src/features/todos/TodoPage.tsx`: ToDo の追加、更新、削除を担当します。
- `log-app/electron/main.ts`: SQLite 初期化と Electron IPC を担当します。
- `log-app/electron/preload.ts`: `window.logApp` API を React 側に公開します。

## AIアシストの設定

AIアシストを利用するには、OpenAI API Platformで発行したAPIキーが必要です。上部メニューの
「AI設定」ページからAPIキーと使用モデルを登録し、「接続テスト」で利用可否を確認してください。

- APIキーはソースコードや `.env` には保存しません。
- 登録したAPIキーはElectronの安全な保存機能で暗号化し、`userData` フォルダーに保存します。
- 「AIで本文を作る」は、出来事メモ、箇条書きメモ、食事、タグなどをもとにタイトルと本文を提案します。
- 「AIで文章を整える」は、入力済み本文の事実と意味を保ちながら文章を修正します。
- AIの提案はプレビューで確認し、「本文に反映」を選ぶまで入力中の日記を変更しません。
- 反映したタイトルと本文は下書きに自動保存され、「保存する」を押すと履歴に登録されます。

## SQLite

主なテーブル:

- `entries`: 日記の本体
- `diary_drafts` に日付ごとの下書きと最終更新日時を保存
- `diary_draft_photos` に下書きの食事写真（JPEG）を保存
- `entry_event_notes`: 日記ごとの出来事メモ（入力順の配列）
- `entry_meal_photos`: 日記と食事区分ごとの写真（JPEG）
- `tags`: タグのマスターデータ
- `entry_tags`: 日記とタグの紐付け
- `habits`: 習慣項目のマスターデータ
- `habit_schedules`: 習慣項目と実行曜日の紐付け
- `habit_logs`: 習慣の実行記録
- `todos`: ToDo タスク

**旧版での起動に注意してください。** 旧版は起動時に未対応のテーブルを削除します。下書き機能の追加前の版では下書きとその写真が削除されます。食事写真の追加前の版で開くと `entry_meal_photos` が、出来事メモの追加前の版で開くと `entry_event_notes` も削除されます。旧版を試す際は `SQLITE_DB_PATH` で別のデータベースを指定してください。

記録機能を含む旧バージョンのデータベースは、更新後の初回起動時に同じフォルダーへ
`log-app.before-record-removal-<日時>.db` の形式でバックアップされます。バックアップ作成後、
旧「記録」データと記録専用タグを削除し、日記専用の構造へ自動移行します。習慣の実行記録は保持されます。

## データとプライバシー

- 日記、習慣、ToDo は通常、外部サーバーへ送信せず、端末内の SQLite に保存します。
- AIアシストを実行した場合に限り、食事の写真を除く日記素材をOpenAI APIへ送信します。
- OpenAI APIキーそのものはReact画面へ読み戻さず、設定済みかどうかだけを表示します。
- データベースは暗号化されません。端末を共有する場合は OS のアカウントとディスク暗号化を利用してください。
- 通常の保存先は Electron の `userData` フォルダーです。アンインストールしてもデータは自動削除されません。
- インストーラー版は、更新確認のため GitHub Releases に接続します。

## セキュリティ

脆弱性と思われる問題を見つけた場合は、公開 Issue に認証情報や個人情報を記載しないでください。報告方法は `SECURITY.md` を参照してください。
