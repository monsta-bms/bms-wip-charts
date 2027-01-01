# BMS WIP Charts 仕様書

## 2027-01-01　ダークモードの譜面詳細と完成版のDL

- 最近の投稿と個別ページでは、DL可能な完成版が2件以上なら「完成版を一括DL」を最も明るい緑で表示する。1件の「完成版をDL」は少し落ち着いた緑、各行の完成版DLは従来の深い緑とする。投稿一覧で各譜面を開いた場合も、完成版の単体DLは同じ配色とする。
- 完成版の塗りは、保存できる対象があるときだけ表示する。制作途中の「この譜面をDL」、DL不可、対象0件、取得中には使わない。件数と文言、チェックの条件、単体とZIPの切り替え、取得時の再確認は維持する。
- 選択中の版はツリーと狭い画面の選択欄で同じ深緑の背景とする。差分名は本文色、難易度とチェックは緑、原曲・リンクをコピー・お気に入り・コメントは控えめな色で区別する。デフォルトと白の配色は変更しない。

## 2027-01-01　画面間の表記、投稿時の案内と難易度表

- 初めて譜面を投稿する操作を「新規投稿」、その譜面を「初版」と呼ぶ。既存の版からの操作は「追記」、できた譜面は「更新版 1」「更新版 2-1」などとする。ホーム、個別ページ、投稿一覧、お気に入り、コメント、追記元、削除・取り下げと管理画面で共通の表示名を使う。番号は既存の分岐をたどり、表示順や日時で振り直さない。管理者の状態検索結果には既存の分岐パスも返す。保存済みの版名、ID、共有URL、登録用JSONの値は変更しない。
- 「完成版」は通常の完成版と没譜面の総称。区別する欄では「通常の完成版」「没譜面」を使う。ホームは曲ごと、投稿一覧は譜面ごとに数える。投稿一覧の「完成版なし」は従来どおり通常の完成版のない公開ツリーから制作途中の初版だけを返す。管理補正等で更新版に没譜面だけがある場合はホームの曲単位の絞り込みと結果が異なる。投稿一覧ではこの条件を選択時に補足する。
- 投稿一覧の新着順はその版の「投稿日」、更新順は「曲の更新日」を使う。日付欄、相対時間、読み上げ、期間の基準を対応させる。譜面を作った人は「差分作者」、譜面に添えた文は「投稿者コメント」、後から書き込む文は「コメント」とする。投稿管理の入口は「削除・取り下げ」。各操作の条件と効果は従来どおり。
- 閲覧用の「進捗グラフ」と投稿時の「進捗マップ」を区別する。新規投稿で「制作途中」のまま全区間を塗ると、エラー一覧から編集できる区間に移動できる。数値で指定する場合は数値欄に移る。修正時は該当するエラーを消す。「通常の完成版」は追記で選択でき、「没譜面」は新規投稿で進捗100%となる。
- RC★・RC★★では投稿者コメントの本文を対象譜面の直下に表示する。元の行は曲名、差分作者一覧、元難易度、コメント開閉、原曲、DLの位置を維持する。登録URL、対象譜面と順序は従来どおり。難易度表からサイトへ戻るリンクは配色を渡し、受け取ったページは許可した3色だけを適用・保存してから配色パラメーターだけを取り除く。
- MinIRのZIP確認画面では譜面を特定できればその版に戻れる。同一サイトの投稿一覧から開いた場合に限り、元の検索条件を指定の項目から復元する。参照元がない場合も投稿一覧と最近の投稿に戻れる。外部IRに検索条件を付けない。

- 文章編集ツールは JavaScript の編集対象を特定する前後の文字列を改行形式に依存せず照合する。編集位置は原文のまま保持し、文面そのものが変更されたときの不一致検出を維持する。

## 2027-01-01　ホーム・個別ページ・投稿一覧の譜面表示

- ホームと個別ページは曲ごと、投稿一覧は検索で見つかった版ごとに表示する。初回・追加はホーム30曲、投稿一覧は1ページ20版とし、従来の検索・並び順・期間・お気に入り条件を維持する。ホームの完成版の有無、フォームの難易度表、投稿一覧の状態・並び順・期間の選択に共通の選択色と下線を使う。
- 投稿一覧の各行はホームの並びに合わせて難易度、曲名と差分名、IR、差分作者、進捗、日付、操作を表示する。曲名でその版のノーツ・作成済み区間・投稿者コメント・最新コメント・操作を直下に開閉する。「…」は同じ版の最新のコメント件数とお気に入り状態を使う。進捗とIR二枠はホームの描画・設定を共用する。更新順では日付欄を更新日に切り替える。
- 「完成版あり」は曲内のいずれかに公開中の没譜面または進捗100%の版があることを示す。投稿一覧の「完成版」と緑のDLは行の版を対象とし、DL停止中は保存できない。詳細のDLもその版だけを再確認して単体保存する。
- 投稿一覧の「個別ページ」では指定された版を最初から開く。既存リンク、一覧に戻る条件、投稿後の選択、追記からの復帰を保つ。更新版があればホームと同じツリーと完成版のDLを置き、狭い幅では選択欄を使う。個別ページで選択した版はアドレスにも反映し、開き直しても維持する。ホームの「最近の投稿」は開き直すたび最新版を選ぶ。表示できない指定版の案内・取り下げ履歴は従来どおり扱う。
- 一覧取得の `GET /api/versions` とお気に入り検索の `POST /api/versions/query` は、URLに `preview=1` があるときだけMD5、ファイル名とSHA-256、ノーツ数、ミニビューの有無と取得先、進捗の小節と重ね順を返す。1ページの取得でまとめて返し、個々の譜面やミニビュー本体は取得しない。区間はノーツ数、開始・終了小節、開始・終了位置の順。進捗がない場合は割合で表示する。従来の応答を受けたときは従来の一覧で閲覧・操作できる。DBの構造と保存データは変更しない。

## 2027-01-01　最近の投稿の最新版表示と完成版の一括DL

- ホームの「最近の投稿」は初版を見出しに保つ。曲名と「更新版 ○件」のどちらを押してもその場で開閉し、開くたびに公開中の更新版のうち投稿日時が最も新しい版を表示する。同時刻なら版IDの降順で決める。「最新」は投稿順を示し、完成状態とは独立する。
- 表示できる更新版が1件以上なら、左のツリーで初版や更新版を選び、右に選んだ1版のノーツ数・コメント・操作を表示する。上下矢印・Home・Endキーでも切り替えられる。769px以下では選択欄に切り替え、画面幅が変わっても選択を保つ。作成済み区間は進捗グラフや「…」で確認する。
- 初版が非公開なら公開中の最新版を見出しにし、ツリーでは表示できる親子関係を保つ。個別ページで指定した版の表示と各行右側の個別DLは従来どおり。
- ホームの詳細内のDLボタンは左のツリーまたは譜面情報の下に置く。580～769pxでは選択欄または譜面情報の右、579px以下では詳細の末尾に揃える。
- 表示できる更新版がない曲では、ツリーの位置にノーツ数と作成済み区間を表示する。DL可能なら「完成版をDL」、制作途中は「この譜面をDL」で譜面を直接保存する。DL停止中は「DL不可」を無効表示する。
- 更新版がある曲は初版を含め、緑の個別DLと同じ条件（操作可能、没譜面または進捗表示100%、かつDL可能）の各版にチェックを付ける。未完成の通常DL、DL停止、非公開の版は対象外。「最新」のラベルや選択中の背景とは独立に、各行の右端に緑のチェック、狭い画面の選択欄では対象の先頭に「✓」を表示する。
- チェックが1件のときは「完成版をDL」で譜面単体、2件以上なら「完成版を一括DL」でZIPを保存する。説明文は「完成版（✓付き）を一括でダウンロードできます。」とする。対象0件はボタンを無効化する。
- ボタンを押した時だけ公開状態を再取得し、対象の版・ファイルとDL可否を再確認する。サイズとSHA-256を照合した後、ZIP投稿は既存の検査を通った譜面1件だけを取り出し、音源や同梱物は含めない。譜面本体のバイト列を保ち、複数の譜面をまとめる時だけ同名対策に連番を付ける。取得や検査が失敗した場合は保存しない。新しい保存先やAPIは設けない。

## 2026-12-31　ホームと各ページのデザイン統一

- ホーム、個別ページ、投稿一覧、使い方、更新履歴、他サイトはヘッダー、ロゴ、テーマ選択、右端の「差分を投稿」を共有する。1024px以下ではメニュー内に移動先とテーマをまとめ、投稿ボタンはメニューを開けなくても押せる。案内ページでは表示中のリンクに下線を付ける。
- 既定はホームと同じ薄いグレー、ホワイトは白、ダークは濃いグレー。テーマの保存方法と難易度表に渡す値は変更しない。管理画面とMinIRの中継ページも背景、見出し、文字を揃える。管理画面へのリンクは共通ナビに加えない。
- 投稿一覧では幅に応じて検索と絞り込みを配置し、譜面の各行を罫線で区切る。没譜面または進捗100%で操作可能な版のみ、使用可能なDLリンクを緑の塗りつぶしで表示する。「最近の投稿」は初版ごとに30件、投稿一覧は版ごとに20件のまま。既存の並び順、絞り込み、作者コメントと最新コメントの区別、取り下げ・DL停止時の操作制限は保つ。
- 使い方は960px以上で詳細項目の目次を左側に残す。更新履歴の日付と関連サイトの説明は狭い画面では縦に並べる。
- RC★とRC★★は単独で開けるHTMLのまま、ホームに合わせたヘッダー・テーマ・登録欄・DLを表示する。狭い画面では曲名、作者を難易度、アーティストとそれぞれ横に並べる。標準のポップオーバーに非対応の環境にはナビゲーションをそのまま表示する。外部スクリプトは読み込まず、登録URL、bmstable、header.json、data.json、コピー処理、コメントの開閉、公開判定を保つ。

## 2026-12-31　ホームの背景と「最近の投稿」の件数

- デフォルトのホームと個別ページは薄いグレーを基調にする。明るいテーマでは更新版の上の余白を展開部分と同色にし、背景の白い帯が出ないようにする。版の境目は太い罫線、見出しの背景、ツリーで示す。白背景のテーマとダークモードは引き続き選択できる。
- 「最近の投稿」は初回も「さらに30件読み込む」も1回30件を取得する。1件は初版とその更新版のまとまり。絞り込み時の追加取得の目安は1ページ分とし、従来の上限3ページを保つ。個別ページでは選択中の1件を除いて取得する。投稿一覧やコメントのページサイズは変更しない。

## 2026-12-31　個別ページと版の共有

- 個別リンクを開いたとき、初版の見出しから指定版の補足まで同時に見えるPC幅では、見出しから表示する。幅980px未満、または同時に収まらない場合は、指定された更新版の先頭に移動し、差分名に曲名を添える。リンク先の版が削除され、別の公開版に移った場合の案内は、移動した画面内に表示する。

- ホームの「最近の投稿」と、個別ページで選んだ投稿には共通の版ツリーを使う。難易度、IR、進捗、DL、追記、コメント、原曲、お気に入りの配置と対象をそろえる。投稿一覧と管理画面の構造は維持する。
- 各版の補足に「リンクをコピー」を置く。その版の `index.html?chartId=…&versionId=…#list` を絶対URLでコピーする。検索語、絞り込み、追記指定、別の版の選択状態は含めない。成功時に「コピーしました」と一時表示し、自動コピーできない場合は同じURLを選択済みで表示する。「…」内の「個別ページ」は別タブで開く。
- 個別ページは初版のツリーと指定版の補足を開き、指定版の見出しに「選択中」と左の縦線を付ける。指定版が孫以降でも祖先の補足をすべて開く必要はない。追記フォームを使用中はフォーカスを移動しない。追記を取り消したときは操作元に戻す。取り下げなどで対象の操作ができない場合は従来の状態説明と公開範囲を守る。
- 更新版の見出しは版番号を強調し、展開時はコメントと異なる背景にする。開いた補足から次の版に移る位置は余白と太めの罫線で区切り、親子の接続線は残す。ダークモードは共通の濃いグレーの背景と明度の異なる面を使い、操作は明るい緑、完成版のDLは緑地の白文字で区別する。進捗グラフの区間ごとの意味は変えない。

## 2026-12-30　ホームの「最近の投稿」とIRリンク

この節をホームの従来の表示仕様より優先する。投稿一覧（list.html）、難易度表、投稿形式、API、DBの仕様は維持する。

- ヘッダーの「差分を投稿」に加え、最近の投稿より上に「投稿フォーム」を置く。「譜面を選択」またはファイルのドロップで同じ入力欄に譜面を取り込んでフォームを開く。ファイル選択をキャンセルしたら一覧の位置を保つ。入力中に閉じた場合は「投稿を再開する」と入力内容の要約を表示する。
- 最近の投稿の右側に「すべての投稿を見る」とIRの選択欄を置く。初回30件、以後30件ずつ読み込む。件数は現在表示中の投稿グループ数。曲名が同じ別投稿を統合しない。
- 見出しには初版を使い、難易度、差分名、IR、差分作者、進捗、投稿日と操作の対象を同じ版にそろえる。曲名・アーティストは登録曲の情報を優先する。日付は日本時間の月日とし、正確な日時も参照できる。狭い画面では複数段に組み替える。投稿グループの並び順はAPIの順序を保つ。
- 更新版がある場合だけ「初版」、公開中の更新版の件数、最終更新日を添える。左側の「初版」のすぐ右に「更新版 ○件」を置き、件数ボタンからも曲名と同じ詳細を開閉できるようにする。複数の更新版のうち投稿日時が最新のものに「最新の投稿」を表示する。日時が同じなら版IDの降順で決める。初版が表示できないときは最新の公開中の更新版を見出しとし、版の種類と初版が表示できない旨を明示する。操作対象になる版がない投稿は一覧と件数から除く。
- 初版と更新版のうち、ホームの表示対象に没譜面か進捗100%の譜面が1件でもあれば、グループの見出しの難易度欄にチェックと「完成版あり」を1回だけ表示する。各版の進捗と状態、DLや追記の可否は版固有のまま保つ。
- 「最近の投稿」と「…」のDLは、その版が没譜面または進捗100%でダウンロードできる場合に緑地に白い文字とアイコンで強調する。制作途中の版は枠線で表示し、DL不可の版はリンクを作らない。
- 展開した各版では、幅770px以上のとき、左にノーツ数と作成済み区間、中央にコメント、右に原曲・リンクをコピー・お気に入り・コメント件数を置く。ツリーの枝線の右から数値を表示する。幅769px以下では上から数値、コメント、操作の順に並べる。ノーツ数0は表示し、取得できない項目・原曲リンク・空のコメント欄は省く。
- 投稿者コメントと最新の公開コメントを罫線で区切る。最新コメントは2行まで表示し、押すとその版のコメント一覧を開く。お気に入りの星は登録状態で切り替える。コメント件数が0でもコメント投稿への入口は残す。
- ホームの更新版は既存の版ツリーの順序と番号を保つ。公開中の追記元から枝線を引き、同じ版から分岐した兄弟は同じ深さに置く。親が非表示の場合は別の版に接続しない。追記元の文字表示を残し、各版の補足を閉じても以降の分岐を隠さない。デスクトップでは難易度と差分名を字下げしてIR以降の列をそろえる。狭い画面では枝線の幅を調整する。
- 「最近の投稿」は「すべて」（初期状態）、「完成版あり」、「完成版なし」のいずれかを選んで曲単位で絞り込む。「完成版あり」は見出しのチェックと同じ条件で判定し、DLの可否や更新版の件数には依存しない。「完成版なし」は表示対象の版がすべて未完成の曲。表示対象の版がない投稿はどちらにも含めない。選択時に該当が30曲未満であれば、30曲に達するか末尾まで、最大3ページを追加で取得する。以後は通常の追加読み込みと再試行を使う。「すべて」で読み込み済みの全曲に戻る。切り替えても各曲の開閉状態と選択中の版を保つ。
- 進捗には保存済み区間のノーツ密度と作成範囲の和集合を表示する。百分率は既存の版モデルの値を使う。グラフにポインターを合わせるかタップすると、選択区間の小節、ノーツ数、作成状況、記録がある場合は担当者を表示する。対応する7key SPはミニビューも読み込む。非対応や取得失敗でも区間情報を保つ。クリックで固定・切替、同じ区間の再選択かEscで解除、左右キーとHome・Endで移動する。区間データがないときは通常の進捗バーを使う。
- 「最近の投稿」と「…」の拡大表示では、個別ページと同じ区間別の色を密度の棒と下の帯に使う。初版・追記・完成時の補完・没譜面の範囲が重なる場合は共通サムネイルで決定した色を採用し、未着手部分はテーマごとの未着手色とする。棒を間引いても着色範囲は元の区間境界に合わせ、ノーツがない作成済み区間も帯に反映する。共通の区間情報を取得できなければ保存済みの有効範囲を単色で表示する。
- 曲名と「詳細」はひとつの開閉ボタンにする。直下には投稿者コメント、最新コメント、ノーツ数、作成済み区間数、原曲、リンクをコピー、お気に入り、コメントを情報の有無に応じて表示する。長い投稿者コメントは3行まで表示し「続きを読む」で全文を開く。見出しと同じグラフや操作は再掲しない。更新版はその下に差分名を主とする行で並べ、各版の補足を個別に開閉できる。開閉でページ移動やスクロールを行わない。「追記」は選択した版を引き継いで上のフォームに移動する。
- 「…」から投稿者コメント、原曲、個別ページ、拡大した進捗、版の情報、コメント、お気に入り、削除確認に進める。「個別ページ」は従来の版指定URLを別タブで開き、版ツリーを維持する。一覧の置き換えで元の行がなくなった場合は詳細を閉じる。追加読み込みに失敗した場合は既存の行を残す。DL・追記・管理の可否は既存の版モデルに従う。
- IRはBMS-IR、STELLAVERSE IR、Mocha、MinIR、rianIR、BMZ IR、Kaleid IRから異なる2つを選ぶ。初期値はBMS-IRとSTELLAVERSE IR。同じものを選ぶと左右を入れ替える。設定はこのサイトのブラウザ内に保存し、最近の投稿・「…」・開いた各版・版指定の投稿詳細で共有する。保存できない環境ではその画面内で切り替え、保存できない旨を表示する。
- MinIRは譜面のSHA-256、他の6サイトは譜面のMD5を使う。必要な識別値がない場合はリンクを作らない。ZIPのMinIRはリンクを開いたときだけ公開状態・DL可否を再確認し、ZIPのサイズとSHA-256を照合する。既存のZIP読み取り処理で譜面を1件取り出し、端末内で計算した譜面のSHA-256でMinIRへ移動する。ZIP本体のハッシュを譜面の識別値として使わない。IRへ譜面ファイルを送信しない。

変更対象は `docs/index.html`、`docs/recent-posts.css`、`docs/recent-posts.js`、`docs/recent-ir.js`、`docs/recent-minir.html`、`docs/recent-minir.js`、`docs/recent/` のアイコン・フォント・利用条件、`docs/guide.html`、`docs/changelog.html`、`site-copy/site-copy-manifest.json`。検査と手順は `scripts/test-recent-posts.js`、`scripts/test-chart-render-dead-code.js`、`scripts/test-css-browser-regression.js`、`scripts/test-css-ownership-static.js`、`scripts/test-final-public-changelog.mjs`、`scripts/test-public-ui-refinement.mjs`、本書、`project-docs/TEST.md`。

## 2026-12-30　投稿一覧・版の操作・難易度表

以下は公開画面に関する過去のレイアウト・フォーム・登録URLの記述に優先する。データ形式、投稿上限、削除判定、公開APIの変更はない。

- トップでは新規投稿と一覧を分け、投稿フォームを閉じた状態で重複する空の枠を表示しない。入力途中は再開できる。ガイドでも、続きを作る場合は元の版の「追記」から始めると案内する。
- 投稿一覧の詳細条件は幅820px以下で折りたためる。入力中の検索語と適用済み条件は分けて保持する。検索後は結果件数と見出しに移動する。一覧から詳細へ移った場合は、同一サイトの一覧URLを確認してから「投稿一覧へ戻る」で元の条件・ページ・版に戻す。戻り先が分からない直接訪問時も一覧へ移動できる。
- 版の差分名は折り返し、枝線と本文の領域を分ける。詳細の操作欄は幅1280px未満で独立し、760px以下では2列で各操作の高さを44px以上にする。選んだ版は枠と「選択中」で示す。通常の件数表示とエラーを区別し、3テーマで補助文と未登録の☆を読み分けられるようにする。
- 追記時は元の曲・差分・BASEまたは版番号をフォームの先頭に表示する。編集中に同じ版を選び直しても入力を保持する。別の版への変更や追記の取り消しは破棄を確認してから反映し、中止時は表示・送信先・入力ファイルを維持する。取り消し後は元の操作位置に戻す。
- 単体譜面は2MBまで、ZIPは5MBまでで中の譜面は1件・2MBまで。件数と容量のエラーを分け、無効なドロップ後に以前のファイルを誤送信させない。開いた任意欄は自動で閉じない。送信中はファイルや投稿先の変更を防ぐ。
- 進捗マップはポインター、矢印キーとHome・End、Space・Enter、開始・終了区間指定に対応する。編集時は進捗率と確認欄を同期する。元の進捗、今回の進捗、完成指定時の表示を分け、完成指定を戻したときの編集内容を保つ。譜面から区間を取得できない場合は従来の数値入力を使える。
- コメントの下書きは同じページを開いている間だけ版別にメモリーに保持する。読み込みや投稿の応答は対象版と突き合わせ、別の版の表示・入力を上書きしない。再読み込み後の保存は行わない。
- 削除確認は対象の曲・差分・版、即時削除／自動削除申請／管理者確認の別と時期を管理パスワード欄より前に示す。判定が取得できない状態で実行しない。
- RC★とRC★★は各表の先頭にテーマ指定を含まない絶対登録URLを表示する。コピー用の固定スクリプトだけをCSPのハッシュで許可し、失敗時はURLを選択して手動コピーを案内する。JavaScriptが無効でもURLと表を読める。bmstableメタ要素、header.json、data.jsonと末尾の技術情報を維持する。

## SITE-COPY-EDITOR-01 v1.1 ブロック文章編集ワークフロー

- 公開Pagesの利用者向けUI文言、ガイド本文、更新履歴はソースコードを正データとし、`site-copy/site-copy-manifest.json`で論理ブロック、構造locator、現在値SHA-256を管理する。manifestと診断ログに編集後本文を保存せず、Worker、API error、ARIA、placeholder、内部識別子は対象外とする。
- 利用者が編集するのはrepository外の`BMS差分共有サイト_UI文章編集.txt`、`BMS差分共有サイト_ガイド全文編集.txt`、`BMS差分共有サイト_更新履歴編集.txt`だけとする。UI文言は15個の論理ブロック内の名称付き欄、ガイドは`GUIDE_INTRO`、`GUIDE_QUICK_USE`、`GUIDE_FEATURE_INDEX`、`GUIDE_POSTING`、`GUIDE_PROGRESS`、`GUIDE_DIFFICULTY`、`GUIDE_MANAGEMENT`、`GUIDE_SAFETY`の8章、更新履歴は1日または1節目を1個の`ENTRY`として編集する。
- ガイド編集形式は見出しレベル1～3、段落、箇条書き、番号付きリストを許可する。リンク先は`POST_FORM`、`LIST`、`RC_STAR`、`RC_DOUBLE_STAR`の固定`LINK`識別子だけを使用でき、識別子の追加・削除・変更、任意URL、HTML、実行コードは拒否する。機能索引の内部アンカー5件は固定構造として維持する。
- `docs/guide.html`の各章は一意な`data-copy-section`、`docs/changelog.html`の各節目は一意な`data-copy-entry`で特定する。UIのHTML文言は`id`または`data-copy-key`、JavaScript文言は文字列ordinalと前後anchor hashで特定し、反映前後に一意性とsource baselineを再検査する。行番号やファイル全文の一致だけには依存しない。
- 更新履歴TXTは`## YYYY/MM/DD`、`### 見出し`、段落／箇条書き／番号付きリストを許可し、ENTRY ID、HTML、実行コード、任意URL、未来日付を拒否する。反映時は指定ENTRYの本文だけを置換し、日付表示と`datetime`を一致させる。
- `scripts/site-copy/export-site-copy.mjs`はmain、clean worktree、origin/mainとの同期条件、root `wrangler.jsonc`不存在を確認して3つのTXTとsnapshotをrepository外へ生成する。`validate-site-copy.mjs`は3つのTXTとbaselineを検査し、`diff-site-copy.mjs`はUI欄、ガイド章、更新履歴ENTRYの変更概要だけをdry-run表示する。
- `apply-site-copy.mjs`は既定でdry-runとし、明示的な`--apply`がある場合だけ全変更を事前計画して書き込む。途中失敗時は一時backupから全ファイルを復元し、backupを削除する。TXT取込み、dry-run、applyのいずれもpush、Pages／Worker deploy、D1／R2／Secret操作、production writeを自動実行しない。

## POST-FORM-TREE-12 ファイル欄整列・要約・版ツリー接続

解析済みファイル欄は、単体BMS/BME/BMLでは「解析完了・外側ファイル名・block数/サイズ」を1行に置き、空の補助行を作らない。ZIPでは同じ主行の下に内部BMS名を補助行として追加する。変更・解除はファイル表示とは別の操作領域に置き、PCでは表示欄の中央、スマホでは表示欄の下へ整列する。

閉じた投稿フォームの要約には作者名を表示しない。選択中ファイル名と、選択済みの場合の難易度だけを表示対象とし、作者名だけが入力されている場合は要約を表示しない。入力値、dirty判定、確認ダイアログ、作者・管理パスワードの端末保存仕様は変更しない。

版ツリーは表示中versionから親子エッジを構築し、各子エッジの縦幹を親ノードからラベルへ伸びる水平リンク上から開始する。depthごとにノードX座標を進め、兄弟は同じ親幹を共有する。孫以降は直近親の水平リンクから新しい幹を開始し、BASEの幹へ誤接続しない。縦幹から子ノードへは短い角丸エルボーで接続し、子を持たない末端ノードから下方向へ線を描かない。

親判定は`parentVersionId`を元に構築した`parentBranchPath`を優先し、数字パスは表示と座標計算に使用する。折り畳み中は省略仮想ノードを親子間へ挿入し、展開・再折り畳みのたびに表示行からSVGオーバーレイを再計算する。同じ描画規則をトップの最近の投稿と選択中の投稿へ適用し、tree zone幅と最大depthに応じてindentを縮める。

## POST-FORM-UX-11 配色・整列と端末保存設定

解析済みファイル欄は、状態、外側ファイル名、block数・サイズ、変更・解除の共通骨格を使う。ZIPでは補助行へ内部BMS名を表示し、単体BMS/BME/BMLでは補助行を作らず主情報を1行で中央配置する。長い名前は省略し、titleで全文を確認できるようにする。

開いた投稿フォームは、パネル`#eef2f1`、セクション`#e4ebe9`、操作面`#d5e1dd`、入力面`#fafbfb`を基調とする。左アクセント線、入力面との明度差、控えめな青緑灰色を維持し、全周枠、強い影、大面積の濃緑は追加しない。補助ボタンは操作面より濃い背景と輪郭を持ち、通常、hover、active、disabledを判別できるようにする。進捗操作帯は操作面色と輪郭を使い、差分情報は「譜面情報」と「作者情報」の小見出し、薄い背景差、区切り線で識別する。

差分作者の端末保存キーは`bms-wip-charts:author:v1`、管理パスワードは既存互換の`bms-wip-charts-admin-password`とする。保存値がある場合だけ対応inputへ自動復元してチェックをONにし、復元値とチェックをフォームの既定値として扱う。自動復元、保存チェック変更、保存情報削除だけでは離脱確認を発生させず、復元後に作者またはパスワードを編集した場合は未送信変更として扱う。

作者・パスワードのチェックをONにしただけ、または初回・追記APIの送信前にはlocalStorageへ書き込まない。初回投稿または追記投稿のAPI成功後だけ共通preferences controllerで保存を確定し、その後のform resetで保存値だけを復元する。投稿失敗時は新しい値を保存せず、以前の保存値、現在の入力、チェック状態を維持する。チェックOFF時は対応する保存値だけを即時削除し、現在のinput値は消さない。

「保存情報を削除」は確認後に作者・管理パスワードの2キーを削除し、2つの保存チェックをOFFにするが、入力中の値は維持する。localStorageの読込・保存・削除失敗は投稿を妨げず、API成功後の保存失敗は非ブロッキング通知とする。ログにはcode、stage、errorTypeだけを記録し、作者、パスワード、保存値を出力しない。投稿管理dialogは同じcontrollerから保存済み管理パスワードを読む。

## POST-FORM-UX-10 解析状態とフォーム視線導線

投稿フォームのファイル状態は、未選択を「クリックまたはドロップ」、ドラッグ中を「ここに離してください」、解析中を「解析中…」、成功を「✓ 解析完了」と表示する。解析成功時はファイル名、ZIP内部譜面名、block数、ファイルサイズ、ミニビュー非対応の補足、変更・解除を維持する。長い名前は省略表示し、titleで全文を確認できるようにする。

差分情報は「譜面情報」と「作者情報」へ分ける。譜面情報には想定難易度と差分名、作者情報には差分作者を置き、「一覧に表示する作者名です。別名義でも構いません。」と補足する。PCではおおむね68:32の2領域、760px以下では譜面情報、作者情報の順に1列表示する。既存の難易度縮小・変更・手入力・reset・追記初期値・validationは維持する。

進捗度inputは密度グラフ・進捗レール・小節ラベルの直下へ置き、完成版・没譜面・追記受付はその下の投稿状態パネルへまとめる。初回投稿では制作途中と完成済み没譜面を選択でき、完成版はdisabledとする。追記投稿では制作途中と完成版を直接選択でき、完成済み没譜面はdisabledとする。進捗概要、block塗り、drag、親layer、miniView、PNG生成は維持する。

フォーム全体は白、入力セクションは`#f3f7f6`、ファイル・進捗の操作面は`#eaf2ef`、inputとtextareaは白として明度差を付ける。左アクセント線は`#9ebbb3`を使用し、全周枠やshadowを増やさない。

## POST-FORM-UX-09A レイアウト圧縮と視線導線

解析済みファイル欄は、ファイル名、ZIP内部譜面名、block数、ファイルサイズ、変更・解除をPCでは1～2行へまとめる。未選択、解析中、解析エラーの表示寸法は従来どおりとする。長い名前は操作ボタンを押し出さず省略し、760px以下では情報と操作を複数段へ折り返す。

想定難易度は未選択または手入力中のみピッカーを展開し、数字・記号の選択直後、手入力確定後、追記元からの初期設定後は「選択値・変更」の要約表示へ縮小する。変更操作で現在値を維持して再展開し、難易度のvalidationエラーでは自動展開する。初回・追記投稿成功、追記キャンセル、form resetでは未選択の展開状態へ戻す。hidden inputと送信値は変更しない。

差分情報は、難易度ピッカー展開時は難易度を左列2行、差分名と作者を右列へ配置し、要約時は3列へ圧縮する。進捗度は進捗マップ上部へ88px幅のnumber inputと`%`単位で表示する。完成版操作は没譜面・追記受付とともに進捗グラフ下の投稿状態パネルへ置き、進捗概要は`ノーツ / 区間 / 小節`の日本語表示とする。

フォーム最下部はPCでコメント約60%、管理レール約40%の2列とする。管理レールは管理パスワード、保存設定、Turnstile、追記キャンセル、投稿操作の順とし、920px以下はコメントから投稿操作まで1列へ積む。セクションは左アクセントだけを残して全周枠と背景差を弱める。localStorage、パスワード保存時機、validation、エラー表示、FormData、Worker APIは変更しない。

## POST-FORM-UX-08 ファイル選択とフォーム階層

閉じた投稿フォームの見出し領域と、開いたフォーム内の譜面ファイル欄をファイルドロップ対象とする。`DataTransfer.types`に`Files`があるドラッグだけを処理し、通常の文字列・リンクドラッグには干渉しない。ドロップしたファイルは既存の`#chartFile`へ`DataTransfer`で設定して`change`を1回だけ発火し、初回投稿と追記投稿の既存ローカル解析経路へ渡す。対応形式はBMS/BME/BML/ZIP、ブラウザ側の事前上限はBMS単体2MiB、ZIP 5MiBとする。

ファイル欄は空、ドラッグ中、解析中、解析済み、エラーの状態を持つ。解析済みでは外側ファイル名、ZIPの場合は既存ローカル解析が返した内部譜面名、ブロック数を表示する。ZIPを表示用に再展開しない。変更・解除・初回/追記切替・追記キャンセル・投稿成功後resetでは、既存revision管理とともに古いファイル表示、進捗マップ、ローカルminiViewを破棄する。

進捗欄はファイル未選択時に案内文だけを表示し、解析中は短い状態文、解析成功後だけ密度グラフ、編集ブロック、進捗度と投稿状態パネルを表示する。追記モードでは制作途中と完成版のradioを常時選択可能にし、完成版を選んだ状態で解析が完了したら未塗り範囲を自動で埋める。公開フォーム内の進捗PNG確認UIは表示しないが、`BmsProgressImage`のCanvas/Blob/進捗マップ生成関数とFormDataへの`progressImage`添付は維持する。

フォームは「譜面ファイル」「楽曲情報」「差分情報」「進捗」「管理・コメント・投稿」の5区分とする。`originUrl`は楽曲情報へ置き、追記時のWorker継承、ID/name、送信仕様は変えない。ネイティブfile inputはFormData、required、既存イベントのためDOMに保持し、見える操作はキーボード対応buttonのドロップゾーンへ集約する。

## POST-FORM-MINIVIEW-01 投稿フォームのローカル譜面ミニビュー

初回投稿と追記投稿では、選択中の単体BMS/BME/BMLまたはZIP内の唯一のBMS/BME/BMLをブラウザ内で1回だけ読み込み、既存の進捗解析とローカルminiView生成で同じdecoded textを共有する。ZIPは既存の安全なブラウザ抽出処理が返したbufferと内部ファイル名を再利用し、hoverごとの再読込・再展開・Workerへの事前送信は行わない。

ローカルminiViewはWorkerのschemaVersion 3と同じ7key SP判定、正確な分数イベント、変拍子、LNOBJ/LNTYPE 1、BPM、50,000イベント、32KiB payload上限を使用する。クライアント生成payloadは表示専用のメモリデータであり、FormData、D1、R2へ保存しない。投稿時の正データと検証結果は従来どおりWorkerがアップロードファイルを再解析した結果とする。miniView未対応や生成失敗だけを理由に投稿を拒否しない。

フォームの密度Canvasには読み取り専用navigatorを重ね、hover/focus/tap、クリック固定・直接切替、左右キー、Home、End、Escを一覧と同じ吹き出しCanvasへ接続する。進捗を塗る編集blockは別領域のまま維持し、ミニビュー固定操作を割り当てない。追記時は今回選択した新ファイルを表示し、親progressMapとのblock格子が一致する場合だけpreviewを有効化する。

ファイル変更、選択解除、初回・追記モード切替、ZIP解析失敗、未対応譜面、追記キャンセル、投稿成功後のresetではローカルpayloadと吹き出し状態を破棄する。非同期解析はフォームごとの単調増加revisionで世代管理し、古いファイルの完了結果を現在のフォームへ反映しない。

## CHART-MINIVIEW-01 譜面ミニビュー

新規の初回投稿・追記投稿について、WorkerがBMS本体を解析して7key SP譜面のコンパクトなミニビューを生成する。単体BMSはアップロードされた本体、ZIPは安全検査で展開済みの唯一のBMS/BME/BMLバイト列を利用する。ブラウザ生成値は保存せず、Worker生成結果を正データとする。R2へ派生画像・JSONは保存しない。

MVPの対応レーンは1P側の通常鍵盤`11-15,18,19`、スクラッチ`16`、LNTYPE 1のLN鍵盤`51-55,58,59`、LNスクラッチ`56`、地雷鍵盤`D1-D5,D8,D9`、地雷スクラッチ`D6`とする。`#LNOBJ`も対応する。地雷は通常ノートやLNと区別したイベントとして保存し、ミニビューでは専用色で描画する。地雷が通常ノートの表示範囲より前後にある場合は、地雷を含む小節までminiViewの開始・終了範囲を拡張する。7key判定は`.bme`または6/7鍵チャンネルの実使用を根拠とし、5keyとの区別が曖昧な場合は推測表示しない。2P、10key/14key、PMS、LNTYPE 2、2P側地雷`E1-E9`、割当のない`D7`、特殊配置、RANDOM/IF/SWITCH系、未閉鎖・競合LNはミニビュー未対応とする。

`versions.measure_notes_json`は新規解析成功分からschemaVersion 3とし、schemaVersion 2の全フィールドを維持したまま`miniView`を追加する。CHART-MINIVIEW-UX-03以降のminiView payloadはschemaVersion 3とし、通常ノート、LN開始・終了、地雷を`measure / lane / pairIndex / pairCount / kind`単位で保持する。`kind=3`を地雷とし、`mineCount`を保存する。同じ小節・レーン・種別・分母のイベントをまとめたvarint列をBase64保存し、24分・32分・48分を含む元の分数位置を丸めない。初期BPMとchannel 03/08のBPM変化は同じ分数座標のtupleで追加する。保存する`miniView`全体は32KiB以下とし、超過時は`MINIVIEW_TOO_COMPLEX` warningとしてunsupported metadataだけを保存する。D1 migration、R2派生データ、`progressImage`は追加しない。

一覧APIは完全なイベントpayloadを返さず、各versionの`miniView.available`、`mode`、専用取得URLだけを返す。公開中かつ精密payloadを持つversionだけ`GET /api/versions/:versionId/mini-view`でpayloadを取得できる。非表示version、非表示chart、measure notes schemaVersion 2、旧miniView payload schemaVersion 1、unsupportedは`MINIVIEW_NOT_AVAILABLE`とする。レスポンスはETagと短時間キャッシュを使用する。

Pagesは既存進捗サムネイルとは別にCanvas 2Dの縦型ミニマップを表示する。IntersectionObserverで画面付近の可視行だけ取得し、折り畳み中の行は取得しない。同時取得は最大4件、versionId単位でメモリキャッシュし、devicePixelRatioは最大2とする。buttonとしてクリック/Enterに対応し、native dialogで拡大、Escで閉じられるようにする。

CHART-MINIVIEW-UX-01では、進捗サムネイル全体へ単一の操作レイヤーを重ね、ポインタ位置または左右キーから`progressMap.blocks`の実ブロック番号を選択する。hover/focus/tap時は画面内で再利用する吹き出しCanvasを1つだけ表示し、そのブロックの正確な`startPosition`以上`endPosition`未満に対応するminiView範囲を拡大描画する。hoverごとのAPI取得は行わず、既存のversionIdメモリキャッシュを使用する。クリックdialogは全譜面確認用として維持する。

CHART-MINIVIEW-UX-02では、一覧右側の常時全体ミニビューを廃止し、進捗ブロック連動の吹き出しを主表示とする。吹き出しは黒系背景、16分・1拍・小節境界の3段階グリッド、白鍵・青鍵・スクラッチ・LNの色分け、右側の小節番号帯を使用し、曲進行を下から上へ描画する。固定中に別ブロックをクリックした場合は解除を挟まず固定先を切り替え、同一ブロックの再クリック、Esc、外側操作で解除する。miniView未対応versionは進捗メタ欄へ控えめな非対応表示を出す。

CHART-MINIVIEW-UX-03では、小節開始線を`#E8E8E8`、1拍線を`#4A4A4A`、16分線を`#2C2C2C`として優先度を明確化する。ノート矩形とLN端点は数学上のイベント位置を変えず、Canvas上だけ1.5px上へオフセットする。LN本体は端点マーカー中心へ接続し、端点を明色、本体を同系暗色とする。BPMは縦座標を伸縮させず、左側の専用注釈帯へblock開始時の有効値とblock内変更を緑色で表示する。miniView payload schemaVersion 2はBPMなしで引き続き表示し、schemaVersion 1だけを非対応とする。

CHART-MINIVIEW-UX-04では、拡大Canvasの通常ノートとLN端点を少し厚くし、数学上のイベント位置を維持したまま視覚オフセットを0.9pxへ弱める。block開始時点の有効BPMは吹き出し上部の情報欄へ表示し、左側の緑色注釈帯はblock内部でBPMが変化する場合だけ表示する。block開始境界上のBPM変更は開始時BPMとして扱い、block終了境界上の変更は次blockへ送る。

CHART-MINIVIEW-UX-05では、BPM注釈の表示区間を`blockStart <= position < blockEnd`とし、開始境界上の変更は上部の現在BPMと左側注釈の両方へ表示する。注釈線は正確なイベント位置を維持し、文字位置だけをCanvas内へclampする。吹き出し幅はデスクトップで最大340pxとし、小節見出しと右側情報は折返し単位を分離する。小節番号帯は表示範囲の番号をCanvasで実測し、36pxを最小幅として3桁・4桁以上へ動的に拡張する。

CHART-MINIVIEW-UX-06では、拡大Canvasの左側BPM注釈帯を変更有無にかかわらず44px、鍵盤との間隔を4pxで固定する。変更なしblockは背景と枠だけを表示し、変更ありblockだけ同じ帯内へ緑色の変更値とマーカーを描く。現在BPMは引き続き上部情報欄だけへ表示し、中央の鍵盤領域と右側小節番号帯のX座標・幅をblock移動で変化させない。

CHART-MINIVIEW-UX-07では、吹き出しを同じ進捗サムネイル内で開いている間は初回だけ配置し、block切替後の再配置を行わない。scroll、resize、target変更、再表示時だけ配置を更新する。headerを20px、hintを15pxの固定高かつ1行表示とし、長い右側情報は折返さず省略する。右側小節番号帯は表示blockではなくversion全体の開始・終了小節番号から幅を決め、同じversion内で鍵盤領域と番号帯のX座標・幅を固定する。

音楽位置は`measureStart[m] = mより前のmeasureLength合計`、`eventPosition = measureStart[measure] + pairIndex / pairCount * measureLength[measure]`で定義する。`#xxx02`省略時の小節長は1.0とし、BPM/STOPは縦位置へ反映しない。progressMap blockは同じ座標系の`startPosition/endPosition`を保持し、境界ぴったりで終了するblockへ次小節を含めない。16分線は各小節開始から0.0625、1拍線は0.25、小節線は累積小節境界に描き、0.75小節は通常小節の75%の高さとする。スクラッチ幅は通常鍵盤の1.5倍とし、通常7鍵は等幅を維持する。初期BPM、channel 03の16進BPM、`#BPMxx`とchannel 08の拡張BPMを扱い、同位置ではソース上で後に解析した有効値だけを残す。旧miniView payload schemaVersion 1は不正確な拡大表示へfallbackせず、ミニビュー非対応として扱う。

ミニビュー生成失敗や未対応構文は投稿拒否理由にせず、`MINIVIEW_UNSUPPORTED_MODE`、`MINIVIEW_RANDOM_UNSUPPORTED`、`MINIVIEW_LNTYPE2_UNSUPPORTED`、`MINIVIEW_MALFORMED_LN`、`MINIVIEW_TOO_COMPLEX`、`MINIVIEW_GENERATION_FAILED` warningを返す。既存schemaVersion 2は再解析せず、従来の進捗サムネイル表示を維持する。

## TURNSTILE-01 投稿認証

初回投稿`POST /api/charts`と追記投稿`POST /api/charts/:chartId/versions`にCloudflare Turnstile Managed widgetを適用する。閲覧、DL、取り消し、削除申請、管理API、難易度表、Cron、R2 cleanupは対象外とする。Turnstileの結果だけで自動BANは行わない。

Pagesは初回・追記で同じwidgetを共用し、explicit rendering、`execution=execute`、`appearance=interaction-only`、共通action `chart_submit`を使用する。ローカル入力検証後の投稿操作時にtokenを取得し、`X-Turnstile-Token`ヘッダーでWorkerへ送る。POST試行後は成功・失敗を問わずwidgetをresetするが、API失敗時のフォーム入力は保持する。Turnstile scriptを読み込めない場合は送信せず、画面内の再読込操作を提供する。

Workerの処理順はCORS、fingerprint生成、BAN、投稿レート制限、Turnstile、multipart解析、file SHA BAN・重複確認、ZIP/BMS解析、R2保存、D1保存とする。BANの`POSTING_BLOCKED`と投稿レート制限の`POST_RATE_LIMITED`をTurnstileより先に判定する。Siteverifyは5秒timeout、同じidempotency keyによる最大1回の再試行、token最大2048文字、hostnameとactionの検証を行う。hostnameはリクエストOriginと`ALLOWED_ORIGINS`の許可hostnameに一致させる。token、Secret、生IP、生UA、生のSiteverifyレスポンスは保存・ログ出力しない。

初回・追記投稿のmultipartは、境界情報と不要partも含めたリクエスト全体を8MiBまでとする。BAN・投稿レート制限・Turnstileを通過したあと、元のbody streamを実測し、multipart解析前に上限を確認する。`Content-Length`が上限超過なら早期拒否し、欠落・過少申告があっても実測超過でHTTP 413 `REQUEST_TOO_LARGE`（`code`, `message`, `detail`）を返して以後の保存へ進まない。FormDataは1回だけ解析し、進捗画像と投稿本体の処理で共有する。bodyのclone/teeと二重パースは行わない。単体BMS/BME/BML 2MiB、ZIP 5MiB、進捗PNG 1MiBの個別上限は維持し、全体上限の残り2MiBを最大5000blockの進捗マップ・その他テキスト・境界情報の余裕とする。この変更にmigrationや追加Secretは不要。

設定はGit管理外のWorker Secret `TURNSTILE_SECRET`と`TURNSTILE_MODE`を使用する。`TURNSTILE_MODE=observe`は旧Pagesとの段階移行専用で、tokenなしや検証失敗を安全な分類だけconsoleへ記録して投稿を許可する。`required`または未設定・不正値ではtokenなし、検証失敗、設定不足、検証不能を拒否する。本番の最終状態は必ず`required`とする。Pagesの公開sitekeyは`meta[name=turnstile-sitekey]`へ設定する。localhostではproduction sitekeyではなくCloudflare公式テストsitekeyを使用する。

required時の拒否は既存`post_logs`へ`result=rejected`、`stage=pre_multipart_turnstile`、error code、再試行有無、判定分類だけを記録する。`TURNSTILE_REQUIRED`と`TURNSTILE_FAILED`は利用者起因の投稿失敗レート制限へ含め、`TURNSTILE_UNAVAILABLE`は含めない。D1 schema、R2保存形式、既存BAN・管理パスワード制限・ZIP安全検査は変更しない。

## 目的

BMS差分をログイン不要で共有できる1ページサイトを作る。初回投稿と追記投稿を受け付け、作成途中の差分譜面を進捗マップ付きで共有できるようにする。

## 公開情報

- リポジトリ名: `bms-wip-charts`
- GitHub Pages URL: https://monsta-bms.github.io/bms-wip-charts/
- 本番Worker URL: https://bms-wip-charts-worker.monsta3228gsl.workers.dev

## 現在の実装範囲

実装済み:

- GitHub Pages の静的1ページUI
- GitHub Pages から本番Worker APIへの一覧取得、初回投稿、追記投稿UI
- 一覧側のversion分岐ツリー表示
- 一覧側の完成到達後の中間version折り畳み/展開UI
- `GET /api/charts` のD1実データ読み取り
- `POST /api/charts` の初回投稿
- `POST /api/charts/:chartId/versions` の追記投稿
- `GET /api/files/:fileId` のR2実ダウンロード
- `GET /api/progress-images/:versionId` のR2進捗画像取得
- 没譜面初回投稿の `progress=100` 強制
- Worker側BMS解析による `play_notes` / 小節情報保存
- フロント側進捗マップUI
- 初回投稿時と追記投稿時の `progress_map_json` 保存
- フロント側での進捗PNG生成、FormData添付、R2保存
- `versions.progress_image_*` metadata保存
- 一覧側の `progressMap` ベース密度サムネイル表示と `progressImage.url` fallback表示
- 分岐version管理、`branch_path` 生成、完成到達時の親version DL不可化
- `versions.file_deleted_at` / `versions.file_delete_reason` の自動削除準備カラム
- versionId単位のブラウザ内お気に入り★とお気に入りのみ表示
- 投稿者管理パスワードによるversion取り消し・削除申請MVP

未実装:

- ZIP内部のBMS解析
- 難易度表API
- 検索
- ページング本実装
- 管理画面
- Cron Trigger
- R2自動削除本体
- Turnstile
- 本格的な譜面ミニビュー

## 画面仕様

### 全体構成

- 1ページサイトとする。
- ページ上部に投稿フォームを表示する。
- ページ下部に投稿一覧を表示する。
- ログインは不要とする。
- 管理人承認は行わず、投稿後すぐ公開する。

### 投稿フォーム

フォームは以下のセクションに分ける。

1. 譜面ファイル
2. 楽曲情報
3. 差分情報
4. 進捗
5. 管理・コメント・投稿

必須項目:

- 譜面ファイル
- 曲名
- アーティスト
- 差分名
- 想定難易度
- 差分作者
- 進捗度
- 管理パスワード

通常フォームでは `level` の見える入力欄を表示しない。ユーザーが入力・閲覧する難易度は「想定難易度」に統一する。

### 追記投稿UI

一覧の各version行に `追記投稿` ボタンを表示する。ボタンを押すと、ページ上部の投稿フォームを追記モードへ切り替える。

追記モードでは以下を行う。

- 楽曲情報は追記元を引き継ぎ、編集不可とする。差分名は親version自身の名前を初期値にし、「今回の差分名」として編集できる。
- 親versionの `difficulty` / `level` を想定難易度UIへ初期反映し、編集可能にする。
- 親versionの `progressMap.layers` を読み取り専用の親layerとして表示する。
- 今回追記分は最後の `followup` layerとして編集する。
- API送信時は `chartName`, `isRejected=false`, `allowAppend` を送り、`title`, `artist` は送らない。

追記モードでは以下を禁止する。

- `progressMap` を持たない古いversionからの画面追記
- 今回追記分のlayerが空のままの送信

没譜面versionも `allowAppend=true` なら追記元にできるが、追記で作成するversion自身は没譜面にできない。通常の完成versionだけは追記開始時の確認dialogを維持し、没譜面からの追記では完成確認を出さない。

完成versionに置き換えられた中間履歴versionでは、一覧UI上で追記投稿ボタンをdisabledまたは非表示にし、`追記不可` として扱う。

## 進捗マップUI

投稿フォーム内の「進捗」セクションに進捗マップUIを表示する。ファイル未選択時は案内文だけを表示し、解析成功後に編集UIを表示する。

1. 上段: 下段の標準化ブロックと1対1対応するプレイノート密度棒グラフ。読み取り専用。
2. 下段: 進捗を塗るための標準化ブロック。クリック/範囲ドラッグで編集可能。

対象ファイル:

- `.bms`
- `.bme`
- `.bml`

`.zip`、プレイノートなしBMS、解析失敗時は進捗マップを表示しない、または控えめなメッセージを表示する。

### BMS解析範囲

プレイノート範囲と、進捗マップの表示・進捗対象範囲は別に管理する。

- `first_note_measure` は最初のプレイノート小節。
- `last_note_measure` は最後のプレイノート小節。
- `displayFirstMeasure` は最初のプレイノート小節。
- `displayLastMeasure` は曲終端小節。
- `target_measure_count` は `displayFirstMeasure` から `displayLastMeasure` までの小節数。
- `progressMap.blocks`、進捗マップUI、進捗PNGは `displayFirstMeasure` から `displayLastMeasure` までを基準にする。

曲終端候補:

- プレイノートチャンネル `11-19`, `21-29`, `51-59`, `61-69`
- BGM `01`
- 小節長 `02`
- BPM `03`, `08`
- STOP `09`

BGAだけの後ろ余白は進捗対象を延ばす理由にしない。曲頭側の完全な空白小節も通常表示に含めない。

`measure_notes_json` はschemaVersion 2として、以下のようにプレイノート範囲と表示範囲を分けて保存する。

```json
{
  "schemaVersion": 2,
  "firstPlayableMeasure": 1,
  "lastPlayableMeasure": 22,
  "displayFirstMeasure": 1,
  "displayLastMeasure": 94,
  "targetMeasureCount": 94,
  "playNotes": 542,
  "lnPolicy": "count_start_only",
  "measures": [
    { "measure": 1, "playNotes": 12 },
    { "measure": 23, "playNotes": 0 },
    { "measure": 94, "playNotes": 0 }
  ]
}
```

既存投稿済みデータと既存PNGは自動再生成しない。新規投稿・追記投稿から新しい解析基準で保存する。

### progress計算

進捗度は標準化ブロック数で算出する。

```text
round(塗られた標準化ブロック数のunion / 標準化ブロック総数 * 100)
```

初回投稿では単一layerを送る。追記投稿では親versionまでのlayerを維持し、最後に今回追記分のlayerを追加して送る。

### 追記投稿の完成版選択

- 初回投稿では完成版radioをdisabledとし、初回通常版を完成版として保存しない。
- 追記投稿では制作途中と完成版の2つのradioを選択可能にし、完成済み没譜面radioをdisabledとする。独立した「完成版にする」ボタンは表示しない。
- 完成版を選択した時点で譜面解析が完了していれば、選択直前のprogressMap全体、layers/ranges、色と透明ブロック、進捗度、編集中layer状態をメモリ上のdeep copyとして保持する。今回の手動塗りは`followup` layerのまま維持し、親にも手動にも含まれない未作成ブロックだけを別の`completion_fill` layerで補完して `progress=100` にする。手動の塗り範囲や選択前進捗の下限は要求しない。追記中の手動塗りだけでunionが100%へ到達した場合も完成版radioを自動選択し、完成版として送信する。
- ファイル解析前に完成版を選んだ場合は選択を維持し、解析成功後に同じ自動全塗り処理を適用する。解析中・解析失敗の状態では投稿を許可しない。
- 完成版指定中は進捗ブロック編集を無効化し、制作途中へ戻す必要があることを常時表示する。制作途中を選ぶとsnapshotから色、ranges、透明ブロック、進捗度、編集状態を選択直前と同一の状態へ戻してCanvasを再描画し、snapshotを破棄する。
- ファイル変更/解除、追記対象変更、追記キャンセル、form reset、投稿成功では、完成版指定用snapshotを破棄し、新しいフォーム状態から判定し直す。
- 追記投稿で完成版を選択した場合は、今回の手動`followup` layerを先に、未作成箇所だけの`completion_fill` layerを最後に送る。選択直前の手動rangesは検証用`completionBaseRanges`としても送る。WorkerはDB上の親mapを正本として親layerを復元し、flat ranges、親mapとの格子一致、送信layerのunionが100%であることを検証したうえで、手動`followup`、自動`completion_fill`を分離して保存し、一時検証値を除外する。手動layerと自動補完layerには同じ追記回の色を保存する。旧Pagesが手動分と自動補完分を1つの`completion_fill`へまとめて送った場合も、`completionBaseRanges`から同じ保存形へ正規化する。
- 送信直前にも、追記モード、選択ファイル、解析完了、有効なprogressMap、snapshot、`progress=100`、非没譜面を再確認する。不整合時はAPIへ送信せず、ファイルの再選択を案内する。Pages側の追加検証はWorker側の検証を代替しない。
- Worker再計算で追記版のunionが`progress=100`になった場合は、明示的な`completion_fill`の有無にかかわらず完成版として保存する。初回通常版の100%拒否は維持する。

### 没譜面との連動

没譜面チェックON時:

- `progress=100`
- 進捗マップは全塗り扱い
- 進捗度欄は100固定
- 進捗マップの標準化ブロックは編集不可
- Worker側で今回versionの `rejected_auto_fill` layerを全塗りにする。

没譜面チェックは初回投稿だけで有効とする。追記投稿ではdisabled・未選択に固定し、改ざんされた `isRejected=true` はWorkerが拒否する。

### 制作状態と追記受付

`versions.allow_append` はversion単位のbooleanで、DBでは `0/1`、公開APIでは `allowAppend` のbooleanとして扱う。利用者がON/OFFできるのは、初回投稿の没譜面と、追記投稿で明示的に完成版指定した場合だけである。初回通常版と追記の未完成版は `allowAppend=true` に固定し、falseはWorkerが `APPEND_POLICY_LOCKED_FOR_INCOMPLETE` で拒否する。追記投稿の没譜面は `FOLLOWUP_REJECTED_NOT_ALLOWED`、初回通常版の完成状態は `INITIAL_COMPLETION_NOT_ALLOWED` で拒否する。

投稿フォームの進捗欄には「投稿状態」パネルを置き、制作途中・完成版・完成済み没譜面・追記受付を同じ3列構造で表示する。初回の完成版radio、追記時の完成済み没譜面radio、未完成時の追記受付には実際のdisabled属性、`aria-disabled`、状態バッジ、常時表示の理由文を付ける。追記時の制作途中radioと完成版radioはどちらもenabledとする。

初回没譜面を初めて選択した時の追記受付はOFF、追記完成版を初めて指定した時はONを初期値とする。同じフォーム内で状態を往復した場合は利用者の選択を保持し、form reset、投稿成功、追記対象変更、追記キャンセルでは破棄する。追記受付設定はlocalStorageへ保存しない。

初回・追記のFormDataはdisabled checkboxにも依存せず、最終判定した `allowAppend=true/false` を必ず明示送信する。Workerは完全一致の文字列 `true` / `false` だけを受け付ける。旧Pagesから項目が欠ける場合、初回は非没譜面ならtrue・没譜面ならfalse、追記で作る子versionはtrueへfallbackするが、上記の禁止組み合わせはfallback後も再検証する。

migration `0006_append_policy.sql` は `allow_append INTEGER NOT NULL DEFAULT 1 CHECK (allow_append IN (0, 1))` を追加し、既存の没譜面だけを0へbackfillする。既存の未完成・完成・取り下げ中・削除申請中・通常DL停止versionは1を維持する。

本番反映順はmigration、Worker、Pagesとする。migration適用後に新Workerを先行させても、旧Pagesから欠落する`allowAppend`は上記fallbackで保存できる。新Pagesは旧APIレスポンスで`allowAppend`が欠落した場合、非没譜面をtrue、没譜面をfalseとして表示する。

追記元は、対象chartに属する公開versionであり、完成版に置き換え済みの中間履歴ではなく、譜面R2ファイルが未削除で、利用可能なprogressMapを持ち、`allow_append=1`であることを必須とする。`is_rejected`、公開中の取り下げ、削除申請、通常DL停止だけでは追記を禁止しない。完成済み親への通常追記は、正規化後の新規子レイヤーに有効なrangeが1件以上ある場合だけ、完成union一致の例外を適用する。追記子の没譜面化は認めない。未完成親の無変更union判定は変更しない。

Workerはmultipart解析後かつファイルhash・BMS解析より前に親を確認し、R2保存後のD1 INSERTでも同じ条件を再確認する。最終確認で失敗した場合は子versionを作らず、保存済みR2 objectを既存cleanup処理で削除する。条件付きINSERTが0件となった後の再検証で具体的な親エラーが判明した場合はその既存分類を返し、すべて通過した場合だけ409 `PARENT_APPEND_CONFLICT` として再読込を案内する。この競合コードは利用者入力起因の投稿失敗レート制限へ含めない。旧Workerが記録した `INVALID_REJECTED_FLAG_FOR_FOLLOWUP` と `REJECTED_CHART_CANNOT_BE_EXTENDED` はrolling window互換のため集計対象へ残すが、新APIからは返さない。

一覧では `allowAppend=false` のversion情報側に `追記受付停止` バッジと読み上げ可能な理由を置き、操作列は `DL / 追記停止 / …` の短い横並びにする。progressMap欠落、中間履歴、非表示、ファイル削除などの構造上の追記不可理由とは混同しない。投稿管理dialogには `追記受付：許可/停止` を読み取り専用で表示し、このPhaseでは投稿後の変更APIや編集UIを設けない。独立一覧 `list.html` には追記受付表示やフィルターを追加しない。

## progress_map_json

標準化ブロック単位の進捗塗り情報を保存するJSON文字列。

```json
{
  "schemaVersion": 2,
  "blockMode": "standardized_measure",
  "targetBlockCount": 142,
  "blocks": [
    {
      "index": 0,
      "startMeasure": 4,
      "endMeasure": 7,
      "startPosition": 4,
      "endPosition": 5,
      "startTimeSec": 0,
      "endTimeSec": 2.1,
      "playNotes": 20
    }
  ],
  "layers": [
    {
      "versionId": "version_xxx",
      "color": "#2E8B57",
      "kind": "initial",
      "ranges": [[0, 10], [20, 30]]
    },
    {
      "versionId": "pending",
      "color": "#E39D3C",
      "kind": "followup",
      "ranges": [[31, 40]]
    }
  ],
  "progress": 29
}
```

仕様:

- `schemaVersion=2` とする。
- `blockMode=standardized_measure` とする。
- `blocks` は下段の標準化ブロックと1対1対応する。
- `blocks` は曲終端基準の表示範囲まで作る。
- `startPosition/endPosition`は小節長を累積した音楽位置で、1ブロック幅は原則1.0、終端blockだけ曲終端で切る。旧保存値ではNULLを許容する。
- `ranges` は連続したブロックindexを `[startIndex, endIndex]` で圧縮して持つ。
- progressは全layerのunion / `targetBlockCount` で算出する。
- 重複して塗られたブロックは1回だけ数える。
- 初回投稿では1layerでよい。
- 追記投稿では親versionまでのlayerを維持し、今回追記分を最後のlayerとして保存する。
- Workerは追記投稿保存時、最後のlayerの `versionId` を今回作成したversion IDへ置き換える。
- 完成版の追記だけは、今回の手動`followup`と完成時自動補完`completion_fill`の2layerを末尾へ保存し、両方の`versionId`を今回version IDとする。自動補完rangesは親・今回手動のunionに含まれないブロックだけとし、重複させない。
- 追記投稿では、未完成の親versionについて通常の`followup` layerでunionが同じ塗り範囲のままなら `PROGRESS_MAP_UNCHANGED` で拒否する。完成済みの親versionへの通常子も新しい子layerが1区間以上必要とする。明示的な`completion_fill`は自動全塗りを表すため、選択前の手動rangesが0件でも受け付ける。

layerの `kind` 候補:

- `initial`
- `followup`
- `completion_fill`
- `rejected_auto_fill`

色の反映順はlayer配列の単純な後勝ちではなく、意味上の優先順位を使用する。`followup`の手動塗りを最優先、親versionまでの`initial`／`followup`を次点、`completion_fill`を最低優先とする。同じ優先度では後のlayerを優先する。これにより親で塗られたブロックも今回の手動色へ変更でき、完成指定は親にも今回手動にも含まれない箇所だけを補完する。`rejected_auto_fill`は没譜面の全体表現として最優先とする。

## progressImage PNG

`progressMap` が正データで、`progressImage` は表示・履歴確認用の派生データとする。

- フロント側で `progressMap` からCanvas描画し、PNG Blobを生成する。
- 初回投稿と追記投稿の `FormData` に `progressImage` として添付する。
- MIMEは `image/png`、filenameは `progress.png` とする。
- 進捗PNG生成に失敗した場合は投稿を止めず、`console.warn` に処理段階名付きで警告を残し、`progressImage` なしで投稿を継続してよい。
- Worker側では `progressImage` がある場合のみ検証・保存する。
- `progressImage` は任意項目であり、未送信の場合も投稿は成功してよい。
- PNGの表示終端は `progressMap.blocks` と同じ曲終端基準にする。
- 公開投稿フォームには手動PNGプレビューやダウンロードUIを表示しない。送信用PNGは投稿時に従来どおり生成する。

Worker側検証:

- MIMEが `image/png` であること。
- 空ファイルではないこと。
- サイズは1MB以下であること。

R2保存:

```text
charts/{chartId}/versions/{versionId}/progress/progress.png
```

DB保存:

- `versions.progress_image_key`
- `versions.progress_image_mime`
- `versions.progress_image_size`
- `versions.progress_image_sha256`
- `versions.progress_image_created_at`

譜面ファイル本体と進捗画像は別R2 objectとして扱う。将来、DL不可から30日経過した譜面ファイル本体を削除しても、進捗画像は履歴確認用として残す。

`GET /api/charts` は進捗画像が保存済みの場合に `progressImage` objectを返す。`GET /api/progress-images/:versionId` はR2からPNG本体を返す。

### 一覧サムネイル

一覧サムネイルは、表示中の一覧で比較しやすいように `progressMap` からブラウザ側で再描画する。

表示優先順位:

1. `version.progressMap` が有効な場合は、`progressMap.blocks` と `progressMap.layers` から一覧専用サムネイルを生成する。
2. `progressMap` がない、または不正な場合に限り、`version.progressImage.url` があれば保存済みR2 PNGを `img` fallbackとして表示する。
3. R2 PNGの読み込みに失敗した場合も、同じversionの `progressMap` が使えるなら再描画サムネイルへfallbackする。
4. `progressImage.url` も `progressMap` もない場合は、サムネイルなしの控えめな空表示にする。

一覧専用サムネイルでは以下の意味に固定する。

- 棒の高さ = ノーツ密度。
- 棒の色 = そのblockを最後に塗ったlayer/投稿者。
- 未着手 = 薄い緑または薄いミント。
- 初回投稿layerと初回没譜面の自動全塗り = 緑系。
- 追記layer 1 = オレンジ系。
- 追記layer 2 = 青系。
- 追記layer 3 = 赤系。
- 追記layer 4 = 紫系。
- 以降の追記layerはパレットを循環する。

密度は色の濃淡ではなく棒の高さで表す。低密度区間や0ノーツ区間も存在が分かるよう、未着手0ノーツblockは2〜3px程度の薄色バー、塗り済み0ノーツblockは4px程度の色付きバーとして描画する。未着手色は `#CFE3DC`、未着手レールは `#D8E8E2` を基準にし、背景へ溶けない範囲で塗り済み色より弱く見せる。

上段密度バーと下段貢献者レールは同じplot領域を使う。DOM一覧では同じgrid列数、gap、paddingを共有し、Canvas PNGでは `plotX`, `plotWidth`, `blockWidth`, `gap`, `xForBlock(index)` を共通計算して、先頭・中央・末尾blockのX座標が上下で一致するようにする。8ブロック区切り線も同じ `xForBlock` 系の座標を使う。

新規生成PNGは一覧サムネイルと同じ未着手色、最低高さ、上段/下段の位置合わせルールに寄せる。既存R2 PNGは自動再生成しない。

サムネイル下の補助表示は進捗率を繰り返さず、`32/81 blocks · 3 users` のように作成済みblock数と参加者数を表示する。進捗率は一覧の進捗列チップで表示する。

hover tooltipでは以下を確認できるようにする。

- 進捗率
- 作成済みblock数 / 総block数
- 参加者数
- 色と投稿者/追記者の対応
- 未着手block数

色と投稿者の対応は、同じchart内の `versions` から `progressMap.layers[].versionId` と `version.id` を照合し、`version.author` を使う。authorが引けない場合は `初回`, `追記1`, `追記2`, `layer n` などにfallbackする。

密度スケールは、現在読み込んでいる一覧内の全 `progressMap.blocks` から正の密度値を集め、95パーセンタイル相当を共通 `densityScale` として使う。高さ計算は `sqrt(density / densityScale)` を基本とし、極端な高密度譜面だけ頭打ちにする。`blockDurationSec` が取れない場合は `playNotes` のみを密度値として扱う。将来はサイト全体または難易度帯別の固定スケールを検討する。

MVPではサムネイルクリックによる拡大表示は実装しない。将来、`progressImage.url` またはCanvas再描画結果をモーダルで拡大表示し、layer凡例や詳細ブロック情報を確認できる導線を検討する。

`progressImage.url` は `/api/progress-images/:versionId` のような相対URLで返るため、R2 PNG fallback時はGitHub Pages側で `API_BASE_URL` と結合して表示する。MVPではcache bustingは行わない。将来、同じversionIdの画像を再生成する場合はquery付与などを検討する。

## 分岐version管理

単線version管理ではなく、分岐ツリー型version管理にする。

`versions` は以下を持つ。

- `parent_version_id`: 親version。rootだけNULL、それ以外は必須。
- `version_number`: 整数。APIの `displayVersion` 生成や内部管理に使う。
- `branch_label`: 同じ親からの分岐識別子。
- `branch_path`: ツリー表示、ページング、並び順に使う内部パス。

追記投稿では以下で分岐を生成する。

- `version_number = parent.version_number + 1`
- 同じ親を持つ既存子version数を数え、0件目を `a`、1件目を `b`、以降 `c`...`z`、`aa`... とする。
- `branch_path = parent.branch_path + '/' + branch_label` とする。

## 完成した子versionと親versionの利用可否

追記投稿で子versionのprogressが100になっても、親versionの公開、DL、追記受付は自動では変更しない。親versionは別の分岐を作れる追記元として残し、親自身に設定された `allow_append=0`、管理者ブロック、取り下げ、削除、非表示、ファイル削除などの制限だけを適用する。

新規の完成追記では、祖先へ `download_block_reason='superseded_by_completed_descendant'` や `collapsed_reason='superseded_by_completed_descendant'` を書き込まない。過去にこの理由が保存された行はD1履歴を保持したまま、公開一覧・詳細・独立version一覧・lifecycle・file API・難易度表でDL制限および折り畳みとして扱わない。管理者が版状態を補正した場合は、同じchart内のこの旧理由だけを解除し、`admin_blocked`、`delete_requested`、`withdrawn`など他理由の制限は変更しない。

## 投稿一覧

投稿一覧では、song単位で曲名とアーティストを表示し、その下にchart単位の差分を表示する。version行では曲名・アーティスト・サブタイトル・サブアーティストを繰り返さない。

各version行には以下を表示する。

- 表示専用の版ラベル。rootは `BASE`、子孫は `1`, `1-1`, `1-2`, `1-2-1` のように `branchPath` から数字パスとして生成する。
- 親version表示。rootは `起点`、子versionは `from BASE`, `from 1`, `from 1-2` のように表示する。
- 重要状態バッジ。通常表示は `完成`, `没譜面`, `DL不可`, `削除申請中`, 管理非表示系に限定する。
- 想定難易度
- 差分作者
- 進捗度
- `progressMap` がある場合は、一覧内共通densityScaleを使った密度・担当layer色つき進捗サムネイル
- `progressMap` がない、または再描画できない場合は `progressImage.url` の保存済みR2 PNG fallback
- コメントの短い表示
- DLボタンまたはDL不可ボタン
- 追記投稿ボタン

### トップの最近の投稿

- トップページは全件探索用の検索・フィルターを持たず、`GET /api/charts?page=1&pageSize=10`で`charts.updated_at DESC, charts.id ASC`順の最近10chartを詳細カード表示する。
- 一覧下部の操作領域は常時表示し、`さらに10件読み込む`, `読み込み中…`, `すべて表示しました`, `再試行`を状態に応じて切り替える。追加取得失敗時は表示済みカードを残す。
- 追加取得はchart IDで重複排除し、AbortControllerと世代番号で古い応答を無視する。
- 追加取得後は、直前までのカードと今回追加した先頭カードの間に、文字を伴わない細線と小さなひし形を表示する。次の追加取得時は以前の境界を外し、最新の追加境界だけを残す。
- 詳細表示中は`excludeChartId`で選択中chartをAPIの一覧とCOUNTから除外し、各ページを10chartのまま維持する。選択中カードと最近一覧に同じchart/version DOMを重複させない。
- chartカード内の版ツリー、進捗サムネイル、miniView、DL、追記、お気に入り、管理操作、コメントは維持する。選択中カードも`#list`の共通イベント委譲と描画後mountを使用する。
- 各chartの最新公開version投稿日時を基準に、D1の`serverTime`との差が1時間未満、1〜23時間、1〜7日の場合だけ相対時刻を表示する。8日以上、未来日時、不正日時は表示しない。タブ再表示時に更新し、頻繁なtimer更新は行わない。

### version別差分名

- `charts.chart_name` / `charts.normalized_chart_name` は初回投稿時の起点差分名であり、追記では変更しない。
- `versions.chart_name` / `versions.normalized_chart_name` は各versionの差分名snapshotとする。新規BASEには起点名を同時保存する。
- migration `0005_version_chart_name.sql` は既存versionへ所属chartの差分名と正規化名をbackfillする。移行途中のNULL行は`COALESCE(version, chart)`で読み取る。
- 追記名は、空でない有効な送信値、親version名、chart起点名の順で決定する。旧Pagesが`chartName`を送らない場合も親名を継承できる。
- 差分名は前後空白を除去し、100 Unicode code point以内とする。検索値は投稿時と同じNFKC・小文字化を使う。
- トップのchart見出しは起点差分名を維持する。各version行は数字パス版ラベルの近くへそのversion自身の差分名を1行で表示する。
- 独立一覧、version検索、お気に入りsnapshot、RC★/RC★★の`name_diff`と`bms_wip_chart_name`は対象version自身の差分名を使う。
- version別差分名に一意制約は設けない。同名の複数versionを許可し、versionIdと数字パス版ラベルで区別する。

### chart検索API

- `GET /api/charts`の`q`は、曲名、サブタイトル、アーティスト、サブアーティスト、公開中version自身の差分名、公開中version作者を部分一致検索する。
- 検索に一致したversionだけへ絞らず、該当chartの全公開versionを返して数字パス版ラベルと祖先ツリーを維持する。
- 検索語は前後空白を除去し、最大100文字とする。曲情報と各versionの差分名は投稿時と同じNFKC・小文字化済み値を使う。
- `%`, `_`, `\\`はLIKE検索の制御文字ではなく通常文字として扱う。
- APIはchart件数の`total`と`hasNext`を返す。一覧取得とCOUNTは同じ公開条件・検索条件を使う。
- トップの詳細カード一覧にあるお気に入り表示は、取得済みchartへ従来どおり適用する。独立投稿一覧 `list.html` の「お気に入りのみ」は `POST /api/versions/query` を使い、未取得ページを含むlocalStorage上の公開versionをversion単位で取得する。

### 独立投稿一覧

`list.html` は大量の公開版を簡潔に確認するページとし、トップの詳細カード一覧とは別のversion単位APIを使用する。

- `GET /api/versions` は公開versionを1件ずつ返す。`charts.is_hidden=0`, `versions.is_hidden=0`を共通条件とし、子が完成した親versionも返す。
- 一覧の通常行は日付、タイトル、難易度、作者、コメント、進捗、リンクの7列とする。曲名の下に `[対象version自身の差分名] / 数字パス版ラベル` を表示する。タイトルを主列、進捗を64px固定列、リンクを180px固定列として扱い、「曲」「DL」「コメント」と件数を行内へ収める。
- コメントは`versions.comment`をtrimし、連続空白を1個へ畳んだ80 Unicode code pointまでの`commentPreview`だけを返す。80文字超過時だけ`…`を付け、全文・HTML・リンク化は一覧で扱わない。
- `withdrawn`, `deleteRequested`, `downloadBlocked` は公開状態なら小さい状態ラベルを表示する。管理非表示versionは表示しない。子が完成した親versionは通常の公開versionとして表示する。
- 検索対象は曲名、サブタイトル、アーティスト、サブアーティスト、対象version自身の差分名、そのversionの作者とする。
- 並び順は `new`（version投稿日時順）と `updated`（chart更新日時を優先し、その中でversion投稿日時順）を提供する。
- 状態は `all`, `incomplete`, `complete`, `rejected`, `finished`, `no_completed_tree` を提供する。未完成・完成は非没譜面だけを対象とし、`finished`は完成版と没譜面の和集合を返す。`no_completed_tree`は公開中の起点版だけを候補とし、`parent_version_id`を再帰的に辿った起点版自身を含む公開ツリー内に通常の完成版が1件もないものを返す。子がない制作途中の起点版も対象とし、非公開版・削除処理中以降の版・完成済み没譜面は完成版として数えない。
- 画面の主要状態は「すべて」「完成済み」「制作途中（すべて）」「完成版のない譜面」の順に表示し、完成済みの内訳として「完成＋没譜面」「通常完成」「没譜面」を維持する。
- 状態と並び順はネイティブradioのフィルターパネルで選択し、変更時に即再取得する。
- 期間は`dateFrom`, `dateTo`の片側または両側指定とし、適用操作まで一覧へ反映しない。`sort=new`ではversion投稿日時、`sort=updated`ではchart更新日時を固定JST（UTC+9）の開始含む・翌日開始未満で絞る。
- 今日・今週・今月・今年のショートカットはAPIの`serverTime`をJSTへ変換して算出し、端末時計や端末timezoneを基準にしない。
- `POST /api/versions/query` はlocalStorageのversion IDを最大200件受け取り、公開状態を再検証してお気に入りを完全にページングする。見つからないIDは自動削除せず件数だけ返す。
- NEWはchartの初回公開日時から168時間以内とし、Worker/D1の時刻で判定する。追記ではNEWへ戻さない。
- 各versionの投稿日時とAPIの`serverTime`との差が1時間未満、1〜23時間、1〜7日の場合、日付セルへ相対時刻を表示する。8日以上、未来日時、不正日時は表示せず、NEWとは色と役割を分ける。
- 1ページ20versionのページ番号方式とし、`q`, `sort`, `status`, `favorites`, `dateFrom`, `dateTo`, `page` をURLへ保持する。条件変更は1ページ目へ戻す。
- 戻る・進むではURL条件を復元して再取得し、通信中の古い応答はAbortControllerと世代番号で無視する。
- ページ取得失敗時は直前の行を消さず、失敗表示と再試行導線を出す。
- タイトルは`index.html?chartId=<chartId>&versionId=<versionId>#list`へリンクし、同名曲や同一chart内の別versionを曖昧な検索に頼らず特定する。
- トップは`GET /api/charts/:chartId`で対象chartを取得し、「選択中の投稿」として既存詳細カードを表示する。その下には`excludeChartId`で選択chartを除いた最近の30chartを表示し、30件ずつ追加取得できる。
- 詳細APIは公開chartと公開versionだけを返す。`is_hidden=1`のchart/versionは返さず、子が完成した親versionは通常のツリー要素として含める。旧completion由来の折り畳み情報は公開payloadで無効化する。
- 指定versionは子孫の完成状態にかかわらず通常の行として選択・focusできるようにする。
- 描画後の共通mountと折り畳み処理を待って対象行を再取得し、中央へスクロールしてfocusする。`prefers-reduced-motion: reduce`では即時スクロールとし、対象行はレイアウトを動かさない枠と「選択中」表示で4秒間強調する。
- chartが見つからない場合、chart内に指定versionがない場合、API失敗を区別して案内する。API失敗時は再試行でき、不正な片側パラメータや長すぎるIDでも通常一覧を壊さない。
- 初回投稿・追記投稿の成功後はレスポンスの`chartId`/`versionId`を使い、フォームとローカルminiViewをresetし、保存対象の作者・管理パスワードを復元して未送信判定を解除する。Turnstileをresetしてフォームを閉じた後、`history.replaceState`で詳細URLへ更新し、同じ詳細コントローラーで取得・履歴展開・focus・一時強調する。
- 投稿API成功後の詳細再取得に失敗しても投稿成功は取り消さず、再試行導線を表示して二重投稿を防ぐ。
- 選択中カードの取り消し・削除申請後は、管理APIの成功と表示再取得の成否を分離する。対象versionが非公開になった場合はカードを残さず状態文を表示し、最近一覧も再取得する。
- OFFSET方式は維持する。件数増加時のcursorページングは後続フェーズとする。

### お気に入り★

投稿一覧の各version行では、版ラベル右側にお気に入り用の★buttonを表示する。

仕様:

- お気に入りの単位は `versionId` とする。
- お気に入り状態はサーバーには保存せず、ブラウザごとの `localStorage` に保存する。
- localStorage keyは `bms-wip-charts:favorites:v1` とする。
- 保存形式はversionIdをkeyにしたmap形式とし、判定はversionIdの存在で行う。
- `chartId`, `songTitle`, 対象version自身の`chartName`, `versionLabel`, `branchPath`, `favoritedAt` は表示補助用snapshotとして保存してよい。旧snapshotに`chartName`がない場合もversionId判定を継続する。
- localStorageが壊れている、またはJSON parseに失敗した場合は空扱いにし、一覧全体を壊さない。
- APIレスポンスに存在しないfavoriteはMVPでは表示上無視し、自動削除しない。
- `completed`, `downloadBlocked`, `collapsedByCompletion`, `isRejected` のversionもお気に入り可とする。
- `isHidden=true` のversionは一覧に表示されないため、お気に入りUIも表示しない。

お気に入りのみトグル:

- 投稿一覧上部に `★ お気に入りのみ` トグルを表示する。
- OFF時は通常一覧を表示する。
- ON時は、お気に入りversionとその祖先versionだけを表示する。
- お気に入りversionを含むchartだけを表示し、祖先を残すことでツリー文脈を維持する。
- 中間履歴内のversionがお気に入りの場合、フィルタON時はそのversionが見えるようにし、通常表示時の中間履歴折り畳み挙動は維持する。
- 検索中も、取得済み検索結果に対してお気に入りversionと祖先versionを絞り込む。
- 未取得ページのお気に入りを全件対象にするには、localStorageのchart snapshotを使った追加取得方式を別フェーズで検討する。
- 将来アカウント機能ができた場合は、サーバー保存や端末間同期を検討する。

## 投稿者による取り消し・削除

投稿一覧の各version行から、投稿時の管理パスワードを使って操作する。UIでは「取り消し」と表示し、既存APIルートと内部ログactionは `withdraw` / `withdraw_version` を維持する。

24時間ルール:

- 判定基準は `versions.created_at` とし、WorkerがD1上で `created_at >= datetime('now', '-24 hours')` を評価する。
- `visibleChildVersionCount`は`parent_version_id`が一致し、`COALESCE(is_hidden, 0)=0`の直接子数とする。即時非表示可否はこの値で判定する。
- `totalChildVersionCount`は`parent_version_id`が一致する全直接子数とし、非表示versionも含めて監査・参考表示に使う。
- 削除申請中、取り消し済み、DL不可、没譜面、中間履歴でも公開中なら`visibleChildVersionCount`へ含める。24時間以内即時非表示済み、管理承認済みなど`is_hidden=1`の子は除外する。
- 一覧の24時間表示は参考情報であり、最終結果はAPI実行時の再判定と `outcome` を正とする。

取り消し:

- 24時間以内かつ公開中の直接子なし: `outcome='immediate_hidden'`。`is_hidden=1`, `hidden_reason='canceled_within_24h'`, `hidden_at`, `withdrawn_at`, `download_blocked=1`を設定する。
- 24時間以内で公開中の直接子あり: `outcome='download_blocked'`。一覧には残し、DLを停止する。
- 24時間経過後: `outcome='download_blocked'`。一覧には残し、DLを停止する。
- 既存の `download_block_reason` は上書きせず、未設定の場合だけ `withdrawn` を使う。

削除:

- 24時間以内かつ公開中の直接子なし: `outcome='immediate_hidden'`。`is_hidden=1`, `hidden_reason='deleted_within_24h'`, `hidden_at`, `download_blocked=1`を設定し、pending削除申請は作らない。
- 24時間以内で公開中の直接子あり、または24時間経過後: `outcome='delete_requested'`。`delete_requests`へpendingを追加し、`delete_requested_at`と`download_blocked=1`を設定する。
- API入力の `reason` は `delete_requests.message` に保存し、申請日時は `delete_requests.created_at` とする。
- 同一versionにpending申請がある場合は重複受付しない。

論理削除と操作可否:

- `immediate_hidden`は物理削除ではない。D1 versions行、R2譜面ファイル、progressImage PNGを保持し、`file_deleted_at`は設定しない。
- `download_blocked`はDL制御であり、追記不可条件ではない。
- `withdrawn_at`または`delete_requested_at`があっても追記できる。
- `is_hidden=1`は追記不可とする。`is_rejected=1`は追記不可条件ではなく、`allow_append`に従う。完成版に置換済み中間履歴など既存の明示的な追記不可条件も維持する。
- 即時非表示UPDATEは24時間条件と公開中の直接子不存在条件を再確認し、競合を検出した場合はDL停止または削除申請へ寄せる。

共通仕様:

- request bodyは `application/json` とし、`password` を必須にする。
- passwordは `PASSWORD_HASH_SECRET` と保存済みのhash versionを用いて検証する。
- password、password_hash、Secret、生IP、生UA、削除理由本文はログに出さない。
- 管理パスワードの検証はUAに依存せず、同一IPで10分以内5回、同一versionで10分以内20回の不正・検証中試行を上限とし、超過時は `RATE_LIMITED` とする。既存`post_logs`に検証中の予約行を、両制限の照会と同じINSERT文で原子的に確保してから照合する。正常な照合と旧hash失効の判定では予約を解放し、不正値は既存の`INVALID_PASSWORD`監査行へ確定する。ログ更新に失敗した予約も期限内は制限へ含め、並行試行によるすり抜けを防ぐ。migrationや追加Secretは不要。
- 成功・失敗は `post_logs` の既存action `withdraw_version` / `request_delete` に記録し、detailには `outcome`, `within24Hours`, `hasDescendants`, `visibleChildVersionCount`, `totalChildVersionCount`, ID、理由有無と文字数を残す。
- 通知、物理削除、復旧、処理済み申請の履歴検索は後続フェーズとする。

## 削除申請の管理

管理UIは公開一覧へ埋め込まず、`docs/admin.html` の専用URLとして提供する。公開一覧には管理ページへのリンクを置かず、URLを隠すこと自体は認証手段としない。

認証:

- 全管理APIで `Authorization: Bearer <ADMIN_TOKEN>` を必須にする。
- `ADMIN_TOKEN` はCloudflare secretで管理し、URL、HTML属性、console、D1ログへ出さない。
- 管理ページではトークンをページのメモリ内だけに保持し、`localStorage`へ保存しない。
- `ADMIN_TOKEN`未設定は`CONFIG_MISSING`、不一致は`ADMIN_AUTH_REQUIRED`とする。

pending一覧:

- `GET /api/admin/delete-requests?status=pending&page=1&pageSize=50` で古い申請から表示する。
- `delete_requests`, `versions`, `charts`, `songs`を結合し、申請理由、申請日時、曲・差分・版、作者、進捗、現在状態、公開中の直接子数、履歴上の全直接子数を返す。
- `password_hash`, R2 key, requester hash、secretは返さない。
- 24時間以内かつ公開中の直接子なしで即時非表示になったversionはpending申請を作らないため、この一覧には出ない。

承認:

- `POST /api/admin/delete-requests/:requestId/approve`を使い、`adminNote`は任意、1000文字以内とする。
- `status='pending'`かつ`visibleChildVersionCount=0`のversionだけ承認できる。公開中の直接子がある場合は`DELETE_REQUEST_HAS_DESCENDANTS`を返し、申請とversionを変更しない。
- `totalChildVersionCount>0`でも全直接子が`is_hidden=1`なら承認できる。
- 承認時は`delete_requests.status='approved'`, `handled_at`, `handled_by='admin'`, `admin_note`を設定する。
- versionは`is_hidden=1`, `hidden_at`, `hidden_reason='delete_request_approved'`, `download_blocked=1`, `updated_at`を設定する。
- 既に非表示のversionでは既存の`hidden_reason`を上書きせず、pending申請だけをapprovedにできる。
- 承認は論理非表示であり、R2譜面ファイル、progressImage、D1 version行を物理削除せず、`file_deleted_at`も設定しない。

却下:

- `POST /api/admin/delete-requests/:requestId/reject`を使い、`adminNote`を必須、1000文字以内とする。
- `delete_requests.status='rejected'`, `handled_at`, `handled_by='admin'`, `admin_note`を設定する。
- 同じversionに別のpending申請がなければ`delete_requested_at`を解除する。
- `download_block_reason='delete_requested'`の場合だけ削除申請由来のDL制限を解除する。`withdrawn`, `admin_blocked`, `admin_hidden`など別理由の有効な制限は保持する。旧`superseded_by_completed_descendant`は公開上のDL制限として扱わない。
- 却下時に`is_hidden`, `hidden_reason`, `withdrawn_at`を復旧しない。

監査:

- 管理者の承認・却下・競合・失敗は`post_logs`ではなく`admin_logs`へ記録する。
- actionは`approve_delete_request`または`reject_delete_request`とする。
- detailにはrequest/version/chart ID、公開中・全直接子数、前後状態、outcome/errorCode、管理メモ文字数を記録する。
- ADMIN_TOKEN、password、HASH_SECRET、生IP、生UA、申請理由本文は`admin_logs`へ記録しない。
- R2物理削除、親versionの構造保持削除、復旧、複数管理者識別は後続フェーズとする。

## 管理者によるR2 cleanup

R2-CLEANUP-01では、削除意思が確定した論理削除versionの譜面ファイルだけを、管理画面から1件ずつ整理する。D1 version行、`progressMap`、`progressImage` PNGは保持する。

cleanup対象は次の全条件を満たすversionに限定する。

- `is_hidden=1`
- `download_blocked=1`
- `file_deleted_at IS NULL`
- `hidden_at IS NOT NULL`
- `hidden_at`から30日以上経過
- `hidden_reason IN ('delete_request_approved', 'deleted_within_24h')`

`is_hidden=1`だけではcleanup対象にしない。公開中のDL不可version、pending削除申請、`canceled_within_24h`、`admin_hidden`、`hidden_at IS NULL`は対象外とする。保持期間はブラウザではなくWorker/D1で再判定し、`created_at`や`download_blocked_at`へfallbackしない。

削除対象は`versions.r2_key`が指す譜面R2 objectのみとする。`versions.progress_image_key`が指すPNGは削除しない。R2 objectを削除した、またはobject不在を確認した後に次を更新する。

- `file_deleted_at=CURRENT_TIMESTAMP`
- 通常削除は`file_delete_reason='r2_cleanup_deleted'`
- object不在またはR2 key欠落のD1修復は`file_delete_reason='r2_object_missing_during_cleanup'`
- `updated_at=CURRENT_TIMESTAMP`

R2削除失敗時は`file_deleted_at`を設定しない。R2削除後にD1更新が失敗した場合、次回実行でobject不在を検出してD1を修復する。`file_deleted_at IS NOT NULL`なのにobjectが存在する逆方向の不整合は、このMVPでは自動削除しない。

手動cleanupは`ADMIN_TOKEN`認証後の管理画面から1件ずつ実行し、確認文字列`DELETE_R2_FILE`を要求する。実行結果は`admin_logs`へ記録するが、ADMIN_TOKEN、secret、生IP、生UA、raw R2 keyは記録しない。

同じ対象条件と削除処理を使うCron cleanupを毎日JST 03:00（UTC 18:00、`0 18 * * *`）に実行する。1回最大20件を`hidden_at`昇順、同時刻はversion ID昇順で取得し、1件ずつ逐次処理する。候補取得後も各versionを削除直前にD1から再取得し、状態が変わっていた場合はR2を削除せず`skipped_state_changed`として記録する。候補取得自体に失敗した場合はR2操作を開始しない。

R2 objectが既に存在しない場合は、対象条件を再確認した上で`file_delete_reason='r2_object_missing_during_cleanup'`としてD1を修復する。手動処理とCronが競合して条件付きUPDATEが0件になった場合は、再取得後に`file_deleted_at`設定済みなら`concurrent_completed`として扱う。Cron由来の個別ログには`trigger='cron'`と`runId`を含め、実行全体も`admin_logs.action='r2_cleanup_cron_run'`で集計記録する。

R2削除とD1更新は完全なトランザクションではない。R2削除後にD1更新が失敗した場合は、次回実行でobject不在を検出して修復する。R2削除失敗時はD1を更新せず翌日の候補に残す。D1のversion/chart/song行、progressImage、一括物理削除は対象外とし、既存の手動cleanupも維持する。

## 自動削除準備

将来、Cloudflare Workers Cron Triggerで1日1回程度、DL不可から30日経過したversionのR2譜面ファイルを整理する。

MVPの自動削除対象reason候補:

- `withdrawn`
- `admin_blocked`
- `admin_hidden`

`delete_requested` と旧 `superseded_by_completed_descendant` はMVPでは自動削除対象に含めない。

自動削除時はD1行を物理削除せず、`is_hidden=1` と `hidden_reason='auto_deleted_after_download_block'` にし、`file_deleted_at` と `file_delete_reason` を保存する。進捗画像は履歴確認用として残す。

## BAN-01 投稿制限

BANは、ログインなし投稿サイトで管理者が有害な初回投稿・追記投稿を明示的に制限するために使う。閲覧、DL、取り消し、削除申請、管理操作、管理承認・却下、R2 cleanupはBAN対象外とし、投稿者が自分の投稿を整理する経路は塞がない。

MVPで管理画面から作成できる対象は次の2種類とする。

- `ip_hash`: 投稿リクエスト元のIP markerを`HASH_SECRET`でハッシュ化した値。共有回線を巻き込む可能性があるため、管理画面に注意を表示する。
- `file_sha256`: 同一内容の譜面ファイルの再投稿を止める補助対象。

`ua_hash`は既存BANデータとの照合互換だけを維持し、管理画面から作成しない。IP+UA組み合わせBANは現schemaで安全に表現できないため未対応とし、IP行とUA行をAND条件の代用として作成してはならない。

IP markerは本番では`CF-Connecting-IP`を優先し、ローカル互換時だけ`X-Forwarded-For`先頭値を使う。markerが取得できない場合は`unknown`をハッシュ化して投稿ログへ残すが、そのログからIP BANは作成できない。ハッシュ規則は既存`post_logs`と共通化し、`hashWithSecret("ip:" + marker, HASH_SECRET)`および`hashWithSecret("ua:" + marker, HASH_SECRET)`を使う。`HASH_SECRET`未設定時やBAN照合DB障害時は投稿を安全側で拒否する。`HASH_SECRET`を変更すると既存`post_logs`と`bans`の照合が継続できなくなるため、運用中は固定する。

初回・追記投稿では、multipart解析より前に`ip_hash`を照合する。既存データ互換としてactiveな`ua_hash`も照合する。ファイルBANはmultipart解析とSHA-256計算後、R2保存およびD1 version作成より前に照合する。active判定は`active=1 AND disabled_at IS NULL AND (expired_at IS NULL OR expired_at > CURRENT_TIMESTAMP)`とする。BAN拒否はHTTP 403 `POSTING_BLOCKED`とし、ban id/type/valueや期限など回避に使える情報を公開レスポンスへ出さない。

BAN期間は24時間、7日、30日、無期限を扱う。解除は物理削除ではなく`active=0`, `disabled_at=CURRENT_TIMESTAMP`, `updated_at=CURRENT_TIMESTAMP`で記録する。既存の同一`ban_type`/`ban_value`を再度BANした場合は、同じ行を再有効化して理由・期限を更新する。

管理画面には最近の`post_logs`とBAN一覧を独立セクションとして表示する。full hash、生IP、生UAは返さず、短縮ハッシュだけを表示する。BAN作成時は管理UIからhash値を送らず、`sourcePostLogId`を受けたWorkerがD1内のfull hashを解決する。BAN作成・解除は`admin_logs`へ`create_ban` / `lift_ban`として記録するが、full hash、生IP、生UA、`ADMIN_TOKEN`、`HASH_SECRET`はdetailへ入れない。

Rate Limitはパスワード失敗などに対する短時間制限、BANは管理者判断による明示制限として区別する。両方が適用される投稿APIではBANを先に判定し、エラーコードも`POSTING_BLOCKED`と`RATE_LIMITED`に分ける。

## POST-RATE-LIMIT-01 投稿・追記レート制限

初回投稿`POST /api/charts`と追記投稿`POST /api/charts/:chartId/versions`だけを対象とし、取り消し、削除申請、閲覧、DL、管理API、R2 cleanup、既存の管理パスワード失敗制限は対象外とする。制限キーは`ip_hash`のみとし、生IP、生UA、`ua_hash`単独、IP+UA複合値、author、chartId、versionIdは使用しない。

投稿前処理はCORS確認、request fingerprint生成、IP/UA BAN判定、投稿レート制限、progressImageを含むmultipart解析、file SHA-256 BAN、通常検証、R2保存、D1保存の順とする。fingerprintはpre-multipart BAN判定とレート制限の間で共有し、BANを常に先に判定する。

accepted上限:

| action | 10分 | 1時間 | 24時間 |
| --- | ---: | ---: | ---: |
| `create_chart` | 3 | 10 | 30 |
| `append_version` | 5 | 20 | 60 |

client起因rejectedは初回・追記を合算し、10分10件、1時間30件を上限とする。client起因判定はコード内の固定allowlistに限定し、`POSTING_BLOCKED`, `POST_RATE_LIMITED`, `BAN_CHECK_FAILED`, `POST_RATE_LIMIT_CHECK_FAILED`およびD1/R2/config/Worker起因エラーは数えない。レート制限拒否はHTTP 429 `POST_RATE_LIMITED`とし、`Retry-After`ヘッダーと本文`retryAfterSeconds`へ同じ値を返す。複数ルール違反時は各時間窓の最古ログから残り秒数を求め、最大値を採用する。

集計には既存`post_logs`と`idx_post_logs_ip_hash_created_at`を使い、schema、migration、index、専用カウンターテーブルは追加しない。`POST_RATE_LIMITED`拒否はbest effortで既存action、`result='rejected'`、`file_sha256=NULL`として記録する。detailにはpre-multipart stage、代表rule、window、limit、count、errorCodeだけを入れ、生IP、生UA、hashは重複保存しない。

IP marker不明時は`localhost`, `127.0.0.1`, `[::1]`等のローカル開発環境ではレート制限をスキップする。その他では共通`unknown`バケットへ集約せず、HTTP 503 `POST_RATE_LIMIT_CHECK_FAILED`でfail closedとする。D1集計も原子的な予約処理ではないため、完全同時リクエストが少数すり抜ける可能性がある。また、共有回線では複数利用者を同じ制限へ巻き込む可能性がある。

管理画面へ専用UIや手動解除を追加しない。既存post_logs一覧で`POST_RATE_LIMITED`を確認し、時間経過で自動解除する。

## API仕様

既存API:

- `GET /api/health`
- `GET /api/charts`
- `POST /api/charts`
- `POST /api/charts/:chartId/versions`
- `GET /api/files/:fileId`
- `GET /api/progress-images/:versionId`
- `GET /api/admin/delete-requests`
- `POST /api/admin/delete-requests/:requestId/approve`
- `POST /api/admin/delete-requests/:requestId/reject`
- `GET /api/admin/r2-cleanup-candidates`
- `POST /api/admin/r2-cleanup/:versionId/delete-file`
- `GET /api/admin/post-logs`
- `POST /api/admin/bans`
- `GET /api/admin/bans`
- `POST /api/admin/bans/:banId/lift`
- `POST /api/admin/hide-version`

APIエラーは必ず JSON で `code`, `message`, `detail` を返す。

主な進捗画像エラー:

| code | message |
| --- | --- |
| `INVALID_PROGRESS_IMAGE` | 進捗画像が不正です。 |
| `PROGRESS_IMAGE_TOO_LARGE` | 進捗画像のサイズが上限を超えています。 |
| `PROGRESS_IMAGE_UPLOAD_FAILED` | 進捗画像の保存に失敗しました。 |
| `PROGRESS_IMAGE_NOT_FOUND` | 進捗画像が見つかりません。 |
| `PROGRESS_IMAGE_UNAVAILABLE` | この進捗画像は表示できません。 |
| `PROGRESS_IMAGE_R2_NOT_FOUND` | 進捗画像ファイルが見つかりません。 |

ログ方針:

- エラーは握りつぶさない。
- `console.error` には処理段階名を含める。
- 秘密情報、APIキー、トークン、生IP、生UA、生パスワードはログに出力しない。

## ZIP-SAFETY-01 ZIP投稿安全検査

ZIP投稿は、外側の5MiB制限とSHA-256 BAN・重複判定を通過した後、R2保存前に`@zip.js/zip.js`で中央ディレクトリを検査する。ZIPはファイルシステムへ展開せず、内部ファイルもR2へ個別保存しない。検査通過後の生ZIPだけを従来どおり1オブジェクトとして保存する。既に保存済みのZIPはこのフェーズでは再検査しない。

- ZIP内の`.bms` / `.bme` / `.bml`はちょうど1件とし、その譜面だけを2MiB上限・CRC32確認付きでストリーム展開する。内容解析、メタデータ取得、進捗マップ生成は後続フェーズとする。
- 許可する補助ファイルは画像`.png/.jpg/.jpeg/.gif/.bmp/.webp`とテキスト`.txt/.md/.json/.ini/.cfg/.csv/.xml/.def`に限定する。
- 音声、別アーカイブ、実行・スクリプトなどallowlist外の形式、暗号化、分割ZIP、Zip64、Store/Deflate以外、危険なパス、シンボリックリンク・特殊ファイル、正規化後の重複パスを拒否する。
- パスはNFKC正規化後に区切りを`/`へ統一し、安全性・重複を判定する。音声判定は小文字化した最終拡張子だけを使い、`voice.wav.txt`のように途中に音声拡張子を含むだけの名前は拒否しない。
- 上限は全エントリ160、通常ファイル128、申告展開後合計16MiB、1ファイル4MiB、譜面2MiB、ディレクトリ深度8、パス長240文字、個別圧縮率100倍、全体圧縮率50倍とする。個別圧縮率は1MiB以上、全体圧縮率は2MiB以上で適用する。
- 利用者起因の拒否はHTTP 400の`ZIP_*`とし、`post_logs.detail`にはstage、errorCode、エントリ数、申告展開後合計、譜面件数だけを保存する。予期しない検査障害はHTTP 503 `ZIP_INSPECTION_FAILED`とし、投稿失敗レート制限には数えない。
- 補助ファイルは中央ディレクトリとローカルエントリ範囲を検査するが、内容の完全展開・マジックバイト検査は行わない。拡張子を偽装した音声内容や補助画像自体のCRC完全検査は後続課題とする。

## ZIP-BMS-ANALYSIS-01 ZIP内譜面解析

- ZIP安全検査でCRC確認付き展開した唯一のBMS/BME/BMLバイト列を、そのままWorker解析へ渡す。同じZIPを解析目的で再展開しない。
- 単体BMSとZIP内譜面は共通のメタデータ・MD5・ノーツ・小節・標準ブロック解析を使う。`versions.md5`は内部譜面、`file_sha256`は外側ZIP全体のhashとする。
- Workerが標準ブロックを再生成し、クライアント送信のblock数、小節範囲、時刻、playNotesと照合する。保存時の`progressMap.blocks`はWorker生成値へ置き換え、クライアントからはlayerの塗り範囲を採用する。
- ZIP追記では親progressMapと新しい内部譜面のブロック格子を照合する。格子不一致は自動変換せず拒否する。
- PagesはZIP選択時だけローカル配置したzip.jsを遅延読込し、最大2MiBの内部譜面1件を既存メタデータ・進捗マップUIへ渡す。ブラウザ解析は入力補助であり、保存判定には使わない。
- メタデータ解析失敗はフォーム値へfallbackする。BMS解析失敗はprogressMapなしならwarning、progressMapありなら検証不能として拒否する。標準ブロックはWorker/Pagesとも最大5000件とする。
- R2には外側ZIPだけを保存し、内部譜面名・内部ファイルは永続保存しない。既存ZIPの自動再解析は行わない。

## DIFFICULTY-TABLE-01 完成差分・没譜面フィード

完成差分と没譜面は一般的なBMS難易度表形式で、次の2表へ統合して公開する。

- `rc-star`: 表示名`リサイクルセンター RC★`、symbol `RC★`、level order `0`～`20`、`他`
- `rc-double-star`: 表示名`リサイクルセンター RC★★`、symbol `RC★★`、level order `1`～`7`

各表は取込用HTML、header JSON、data JSONを提供する。dataはページングせず配列を返し、空の場合もHTTP 200の空配列とする。

難易度分類では保存済み`level`を信用せず、`difficulty`をNFKC正規化して前後空白を除去し、整数表記だけを再解析する。`sl`と`st`は大文字小文字を区別しない。末尾の `?`（全角 `？` を含む）1個は分類時に除くため、`st9?` はRC★★5に掲載する。HTMLの元難易度表示とJSONの `bms_wip_original_difficulty` には `?` を残す。

RC★変換:

- `★0`～`★20`: 数値をそのまま使用
- `sl0, sl1, sl2, sl3, sl4, sl5, sl6, sl7, sl8, sl9, sl10, sl11, sl12`: `0, 1, 3, 5, 6, 8, 10, 12, 14, 15, 17, 18, 19`へ変換
- `st0`: `20`
- 空でない未認識表記、小数、範囲外表記: `他`
- 空またはNULLのdifficulty: 掲載しない

RC★★変換:

- `★21`～`★25`: `1`～`5`
- `★★1`～`★★7`: `1`～`7`
- `st1`～`st3`: 数値をそのまま使用
- `st4`～`st6`: `4`
- `st7`～`st9`: `5`
- `st10`～`st12`: `6`
- `st13`以上: `7`

掲載対象は`progress=100`で、`completed_at IS NOT NULL`または`is_rejected=1`のどちらかを満たし、version/chart公開中、有効なDL制限なし、`file_deleted_at/withdrawn_at/delete_requested_at IS NULL`、有効な32桁MD5ありをすべて満たすversionとする。旧 `superseded_by_completed_descendant` による `download_blocked` / `collapsed_by_completion` は有効な制限に含めない。完成指定のない通常版は、進捗が100になっていても掲載しない。公開中の没譜面は`completed_at`を補完・更新せず、NULLのまま掲載する。BANは既存versionの掲載条件にしない。

同一MD5は、掲載基準日時（完成版は`completed_at`、没譜面は`created_at`）、`created_at`、version IDの降順で最初の1件だけを採用する。この重複排除は2表への分類前に行い、同一MD5が両方へ載らないようにする。異なるMD5の完成分岐と没譜面はそれぞれ掲載してよい。

標準項目は`md5`, `level`, `title`, `artist`, `url_diff`, `name_diff`とする。採用versionに有効な`origin_url`がある場合だけ、原曲配布URLを`url`として追加する。`org_md5`は出力しない。`url_diff`は既存file APIの絶対URLとし、ZIPでは内部BMSのMD5を使い、外側ZIPのSHA-256を譜面hashとして出力しない。

元difficulty、採用version自身の差分名、数字パス版ラベル、作者、完成日時、subtitle、subartistは`bms_wip_`名前空間の独自項目として保持する。没譜面の`bms_wip_completed_at`はNULLを維持する。差分名がNULLの既存versionだけ起点差分名へfallbackする。本フィードは投稿者の自己申告難易度をRC★/RC★★へ統合した完成差分・没譜面フィードであり、公式な難易度認定ではない。

公開難易度表ルートのGET/HEAD/OPTIONSだけは`Access-Control-Allow-Origin: *`とし、投稿・管理APIのOrigin制限は変更しない。headerは約1時間、dataと人間向けHTMLは約60秒キャッシュし、ETag再検証に対応する。古いdataが残っていてもDL可否は既存file APIが現在のD1/R2状態で再判定する。

## ORIGIN-URL-01 原曲配布URL

- `versions.origin_url`へ、version単位の任意snapshotとして保存する。既存versionは`NULL`のままとし、自動推測や一括補完はしない。
- 初回投稿フォームだけに`原曲配布URL（任意）`を表示する。未入力は`NULL`として保存する。
- 追記投稿ではクライアント値を受け取らず、親versionの`origin_url`を新versionへコピーする。分岐後に親の値が将来訂正されても、既存子versionのsnapshotは自動変更しない。
- URLは前後空白を除去し、絶対`http:`/`https:` URLだけを許可する。認証情報、制御文字、未エンコード空白を拒否し、fragmentを削除、queryを維持した`URL.toString()`結果を保存する。保存上限は2048文字とする。
- WorkerはURLへfetchせず、DNS、存在、リダイレクト、リンク先内容、安全性、永続性を確認しない。URL全文はconsoleや`post_logs`へ記録しない。
- `GET /api/charts`、`GET /api/versions`、`POST /api/versions/query`はversionごとに`originUrl`を返す。公開画面は有効な`http:`/`https:` URLがある版だけ、URL文字列そのものではなく「曲」リンクを表示する。
- RC★/RC★★では、MD5重複排除後に採用されたversion自身の有効な`origin_url`だけを`url`として出力する。URLなしでも掲載を継続し、`url_diff`と`md5`の既存仕様は変えない。`org_md5`は実装しない。
- 既存versionへの追加・訂正・削除、追記フォームでの編集は後続フェーズとする。

## SONG-AND-CHART-LINKS 公開版リンク

- トップ／詳細の版ツリーは操作欄を「曲」「DLまたはDL不可」「追記」「投稿管理」の順にする。「曲」は対象version自身の`originUrl`を新しいタブで開き、`target="_blank" rel="noopener noreferrer"`と外部サイトであることを含むaccessible nameを付ける。URLなし・不正protocolでは表示しない。
- 曲名リンクは従来どおり当サイトのchart/version詳細を開く。「曲」は原曲・本体の外部ページ、「DL」は当サイトへ投稿された譜面という役割を分離する。
- DLはWorkerの`/api/files/{encoded file_id}`だけを使用し、Pages originやR2 URLへ直接つながない。`download_blocked`、`withdrawal_download_blocked`、processing/tombstonedでは一覧APIの`file.downloadUrl`を`null`にし、UIはフォーカスできない「DL不可」を表示する。ファイルAPI側の既存判定も維持する。
- 曲リンクは譜面DL停止と独立して残す。完成版へ置換された中間履歴も「曲 / DL不可」とし、processing/tombstonedの公開データ伏せ状態では既存どおり操作欄全体を空にする。
- 版ツリーの譜面操作は`.version-download-control`、曲リンクは`.version-origin-link`で識別する。共通enhanceを複数回実行しても曲をDLと誤認せず、リンクを重複させない。
- コンパクト一覧とお気に入り絞り込みは同じAPI mapperと7列表示を使う。DL相対URLは`API_BASE_URL`を基準にWorker originへ絶対URL化し、曲URLは表示直前にも`http:`/`https:`だけを許可する。

## WITHDRAWAL-LIFECYCLE-16A 取り下げ申請

> 履歴仕様。pending中の公開範囲・DL可否・分類は、後述の16Rを現行仕様として優先する。

- 利用者向け操作を「投稿を取り下げる」へ一本化し、新規`version_withdrawals`へ監査可能な申請履歴を保存する。`active`は行を作らず、最新の新方式行と旧`withdrawn_at/delete_requests`から公開状態を導出する。
- statusは`pending/processing/canceled/deleted/tombstoned`、request modeは`immediate/deferred`。16Aが作成するのはpendingだけで、processing、削除、墓標化、R2 cleanup、Cronは16B以降の責任とする。
- immediateは投稿から24時間以内、DB上の全直接子0、完成版置換参照0、旧delete request 0、active lifecycle 0、公開中、ファイル未削除をすべて満たす場合。予定時刻は申請時刻と同じで取消不可。16Aでは実削除されず処理待ちになる。
- deferredはimmediate条件を満たさない場合。予定時刻はD1の申請時刻から7日後で、予定時刻未満だけ投稿者が管理パスワードで取消できる。7日ちょうど以降はCron未実行でも取消不可。
- pending中はversion本体の`allow_append/download_blocked/withdrawn_at/is_hidden/file_deleted_at`を変更しない。一般一覧、検索、件数、お気に入り、RC★/RC★★からは除外する一方、直接chart詳細の版ツリーには状態・予定時刻付きで残す。DLは既存状態、追記は`allow_append`に従う。
- processing/tombstoned/deletedはDLと追記を拒否する。pending中に子versionが増えても申請を自動取消せず、将来の期限処理で再判定する。
- canceled履歴だけのversionはactiveへ戻し、一般一覧・お気に入りsnapshot・難易度表の通常条件へ復帰できる。取消後の公開APIでは古い申請日時・予定日時を露出しない。
- 旧`withdrawn_at`とpendingの旧`delete_requests`は新テーブルへbackfillせず、`legacy_withdrawn/legacy_delete_pending`として読み取り専用にする。新Pagesは旧操作APIへfallbackしない。
- 申請はクライアント生成idempotency keyを使う。生keyは永続化せず既存`HASH_SECRET`によるhashだけを保存する。同じkeyの再送は同じ結果、別versionへの再利用は競合エラーとする。
- post_logsは既存`withdraw_version` actionを再利用し、operation、request mode、outcome、固定error codeだけを記録する。パスワード、生idempotency key、生IP/UA、R2 key、SQLを保存しない。
- 新migrationにはversion/chartへの外部キーを置かず、将来versionを物理削除しても申請監査行を残せるようにする。同一versionのpending/processingはpartial UNIQUE indexで最大1件に制限する。
- 16B finalizerがない16A単体は本番配信禁止。本番migration、Worker deploy、Pages push、既存Cron変更を行わない。

## SITE-THEME-14 全体テーマ

- 公開Pagesと管理画面は`white`、`default`、`dark`の3テーマを提供する。初期値は既存の青緑グレー配色を引き継ぐ`default`とし、OSテーマから自動選択しない。
- 選択値は`localStorage`の`bms-wip-charts:theme:v1`へ保存する。許可値以外は削除して`default`へ戻す。ストレージを利用できない場合も現在ページ内の切替は継続し、値そのものをログへ出さない。
- 各HTMLは主CSSより先に`theme-init.js`を同期実行し、`html[data-theme]`と`color-scheme`を設定する。JavaScript無効時はCSSの`html:not([data-theme])`で`default`を表示する。
- 共通ヘッダーのテーマ選択はページ再読込、ページ移動、戻る・進む、別タブの`storage`イベントへ追従する。テーマ変更はフォーム入力、dirty判定、選択ファイル、検索、ページ番号、選択versionへ影響させない。
- UI配色は`theme.css`のsemantic tokenを使う。progressMapの投稿者layer色、ノート色、難易度や状態の意味色は識別性を保つため固定色または専用visual tokenとして扱う。
- 画面用CanvasはCSS変数から配色を取得し、`bms:themechange`で表示中のCanvasだけ再描画する。progressImageとして生成・送信・R2保存するPNGと保存済みPNGにはテーマを反映しない。
- Turnstileは`white`/`default`で`light`、`dark`で`dark`を使用する。実行中challengeは途中破棄せず、終了後に安全にremove/renderする。
- RC★/RC★★の取込リンクは現在テーマを`theme` queryへ付与する。Workerの取込HTMLだけが`white`/`default`/`dark`を反映し、header JSON、data JSON、キャッシュ条件、D1 queryは変更しない。

## WITHDRAWAL-LIFECYCLE-16B

> 履歴仕様。依存ありの自動墓標化経路は16Rで廃止され、現行finalizerはmanual reviewへ移行する。

### 取り下げ要求の確定処理

- `version_withdrawals`の`pending`またはlease期限切れの`processing`を、共通finalizerが条件付きUPDATEでclaimする。claim時は一意な`lease_token`、10分後の`lease_expires_at`、`processing_mode`、`attempt_count + 1`を保存する。
- 即時要求はAPI内で同じfinalizerを同期実行する。遅延要求は`scheduled_at <= CURRENT_TIMESTAMP`になったものを`processDueVersionWithdrawals()`で最大20件ずつ処理できるが、16BではCronや公開実行APIを追加しない。
- 削除直前に依存関係を再検査する。直接子version、`collapsed_by_version_id`参照、legacy `delete_requests`のいずれかが存在する場合は墓標化し、存在しない場合だけ物理削除する。子versionは公開状態に関係なく全件を依存として扱う。
- R2では譜面objectとprogressImage objectを個別に確認して削除する。objectが既にない場合は成功扱いとする。いずれかの削除に失敗した場合はD1を終端状態へ進めず、leaseを解放して再試行可能な`processing`として残す。
- R2削除後、D1変更の直前に依存関係を再検査する。依存が増えた場合は墓標化へ切り替える。物理削除はlifecycle更新、version削除、空chart、空songの削除をD1 batchで行う。
- R2削除後にD1更新が失敗した場合、次回実行はobject不在を正常な修復経路として扱う。R2とD1をまたぐ完全なトランザクションは存在しない。

### 物理削除と墓標化

- 物理削除では`versions`行を削除し、参照versionがなくなったchartとsongだけを削除する。`version_withdrawals`は外部キーを持たない監査行として`deleted`終端状態を保持する。
- 物理削除の依存判定は事前検査とD1確定条件で同じSQL条件を使う。公開状態を問わない直接子、`collapsed_by_version_id`参照、旧`delete_requests`のいずれかがあれば削除せず墓標化し、確定直前に依存が増えた場合も墓標化へ切り替える。
- 墓標化ではversion行を残し、`allow_append=0`、`download_blocked=1`、`file_deleted_at`を設定する。譜面objectとprogressImage objectは削除し、公開用の作者、コメント、原曲URL、ハッシュ、進捗、ファイル情報は返さない。
- 墓標は直接chart詳細の版ツリーだけに残し、固定文言「投稿者により取り下げられました」と「派生版を維持するため、版ツリー上の履歴だけ残っています。」を表示する。通常一覧、検索、version一覧、難易度表、お気に入りqueryからは除外する。
- `processing`も通常一覧から除外し、直接chart詳細では固定状態だけを返す。譜面DL、progressImage、miniView、追記、旧取り下げ・削除申請操作は拒否する。

### 冪等性と監査

- 同じidempotency keyの終端結果は、version行の取得や管理パスワード照合より先に`version_withdrawals`から返す。物理削除済みでも同じ`deleted`結果を返せる。別versionへの同じkey再利用は409とする。
- 削除済みversionを指定した詳細URLは、同じchartに公開可能なversionが残る場合、親（判別可能な場合）、代表または最新版、BASE、先頭versionの順で安全な移動先を選び、`history.replaceState`でURLを置き換える。chart自体が消えている場合は選択を解除して一覧へ戻す。
- お気に入りはversion ID単位で保存する。processing/tombstonedでは星を表示せず、お気に入り保存値自体は削除しない。activeへ戻った場合は同じ保存値から再表示できる。
- finalizerの個別成功、墓標化、再試行、失敗は`admin_logs`へ記録する。raw R2 key、パスワード、Secret、生IP、生UA、完全なhashは記録しない。
- 手動R2 cleanup、既存の30日cleanup Cron、管理承認・却下、D1 schema、R2保存形式は変更しない。

## WITHDRAWAL-LIFECYCLE-16C 毎時observe

> 履歴仕様。候補と分類は、後述の16Rで定義するhandling mode基準を現行仕様として優先する。

### Cronとモード

- 既存の毎日R2 cleanup `0 18 * * *`は変更せず、取り下げ監視用に毎時`0 * * * *`を追加する。Scheduled handlerは`event.cron`を完全一致で振り分け、各invocationでは対応する一方だけを実行する。
- 通常変数`WITHDRAWAL_CRON_MODE`が厳密に`observe`の場合だけ監視する。`off`、未設定、空文字、大文字、前後空白、`active`を含むその他の値はすべて安全側のoffとする。16C observe段階のリポジトリ設定は`observe`とし、active分岐、claim、finalizer実行は16Cに存在しない。
- 判定時刻はScheduled Eventの`scheduledTime`から一度だけ生成し、候補検索、lease期限、分類の全処理で共有する。単体試験では同じ`now`を注入できる。

### 候補と分類

- 候補は、`pending/immediate`、期限到達済み`pending/deferred`、leaseがNULLまたは期限切れの`processing`。期限前deferred、有効lease中processing、canceled/deleted/tombstonedは除外する。
- `scheduled_at ASC, id ASC`で最大21件を読み、先頭20件だけを分類する。21件目があれば`truncated=true`とする。
- 候補取得後に各lifecycle行を再取得し、取消、terminal化、lease更新などで候補外になった行は`ignored`とする。
- pendingで依存なしは`would_delete`、依存ありは`would_tombstone`。期限切れprocessingは同条件で`would_retry_delete`または`would_retry_tombstone`とする。
- version不存在、chart不整合、legacy lifecycle、外部状態競合、候補単位の予期しない読取失敗は`manual_review`とする。1件の失敗で残りの分類を中断しない。
- delete/tombstone判断は16B finalizerの読み取り専用依存調査と競合判定を共有する。直接子は公開状態を問わず数え、`collapsed_by_version_id`参照と旧`delete_requests`参照も物理削除阻止要因とする。

### 非変更と監査

- observeが行う書込みは`admin_logs`だけ。version、withdrawal、chart、song、旧削除申請、post log、lease、attempt count、error code、R2 objectおよびmetadataを変更しない。R2 HEAD/GET/LISTも実行しない。
- 実行ごとに、予定時刻、取得・分類件数、各分類件数、要確認・無視・エラー件数、上限超過、所要時間を集計記録する。個別診断はmanual reviewまたは予期しない候補エラーだけを最大5件記録する。
- ログにはパスワード、idempotency key/hash、lease token、IP/UA hash、R2 key、SQL、stack、作者、コメント、origin URL、ファイル名、譜面hash、progressMap、Secret、Binding値を保存しない。
- Pages、公開API、D1 schema、migration、Secret、R2保存形式は変更しない。active処理は16Dの別レビュー対象とする。

## WITHDRAWAL-LIFECYCLE-16R 現行取り下げ仕様

この節は16A～16Cの取り下げ分類、pending公開範囲、自動処理方針を上書きする。16D-Rでは同じhandling mode分類を維持したまま、`WITHDRAWAL_CRON_MODE=active`で期限到達graceと未完了immediateの回復だけを実処理する。

- Workerは申請previewと申請確定の両方で共通分類を使う。投稿から24時間以内（24時間ちょうどを含む）かつ削除阻止依存なしは`immediate_delete`、24時間超過かつ依存なしは`grace_auto_delete`、経過時間を問わず依存ありは`manual_review`とする。
- 削除阻止依存は、公開状態を問わない全直接子version、`collapsed_by_version_id`参照、旧`delete_requests`参照とする。`allow_append`は分類条件に使わず、Pagesが表示中の子件数だけで確定しない。
- `immediate_delete`は理由不要・取消不可で、既存finalizerを同期実行して譜面R2、progressImage、versionを物理削除する。
- `grace_auto_delete`は理由を必須とし、申請から7日後を`scheduled_at`へ保存する。期限前は取消可能で、期限到達時に依存なしなら物理削除する。期限までに依存が増えた場合はR2やversionを削除せず、pendingのまま`manual_review`へ移す。通常の自動経路では墓標化しない。
- `manual_review`は理由を必須とし、自動処理候補および自動墓標化対象から除外する。管理画面には理由・申請日時・version識別情報・依存内訳を表示する。管理者は認証済みAPIから申請を非破壊で却下できるが、削除・墓標化の決定操作は含めない。
- 管理者却下は`pending/manual_review`だけをCAS更新し、既存terminal状態`canceled`へ移す。version、chart、file、R2 objectは変更せず、`versions.withdrawal_download_blocked`だけを他のactive申請がない場合に解除する。独立した`download_blocked`は維持する。同じ却下の再送は既処理結果を返し、`admin_logs`の`reject_version_withdrawal`監査は1件だけとする。
- 非即時申請の理由は前後空白を除去し、10～500文字とする。公開API、公開一覧、post_logs、consoleへ理由本文を出さず、ADMIN_TOKEN認証済み管理APIだけが返す。
- `versions.withdrawal_download_blocked`を取り下げ専用DL停止として使う。`downloadAvailable`は既存`download_blocked`と専用停止の両方が0の場合だけtrue。取消時は専用停止だけを0へ戻し、既存の管理者停止等を解除しない。
- `grace_auto_delete`と`manual_review`のpendingは、最近の投稿、`list.html`、検索、件数、お気に入り、詳細版ツリーへ残す。DLは404で停止し、追記は`allow_append`に従う。RC★/RC★★からは除外する。processing/tombstoned/deletedは従来どおり通常公開対象外とする。
- 取消は、期限前のgrace pendingまたはprocessing開始前のmanual pendingで可能とする。取消後は状態バッジを外し、専用DL停止だけを解除する。
- observerは、期限到達graceの依存なしを`would_delete`、依存ありを`would_move_to_manual_review`と分類する。期限切れprocessingも依存ありなら`would_move_to_manual_review`、依存なしなら`would_retry_delete`とする。manual reviewはpending/processingとも候補外にし、observeはD1/R2本体を変更しない。
- migration 0008は`version_withdrawals.handling_mode/request_reason`と`versions.withdrawal_download_blocked`を追加する。既存immediateは`immediate_delete`、既存deferredは適用時点の依存有無でmanual/graceへ分類し、pendingのmanual/graceだけに専用DL停止を設定する。

利用者向けの申請前表示は次を固定文言とする。

- 24時間以内・依存なし: 見出し「即時削除」、状態文「24時間以内の投稿なので即時削除できます。」、説明「投稿から24時間以内で、派生版や参照がありません。取り下げると直ちに削除され、元に戻せません。」、ボタン「取り下げて削除する」。理由欄は表示しない。
- 24時間以内・依存あり: 見出し「DL停止・管理者確認」、状態文「派生版があるため、DLを停止して管理者確認へ進みます。」、説明「派生版または参照があるため、自動削除できません。ダウンロードを停止し、申請理由を管理者が確認します。版ツリーの関係を保つため、履歴が残る場合があります。」、ボタン「DL停止を申請する」。理由欄を表示する。
- 24時間超過・依存なし: 見出し「DL停止・7日後に自動削除」、状態文「即時削除はできません。7日間に追記がなければ自動削除します。」、説明「投稿から24時間を超えているため、すぐには削除されません。ダウンロードを停止し、申請後7日間に新しい追記や参照がなければ自動削除します。」、ボタン「DL停止と自動削除を申請する」。理由欄を表示する。
- 24時間超過・依存あり: 24時間以内・依存ありと同じ見出し、状態文、説明、ボタン、理由欄を表示する。

申請後のgraceは状態・見出しを「DL停止・自動削除待ち」とし、「ダウンロードを停止しています。YYYY/MM/DD HH:mm以降、申請後の追記や参照がなければ自動削除します。」を表示する。manual reviewは状態・見出しを「DL停止・管理者確認待ち」とし、「ダウンロードを停止しています。申請理由と派生版の状態を管理者が確認します。」を表示する。どちらも取消ボタンを「取り下げ申請を取り消す」とし、「取り消すと、今回の申請によるDL停止を解除します。」を併記する。

## WITHDRAWAL-LIFECYCLE-16D / 16D-R 毎時active

- `WITHDRAWAL_CRON_MODE`は厳密な`off/observe/active`だけを受理し、未設定、空文字、大文字、前後空白、その他の値は`off`へ倒す。毎時`0 * * * *`はobserve時にobserverだけ、active時にactive runnerだけを実行し、毎日`0 18 * * *`のR2 cleanupは従来経路だけを実行する。16Dのリポジトリ設定は`active`とし、緊急停止は`off`へ戻してWorkerを再deployする。
- graceの新規候補は`status='pending' AND handling_mode='grace_auto_delete' AND scheduled_at <= now`、再試行候補は`status='processing' AND handling_mode='grace_auto_delete' AND (lease_expires_at IS NULL OR lease_expires_at <= now)`とする。16D-Rでは同期finalizerが完了しなかったimmediateの回復候補として、`status='pending' AND handling_mode='immediate_delete'`、または`status='processing' AND handling_mode='immediate_delete' AND (lease_expires_at IS NULL OR lease_expires_at <= now)`も同じ候補集合へ含める。`scheduled_at ASC, id ASC`で`limit + 1`件を取得し、最大20件を処理して21件目で`truncated=true`とする。
- immediateの主経路は申請API内の同期finalizerのままとし、activeは同期開始前に残ったpending、retryable error後のprocessing、Worker中断後にleaseが失効したprocessingだけを回復する。期限前grace、manual review、canceled/deleted/tombstoned、有効lease中processingは候補外とする。
- active runnerは候補ごとに既存finalizerを呼び、claim時にも候補取得時の`grace_auto_delete`または`immediate_delete`との一致を要求する。候補取得後にhandling modeや状態が変わってclaimできない場合はskipし、同期finalizerとの競合も同じleaseで片方だけを処理する。1候補の例外で後続候補を中断しない。
- finalizerはclaim直後、processing mode保存後、各R2 object削除直前、R2削除後、D1物理DELETE条件内で削除阻止依存を再確認する。R2削除開始前の依存増加はR2を触らず、`pending/manual_review`、`withdrawal_download_blocked=1`、lease/processing mode解除へ移す。既存の申請理由は上書きしない。
- R2譜面とprogressImageは個別にHEAD/DELETE/HEAD確認し、不存在は冪等成功とする。一部失敗またはD1終端失敗は`processing`のままlease tokenを解放し、retry delay後に再claimできるよう`last_error_code`と`lease_expires_at`を保存する。次回は削除済みobjectを正常な不存在として続行する。
- R2削除後またはD1 DELETE確定直前に依存が増えた場合は、version行を残して`pending/manual_review`へ終端し、専用DL停止を維持する。`WITHDRAWAL_DEPENDENCY_RACE_AFTER_R2`、処理stage、R2削除件数を安全な個別ログへ記録し、自動墓標化も無限再試行も行わない。
- version不存在、legacy lifecycle、外部状態競合などのnon-retryableエラーは、削除済みと推測せず`pending/manual_review`へ終端する。version行が存在すれば専用DL停止を1に保ち、存在しなくてもwithdrawal監査行を毎時再claimしない。理由がNULLの場合だけ固定fallback理由を保存する。
- active通常経路は`processing_mode='delete'`だけを保存し、`finalizeVersionTombstone`、`processing_mode='tombstone'`、`status='tombstoned'`へ到達しない。互換用の型・過去ログ項目はschemaと履歴読取のため残せるが、active summaryの`tombstoned_count > 0`は異常としてerror記録する。
- 毎回`admin_logs`へ`action='version_withdrawal_finalize'`、`target_type='system'`のsummaryを1件保存する。detailは`operation='withdrawal_cron_active'`、mode、scheduled time、selected/processed/deleted/manual review/processing/skipped/error件数、active候補として実際に選択した`immediate_recovery_selected_count`、tombstoned件数、truncated、duration、fatal error codeだけとし、0件runも`completed`で記録する。
- 個別finalizerとactive summaryへ、パスワード、Secret、IP/UA、投稿本文、申請理由全文、不要なR2 key全文を保存しない。Pages、公開HTTP API、D1 schema、migration、Cron式、R2保存形式は16D/16D-Rで変更しない。

## POST-ERROR-UI-9C 投稿フォームのエラー案内

- 初回投稿と追記投稿は共通の`BmsPostErrorUi`を使い、送信前に判定可能な入力不備をすべて収集する。同じfieldKeyは1件へまとめ、各欄の直下または欄内に具体文を表示して`aria-invalid`と`aria-describedby`を設定する。
- fieldKeyは`file/title/artist/originUrl/difficulty/chartName/author/progress/progressMap/completion/isRejected/allowAppend/comment/password/turnstile/appendContext`を扱う。テキスト・数値・checkbox・難易度・進捗範囲・ファイル解析・Turnstileは、現在値が有効になった時点でその欄だけを解除し、他欄のエラーを消さない。
- 送信1回につきDOM上で最初の不正欄へだけ移動する。投稿フォームを既存open処理で展開し、2回の`requestAnimationFrame`後に中央へスクロールして、スクロールを増やさずフォーカスする。通常はsmooth、reduced motionではautoとする。
- ファイル欄は全体へ移動してDrop Zoneをフォーカスする。難易度はPickerを展開して利用可能なタブまたは手入力欄、進捗Mapは全体と利用可能な先頭block、Turnstileは表示中の再試行ボタンを使用する。hidden/disabled入力は直接フォーカスしない。
- 対象DOMがない場合は例外化せず`#errorBox`へフォールバックし、consoleへ`POST_ERROR_TARGET_NOT_FOUND`とfieldKeyだけを警告する。入力値、パスワード、API detailは出さない。
- Worker応答は安定した`error.code`だけでfieldKeyへ対応付ける。ファイル形式・容量・ZIP検査結果・重複、原曲URL、進捗Map、完成版、没譜面、追記受付、パスワード、Turnstile、追記元状態を各欄へ案内する。曖昧な`INVALID_FORM`、サーバー／DB／R2障害、BAN、rate limit、network、JSON解析失敗など対応不能なcodeは従来どおり`#errorBox`へcode/messageだけを表示する。
- ファイル欄は既存`#chartFileDropError`を再利用する。解析失敗は新しいファイルの解析成功まで保持し、API再送信前は前回のAPI由来エラーだけを整理する。

## CHART-METADATA-EXTRACT 初回投稿のメタ情報候補

- BMS解析後の初回投稿フォームだけを対象に、`title/subtitle/artist/subartist`を生フィールド単位で解析する。追記モード開始時は候補・Undo・区切り状態を破棄して停止し、終了後は空の初回フォームへ戻して再開する。既存`parseBmsMeta()`と`local-bms-analysis.js`の責務は変更しない。
- `title/subtitle`の末尾に連続する`[差分名]`、`(差分名)`、`（差分名）`、`-差分名-`、`--差分名--`、`ー差分名ー`を差分名候補とする。ASCIIハイフンは左右1個または2個で個数一致、内部trim後1文字以上とし、3個以上・左右不一致・末尾でない表記は採用しない。転記値は囲みを含む元表記とする。
- 4欄共通で、ASCII大文字小文字を区別せず`obj`の`:/：/./．/;/；/@/水平空白`、`note/notes/chart/charter`の`:/：/;/；`を作者markerとして扱う。記号前後には半角・全角の水平空白を許可し、`object/objective/notebook/chartreuse`等の単語内一致は除外する。作者名は次の有効marker、同じ欄の次の差分名候補、または欄末尾の最も手前までとする。
- candidate配列は元文字列の`start`昇順とする。初期選択は最も右の作者候補、作者候補がなければ最も右の差分名候補とし、処理後は一時的に有効化された`/`を含む最も右の候補を選択する。左右矢印は端でdisabledになり、循環しない。
- 有効な作者markerの直前に同一欄の`/`がある場合、作者処理後に最後の関連`/`だけを除去専用候補として有効化する。作者と同時には削除せず、生フィールドをまたいで関連付けない。候補本体と境界空白だけを整理し、文字列全体、他候補、他の`/`や区切り記号はnormalizeしない。
- 候補UIは対象入力直下のinline panelに置き、`前の候補/次の候補/転記して除去/除去のみ/元に戻す/候補操作を閉じる`をbuttonとして提供する。閉じるbuttonはpanel右上へ置き、他操作より大きい枠・背景・文字コントラストとhover/focus-visible/activeを持たせる。閉じた欄は入力右端の「候補操作を表示」buttonから再表示できる。候補文字列は`textContent`で描画し、focusを奪わず、入力欄全体と吹き出しを`info`系semantic tokenで強調する。
- 「転記して除去」は差分名候補を`chartName`へ元表記のまま、作者候補を`author`へ名前部分だけ上書きして元欄から除去する。「除去のみ」は元欄だけを変更する。どちらもbubblingする`input`イベントを発火し、Phase 9Cの検証解除とdirty判定を維持する。
- Undoはsource fieldごとに直前1操作を保持し、最後の候補を処理した後もUndo専用panelを残す。destinationごとのoperation ID・revision・所有操作を管理し、より新しい転記または手入力がある場合はsourceだけを戻してdestinationを維持し、その旨を`aria-live`で通知する。
- source手入力は120ms debounceで再解析し、IME composition中は停止して`compositionend`で即時再解析する。source手入力はその欄のUndoと一時`/`候補を破棄し、destination手入力は自動復元権を失効させる。内部操作の`input`ではUndoを誤破棄しない。
- 吹き出し開閉設定だけを`localStorage`の`bms-wip-charts:chart-metadata-extract:v1`へ欄別に保存し、候補、入力値、ファイル、Undoは保存しない。初期値は全欄openとし、JSON破損、SecurityError、quota errorは安全に既定値へ戻す。新しいファイル、ファイル解除、form reset、投稿成功では一時状態だけを破棄し、開閉設定は維持する。
- Phase 9Cの`aria-invalid`とdanger色は候補表示に流用せず、既存`aria-describedby`へ候補status IDを集合追加する。candidate hostは動的な欄別エラーより前に置き、エラー強調との同時表示を許可する。390/760/1366px、`white/default/dark`、focus-visible、reduced motionへ対応する。

## CANONICAL-SCHEMA-TEST-0009 全Migration追従

- `schema/d1.sql`は、`worker/migrations`に存在する全Migrationを番号順に適用した後のcanonical stateを表す。既存D1はcanonical SQLを再適用せず、未適用Migrationだけを適用する。
- canonical検証は`^\d{4}_.+\.sql$`に一致するMigrationを自動検出し、4桁番号の昇順で空の隔離SQLite DBへ適用する。手動の最終Migration番号・ファイル一覧は持たず、同番号の重複、連番欠落、読込不能、空Migrationを失敗とする。
- 比較対象はuser table、columnの型・NOT NULL・DEFAULT・主キー位置、外部キー、明示／自動indexのunique・列順・partial条件、trigger／viewの正規化SQLとする。`sqlite_*`、`d1_migrations`、`_cf_KV`はschema object対象外とするが、自動indexの制約は名称ではなく構造で比較する。
- 比較にはOS一時領域の独立した2つの空SQLite DBだけを使い、成功・失敗を問わずclose後に削除する。remote D1、既存local D1、実データ、Secretは使用しない。
- 過去Migrationは不変とし、新Migration追加時は`schema/d1.sql`も同じ最終状態へ同期する。semantic差異はMigrationやcanonical schemaを自動編集せず、固定error codeとobject単位のstderr診断で失敗させる。

## DIFFICULTY-TABLE-VIEW Phase A 元BMSメタ情報保存

- Migration `0009_version_source_metadata.sql`はversionと1対1の`version_source_metadata`を作る。`version_id`を主キーかつ`versions(id) ON DELETE CASCADE`とし、既存versionへの行はMigration時に作らない。
- 保存対象はアップロードされたBMS/BME/BML、またはZIP安全検査で選ばれた内部BMSの最終解析結果に含まれる`TITLE`、`SUBTITLE`、`ARTIST`、`SUBARTIST`、文字コードである。初回・追記とも、R2から再読込せず既存の`parsedMetadata`と`metadataWarning`を使う。
- source文字列はNFKC、小文字化、marker除去、差分名除去、表示用合成を行わない。parser値をそのまま保存し、未定義と空文字だけをNULLにできる。source各値はUnicodeコードポイント4096文字、encodingは64文字を上限とし、超過値を切り詰めない。
- `metadataWarning`がなければ全source値がNULLでも`status='succeeded' / error_code=NULL`とする。ノーツ・小節・miniViewの`BMS_ANALYSIS_FAILED`だけでは元メタ解析をfailedにしない。
- `metadataWarning`があれば`status='failed'`、source各値NULLとし、`^[A-Z0-9_]{1,128}$`に一致するwarning codeだけを保存する。不正codeは`SOURCE_METADATA_PARSE_FAILED`へ置換する。sourceまたはencodingの上限超過は`SOURCE_METADATA_VALUE_TOO_LONG`とし、sourceとencodingをNULLにする。warning message/detailは保存しない。
- 初回・追記のversion INSERTと同じD1 batchへ、対象versionの存在を条件にしたmetadata INSERTを追加する。追記の条件付きversion INSERTはbatch index 0を維持し、親競合時はmetadata行を作らない。metadata解析・保存前検証のfailedは既存投稿の拒否条件に追加しないが、Migration未適用等のD1構成エラーは既存DB失敗処理とR2 cleanupへ送る。
- 追記metadataは今回アップロードされた子ファイル自身の解析値であり、親metadataをコピーしない。`versions.title/subtitle/artist/subartist`、曲・差分同一判定、投稿response、warning、post_logs、MD5、進捗Map、R2形式は変更しない。
- `unavailable`は将来のバックフィルで元ファイル不存在等を表す予約状態とし、Phase Aの通常投稿では使用しない。Phase A時点では公開chart/version API、難易度表JSON、投稿成功responseへ`version_source_metadata`を追加しない。難易度表での表示利用は後述のPhase Cを現行仕様とする。

## DIFFICULTY-TABLE-VIEW Phase B 既存元メタ情報バックフィル

- `POST /api/admin/version-source-metadata/backfill`は`handleAdminRoute()`の既存Bearer認証後だけ実行する。POST/JSON限定で、limitは1～20（初期5）、cursorは160文字以下、`dryRun`初期true、`retryFailed`初期falseとする。dry-runではR2読込・解析だけを行い、metadata、admin_logsを含むD1書込みを0件にする。
- 対象は公開・非公開・制作状態・取り下げ状態を問わず、D1に物理的に存在する全version。通常はmetadata行なしだけ、`retryFailed=true`では行なしとfailed/unavailableを対象にし、succeededは常に除外する。必要列だけをLEFT JOINで取得し、`versions.id > cursor`、ID昇順、`limit + 1`で分割する。
- cursorは成功・失敗に関係なく実際に走査した最後のversion IDまで進める。余剰1件がある場合だけ`hasMore=true`。候補0件は`nextAfterVersionId=NULL / hasMore=false`とする。
- `file_deleted_at`、不明拡張子、保存済みサイズ上限違反はR2 GET前に判定する。単体BMS/BME/BMLはPhase Aと同じ`parseBmsMetadata()`、ZIPは投稿時と同じ`inspectZipUpload()`を使い、ノーツ全解析、進捗Map、miniViewを生成しない。UTF-8/BOM/CP932、source生値、4096文字境界、安全code規則はPhase A helperへ集約し、独自normalize・切り詰めを行わない。
- バックフィルのR2 binding操作はGETだけ。PUT/DELETE/公開URL生成を禁止する。deleted/missingはunavailable、読込・形式・解析失敗はfailedへ安全な固定codeで分類し、候補単位の例外で後続候補を止めない。
- 保存はversion存在条件付きINSERT + 条件付きON CONFLICT UPDATEとする。updateはretry指定時のfailed/unavailableだけで、succeededは不変。同時runが同一候補を選んでも一意制約エラーを出さず、先行succeededを上書きしない。解析中に16D等がversionを物理削除した場合は0変更を再確認し、`SOURCE_VERSION_STATE_CHANGED`でskipして孤立行を作らない。0009のON DELETE CASCADEを維持する。
- responseはrun/request/cursor/集計とversion ID・status・安全code・actionだけを返す。source、encoding、ファイル名、R2 key、URL、hash、token、IP/UAは返さない。予期しない候補例外のconsole errorも固定codeとversion IDだけにする。
- write runは`admin_logs.action='version_source_metadata_backfill'`のsystem summaryを必ず1件試行する。failed/unavailable診断は最大10件。dry-runはログ0件。admin log失敗は処理結果を失敗に変えず、ログdetailはrun条件・集計・cursor・所要時間と安全codeだけにする。
- Phase B単体は管理APIと内部metadataだけを追加し、公開API、難易度表JSON/HTML、Pages、Migration、canonical schema、Cron、Queue、withdrawal active、R2 objectを変更しない。本番実行は0009とWorker反映後に、対象件数SELECT、少数dry-run、少数write、cursor巡回、failed再試行の順で別作業として行う。難易度表JSONの後方互換な拡張は後述のPhase Cを現行仕様とする。

## DIFFICULTY-TABLE-VIEW Phase C 難易度表データ・表示用ViewModel

- 掲載対象、MD5重複排除、並び順、`classifyDifficulty()`によるRC★/RC★★変換はDIFFICULTY-TABLE-01から変更しない。対象SELECTへversionの親ID・comment・updated_atと元metadataを`LEFT JOIN`で追加するが、metadata行なし、failed、unavailableを除外条件にしない。
- 元metadataは`status='succeeded'`の場合だけ非空のsource項目を公開し、表示用アーティストでは欠けた項目をversionのartist/subartistへ項目単位でfallbackする。metadata行なし、failed、unavailable、`SOURCE_FILE_DELETED`は表示用アーティストをversion保存値へfallbackし、内部status/error/encodingを公開しない。source値とversion値は更新・正規化しない。
- 表示用タイトルは選出version自身の保存titleとchart_nameだけをこの順で結合し、subtitleとsource title/subtitleを混在させない。各表示用コピーだけtrimと連続空白・改行の単一空白化を行う。title末尾の`[]`, `()`, `（ ）`, `- -`, `-- --`, `ー ー`がchart_nameと同等ならchart_nameを再追加せず、一般単語の部分一致では省略しない。
- 表示用アーティストはARTISTとSUBARTISTを` / `で結合し、NFKC＋空白正規化後の完全一致だけを1回にする。単語境界の`obj`（`:：.．;；@`または空白）と`note/notes/chart/charter`（`:：;；`）をASCII大文字小文字を区別せずmarkerとして扱い、marker部分と直前の不要な`/・,，`を表示用コピーから除く。譜面ファイル内のmarker由来文字列は作者一覧へ追加しない。
- 作者履歴は選出version ID配列を`json_each(?)`へbindする1回の再帰CTEで取得し、各versionのルート親から現在版へ並べる。親の公開・collapsed状態では絞り込まず、欠落親では取得済み部分を使い、visitedで循環を止め、最大64版とする。作者一覧は投稿フォームから各versionへ保存された作者だけをルート親から現在版の順に並べ、trim後の完全一致だけを除外する。大文字小文字・全半角は区別し、`A & B`を分割しない。対象0件では作者queryを省略し、通常は対象SELECTと作者CTEの固定2 queryでN+1を行わない。
- ViewModelは変換後level、`RC★/RC★★`付きlevelLabel、元difficulty、保存title/artist、表示title/artist、採用可能なsource 4項目、差分名、版ラベル、フォーム入力由来のauthors配列と全角読点結合、合成comment、曲URL、Worker file URL、completed_at、version/metadataの最大updated_at候補を未escape文字列で保持する。HTML escapeはPhase Dの責任とする。
- `comment`はプレーンテキストの`元難易度：{元difficulty}`を必ず先頭にし、投稿コメントがあれば改行して続ける。投稿コメント内の改行を維持し、行末空白と末尾空行だけを整理する。HTMLを解釈せず、本文をログへ出さない。
- data JSONの標準項目と既存`bms_wip_*`は値・意味を変更しない。`comment`, `bms_wip_display_title`, `bms_wip_display_artist`, `bms_wip_authors`を常時追加し、succeeded metadataの非空sourceだけ`bms_wip_source_title/subtitle/artist/subartist`を追加する。metadata status/error/encoding、R2 key、password hash、BMS-IR URLは追加しない。曲URLは既存`normalizeOriginUrl()`、DL URLは既存Worker `/api/files/{encoded file_id}`を使い、R2操作を行わない。

## DIFFICULTY-TABLE-VIEW Phase D 人間向け難易度表HTML

- `/difficulty-tables/rc-star`と`/difficulty-tables/rc-double-star`は、Phase Cと同じ対象SELECT・作者一括CTE・ViewModelを使ってWorkerが完成HTMLをSSRする。ブラウザからdata JSONを再取得せず、外部JavaScript/UI libraryなしで主要機能を利用できる。`meta[name="bmstable"]`の絶対header URLと既存header/data JSONは維持する。
- ページはタイトル、RC表切替、説明、総件数、データ由来の最終更新、レベル別section、取込用header/dataリンクで構成する。white/default/darkはqueryとして維持するが、ページ内にtheme切替UIを置かない。不正themeはdefault。RC切替は現在のthemeを保持し、現在表を文字と`aria-current`で示す。最終更新は各ViewModelのversion/metadata最大updatedAtから表全体の最大値を求め、Asia/Tokyoで表示し、リクエスト時刻は埋め込まない。
- 0件レベルを省略し、各sectionを安全な固定IDで表す。列順は難易度、曲名、アーティスト、作者一覧、コメント、曲、DL。960px以上は実table、600～959pxは2列card grid、599px以下は1列cardへ、単一の行markupをCSSだけで切り替える。native table/row/cell role、mobile項目名、skip link、heading順、focus-visible、44px mobile操作領域を維持する。
- 曲名はPhase Cの表示titleを使い、lowercase化後に`^[0-9a-f]{32}$`を満たすMD5だけを固定BMS-IR originへ接続する。`曲`はPhase Cで検証済みの`originUrl`、`DL`は同一Workerの`/api/files/`だけを使い、R2情報を使用しない。外部リンクは`target="_blank" rel="noopener noreferrer"`と役割を含むaccessible nameを持つ。
- ViewModelは公開JSONへ出さない内部用`postComment`を構造として保持する。元難易度は常時表示し、postCommentがある場合だけnative `details/summary`を出す。合成済み`comment`をHTML側で再分割せず、公開data JSONの値・件数・順序・MD5集合を変更しない。metadataがmissing/failed/unavailableならPhase Cどおりversion値へfallbackする。
- display title/artist、authors、original difficulty、postComment、chart name、version labelを未信頼値として本文・属性・aria/titleでescapeする。BMS-IRは固定origin＋検証済みMD5だけ、曲は再度http/https検証、DLは同一originのfile APIだけを許可する。利用者入力をログへ出さず、正常閲覧ログも追加しない。
- 3テーマはCSS custom propertiesで背景、surface、縞行、hover、border、link、focus、muted、details、欠損表示を分離し、darkでは`color-scheme: dark`を使う。対象0件は不完全なtableを出さず安全な空状態を表示する。
- HTMLは60秒cache、ETag/304/HEAD/Content-Length/nosniffを維持する。同じデータとthemeならHTML・ETagは安定する。HTML生成失敗は503・no-storeの安全なHTMLを返し、consoleは固定codeとtable IDだけ。通常HTMLは対象SELECT＋作者CTEの原則2 query、対象0件では作者queryを省略し、R2操作は0とする。

## DIFFICULTY-TABLE-VIEW Phase D.1 軽量表示

- 0件でない難易度ごとに`section`、`table`、`thead`を各1つ生成し、各tableは7列headerを持つ。譜面は`chart-row`を付けた1行として1回だけ出力し、level heading、section、tableは同じ安全な`level-{level}-heading` ID参照で関連付ける。
- 縞はtableごとの`tbody .chart-row:nth-child(odd/even)`で付け、各難易度の先頭行を常にodd色としてリセットする。default/white/darkはそれぞれ通常行、交互行、hover、列header、本文、muted、link、focus、罫線のtokenを分離し、3テーマすべてで判読可能にする。
- PCはセルの縦罫線をなくして横罫線だけを残し、level headingと列headerを低く、本文を約15px、行paddingを約7px×9pxとする。曲名列を最大、曲/DL列を狭い固定幅とし、曲名は通常の青い下線link、曲/DLは枠・背景なしの文字linkとして表示する。
- コメント列は`元: {元difficulty}`を常時表示し、投稿コメントがある場合だけaccessible name付きの`💬` native summaryとdetails本文を追加する。作者一覧は本文より弱いmuted色とし、長文は既存どおり安全に折り返す。
- 600～959pxは2列card、599px以下は主要項目1列＋曲/DLの横2列とし、曲/DLとコメントsummaryは44px以上の操作領域を保つ。390/760/1366pxで横overflowを出さない。
- Phase D.1はHTML/CSSと表示markupだけを変更し、Phase C ViewModel、JSON、掲載対象、分類、件数、順序、URL、D1 query、cache、ETag規則、R2操作を変更しない。外部JavaScript/UI libraryは追加しない。

## SAFE-WORKER-DEPLOY API Worker誤デプロイ防止

- API Worker `bms-wip-charts-worker`と静的Worker `bms-wip-charts`を別対象として扱う。正式なAPI Worker設定は`worker/wrangler.toml`、entrypointは`src/index.ts`、workers.dev URLは`https://bms-wip-charts-worker.monsta3228gsl.workers.dev`に固定し、任意引数で対象を変更できない個人用ツールとする。
- 検査・デプロイは`$PSScriptRoot`から解決したrepository、worker、設定、package、ログの絶対パスを使う。Wranglerのdeployとdry-runは常に`worker/wrangler.toml`の絶対パスを`--config`へ渡し、設定なし`wrangler deploy`を正式経路に残さない。
- 設定検査はWorker名、main、`workers_dev=true`、D1 `DB -> wip-bms-charts-db`と非空database ID、R2 `FILES -> wip-bms-charts-files`、`WITHDRAWAL_CRON_MODE=active`、`0 18 * * *`と`0 * * * *`の2本だけを完全一致で要求する。`assets`、`site`、`assets.directory`、`docs`参照は拒否する。
- root `wrangler.jsonc`は常に拒否する。repository rootまたはworker配下の`.wrangler/deploy/config.json`は値をログへ出さず安全に解析し、API Worker設定以外を指す、不正形式、余分なキーを含むredirectは拒否する。redirectは自動削除せず、API Worker設定を指す場合も検出パスと解決先だけを警告記録する。
- Git repository、conflictなし、`main`、`git fetch origin`成功、HEADとorigin/mainの関係を検査する。本番deployはworktree cleanかつHEADとorigin/mainが完全一致する場合だけ許可する。検査のみではdirty、ahead、behind、divergedを警告にしてtypecheckとdry-runまで継続できるが、conflictとmain以外は拒否する。
- 本番deploy前にworkerで`npx.cmd tsc --noEmit`と、一時outdirを使うWrangler dry-runを必ず成功させる。dry-run出力はD1、R2、active modeを要求し、assets表現、静的Worker名、静的Worker URLを境界付きで拒否する。API Worker名が静的Worker名を部分文字列として含むことだけでは拒否しない。
- 引数なしは検査専用で、本番deploy関数を呼ばない。`-Deploy`でも固定文字列`DEPLOY bms-wip-charts-worker`の大文字小文字・空白を含む完全一致後だけ候補とし、確認待ち後にconfig hash、root/redirect、Git同期を再検証してからdeployする。終了コード0だけで成功とせず、出力のUploaded/Deployed Worker名、workers.dev URL、2本のschedule、Current Version IDを検証し、静的Worker・assets出力を拒否する。
- deploy後は固定health URLがHTTP 200、JSON、`status=ok`、`service=bms-wip-charts-worker`であることを確認する。続いて固定難易度表URLがHTTP 200、HTMLであり、表題、bmstable meta、header/dataリンクを含むことを確認する。応答本文全体はログに保存しない。確認失敗時は全体failureとするが、自動rollbackは行わない。
- `worker/.deploy-logs/`へcheck/deploy、日時、branch、HEAD/origin SHA、設定パスとSHA-256、Node/Wrangler version、redirect、各検査結果、Version ID、failure stage、安全なerror codeをtext/JSONで保存する。Secret、Bearer/Authorization、`.dev.vars`内容、BMS metadata、D1 row、R2 object keyは記録せず、外部command出力もマスクしてから保存する。

## VERSION-TREE-RENDER-CONSOLIDATION R1 共通版表示モデル

- `docs/version-ui-model.js`はDOMへ依存しない共通表示モデルを提供し、browserでは`window.BmsVersionUiModel`、Nodeテストでは同じ実装のCommonJS exportを使用する。公開関数は`buildVersionUiModel`、`normalizeExternalHttpUrl`、`normalizeWorkerDownloadUrl`、`normalizeLifecycleState`だけとし、戻り値と下位表示状態はfreezeする。
- lifecycleは`active/withdrawal_pending/processing/tombstoned/deleted/legacy_withdrawn/legacy_delete_pending`を正式値として認識し、それ以外、欠落、null、型不正は`unknown`へ正規化する。公開操作を許可するのは整合した`active`と`withdrawal_pending`だけで、unknownをactiveへ補完しない。
- version ID欠落、hidden、`publicDataRedacted`、公開操作非表示フラグ、未知または操作不能lifecycle、pending handling mode欠落、activeとhandling modeの矛盾、明示availabilityとの矛盾はfail-closedとする。操作非表示時は曲なし、DL不可、追記不可、管理なし、お気に入り不可へ倒すが、既存の墓標・履歴ラベル描画はtree rendererに残す。
- 曲URLは絶対HTTP/HTTPSだけを許可し、username/password、相対URL、`javascript/data/file/blob`、parse不能値を拒否する。安全な曲リンクはDL停止中も残し、既存の`target="_blank"`と`rel="noopener noreferrer"`を維持する。
- DL URLは現在のWorker baseと同一origin、HTTP/HTTPS、`/api/files/{fileId}`の1 segment、credentials/query/hashなしだけを許可する。`downloadBlocked`は公開APIで必須の集約停止値として扱い、`withdrawalDownloadBlocked`が存在する場合も独立した停止要因とする。不正URL、別origin、状態欠落、空file IDはDL不可とする。
- 追記は`allowAppend === true`、利用可能なprogressMap、操作可能lifecycle、非collapsed中間履歴をすべて満たす場合だけ利用可能とする。`allowAppend`欠落・文字列値をtrueへ補完せず、既存の「追記投稿」「追記停止」「旧形式」「追記不可」の文言を維持する。
- 管理操作とお気に入りはversion IDがあり、redacted/hiddenでない整合したactiveまたはwithdrawal pendingだけで利用可能とする。管理dialogは表示時に従来どおりlifecycle APIを再取得する。
- `app.js`、追記full renderer、thumbnail full renderer、tree補強、favorites、compact list、削除済みURLの移動先判定は共通モデルを利用する。モデルscript未読込時は旧ロジックへfallbackせず、各操作を安全側へ倒す。
- R1ではversion row/card HTML、class、操作順、CSS、runtime CSS、`renderCharts`代入・capture順、progress final bridge、`mountChartUi`、MutationObserver、requestAnimationFrame、chart-detailの一時DOM移動、favorites再描画経路を変更しない。wrapper整理とDOM部品共通化はR2以降で行う。

## VERSION-TREE-RENDER-CONSOLIDATION R2 共通リンクUI

- `docs/version-link-ui.js`は`window.BmsVersionLinkUi`として`createOriginLink`、`createDownloadControl`、`serializeControl`だけを公開する。browserとNodeテストで同じ実装を使い、状態判定・URL検証は再実装せず、R1の表示モデルをDOMへ変換する責務だけを持つ。
- origin controlはモデルが利用可能な場合だけanchorを生成し、既存の「曲」、`target="_blank"`、`rel="noopener noreferrer"`、title、aria-labelを維持する。download controlはモデルの可否に従い、利用可能時は「DL」anchor、利用不可またはモデル不正時は「DL不可」spanを生成し、disabled anchorやclick無効化を使わない。
- variantは既定、`tree`、`compact`の列挙値だけを扱い、既存の固定class、tree用DL title/aria、compact用class/ariaだけを切り替える。未知variantは既定へ倒し、variantでlifecycle、hidden、DL停止、URLを再判定しない。
- `serializeControl`は共通UIが生成したnodeだけを`outerHTML`へ変換し、nullまたは外部nodeは空文字列とする。textは`textContent`、属性はDOM APIで設定し、利用者入力を`innerHTML`や手動属性文字列へ連結しない。reasonと内部stateはDOMへ出さない。
- app、追記full renderer、thumbnail full renderer、tree補強、compact listは同じモデルをLink UIへ渡す。treeは既存controlと共通controlのserialized DOMが一致する場合は置換せず、差異時だけ置換し、origin欠損・復帰、DL可否遷移を増殖なしで反映する。モデルまたはLink UI未読込時は曲なし・DL不可へ倒す。
- R2では追記・管理・favoriteのDOM、版行全体、favorites/chart-detail経路、CSS、runtime CSS、thumbnail、MutationObserver、requestAnimationFrame、`renderCharts` wrapper順を変更しない。操作DOMの残りの共通化はR3以降で行う。

## VERSION-TREE-RENDER-CONSOLIDATION R3 共通Action UI

- `docs/version-action-ui.js`は`window.BmsVersionActionUi`として`createAppendControl`、`createManagementControl`、`createLifecycleIndicator`、`replaceControlIfChanged`だけを公開する。R1モデルが確定した状態をbutton/spanへ変換し、lifecycle文字列、allowAppend、hidden、download状態、URLを再判定しない。
- append controlは「追記投稿」「追記停止」「旧形式」「追記不可」と、完成版に置き換え済み中間履歴のtitle/class、disabled/aria、chart/version datasetを既存DOMどおり生成する。processing、tombstoned、deleted、unknownなどモデルが操作欄を許可しない状態ではcontrolを返さない。appとthumbnailの基礎rendererは共通UIのplaceholderを使い、追記full rendererとtree補強で最終状態へ置き換える。
- management controlはモデルの`management.visible`だけを表示条件とし、version/chart ID、版ラベル、作者、旧取り下げ状態、追記/DL可否、lifecycle/handling/request mode、予定/投稿日時、取消可否、24時間条件、派生有無の既存datasetを維持する。管理dialogはdatasetだけで操作を確定せず、従来どおりlifecycle APIを再取得する。
- lifecycle indicatorはtreeの自動削除待ち、管理者確認待ち、immediate処理待ち、processing、tombstoned、deletedのbadge/detail/helpを既存classと正式文言で生成する。activeは追加表示なし、unknownは内部値を表示しない。利用者入力と予定日時labelは`textContent`を使い、reasonや内部error codeを表示しない。
- `replaceControlIfChanged`は共通UIが生成した次nodeだけを採用し、既存nodeと`outerHTML`が同一なら維持する。状態変化時の置換、elementからnullの削除、nullからelementの1回挿入を扱い、個別listenerを追加しない。Action UI未読込時は一覧を止めず、固定の「追記不可」、管理なし、lifecycle追加表示なしへ倒し、固定code `VERSION_ACTION_UI_UNAVAILABLE`を1回だけ記録する。
- favoritesの局所再描画は従来の`renderCharts` wrapper順を変えず、`renderWithFavorites`完了後に`mountChartUi`を1回だけ明示実行する。favorite buttonは同じ描画内で先にmount済みのため共通mount側のfavorite処理を無効にし、保存済みサムネイル、mini-view、progress image、overlay、recent badge、`chart-ui:mounted`を再適用する。再帰renderや追加fetchは行わない。
- script順はR1 model、R2 Link UI、R3 Action UI、app、既存renderer群とする。R3では版行全体、favorite button、管理dialog内部、CSS/runtime CSS、MutationObserver、requestAnimationFrame、chart-detail、`renderCharts`代入/capture順を変更しない。

## VERSION-TREE-RENDER-CONSOLIDATION R4A 明示的描画パイプライン

- トップ画面の版描画は`window.BmsChartRenderPipeline`へ集約し、`setBaseRenderer`、`registerDataStage`、`registerPostRenderStage`、`registerMountStage`、`render`、`renderInto`、`getRegisteredStages`だけを公開する。`window.renderCharts`はpipelineが一度だけ設定する同期facadeとし、その他のscriptは代入・capture・wrapper化しない。
- pipelineは`replace/append/detail` modeと、`initial/reload/favorite-filter/append-success/management-refresh/load-more/detail` sourceだけを受理する。不正値は`replace`または`reload`へ正規化し、target、変換前後data、charts、追加描画フラグ、選択chart ID、favorites/mount抑止、今回生成node、stage結果を共通contextで渡す。
- 正式baseは`branch-append-ui.js`の`branch-append-base` 1件とする。data stageは`favorites-filter`、post-render stageは`tree`（100）、`favorites`（200）、`stored-progress-thumbnails`（300）、mount stageは`common-mount`（400）の順で実行する。同順位はname昇順とし、同名登録、base二重登録、初回render後の追加登録を固定error codeで拒否する。
- base、tree、favorites、保存済みthumbnail、共通mountはrequired stageとし、失敗を固定code・stage名だけでconsoleへ記録して呼出元へ伝播する。optional stageはwarning記録後の継続を許可する。ログへ入力本文やDOM本文を出さない。
- 同一targetのrender中に同じpipelineへ再入した場合は`CHART_RENDER_REENTRANT`で拒否し、guardは`finally`で解除する。別targetのdetail描画は許可する。pipeline欠落は読込順契約で防ぎ、base未登録は`CHART_RENDER_BASE_MISSING`として空描画を成功扱いしない。
- `loadCharts`の初期・再読込は`replace`、もっと見るは`append`を使う。appendは既存cardを退避・再生成せず、baseが新batchだけを末尾へ追加し、今回生成したtop-level nodeだけへtree、favorite、thumbnail補強を行う。既存card、event listener、chart重複防止、batch境界表示を維持する。
- favorite-onlyはdata stageで浅いコピーを返し、fetchを増やさない。favorite buttonはpost-render stageで付与し、局所再描画もpipelineへ戻す。detailはfavorite-onlyの絞り込みを抑止し、`renderInto`で`#selectedChartCardSlot`へ直接描画する。最近の投稿用`#chartList`を一時退避・描画・復元には使わない。
- 保存済み進捗thumbnailはpost-render stageだけ、progress画像、mini-view、tree overlay、recent badge、`chart-ui:mounted`は共通mountだけから起動する。1回のpipeline renderにつき各stageと共通mountを1回とし、`chart-detail:rendered`と`chart-list-load-settled`の名前・payload契約を維持する。load-moreの`chart-ui:mounted` reasonは`append-complete`とする。
- `app.js`と`progress-thumbnail-list.js`の旧full rendererはR4Aでは`Legacy`名のprivate関数として残すが、pipelineへ登録せず通常経路から参照しない。progress final wrapper、zero-delay wrapper登録、tree/favorites/detail wrapperは廃止する。旧renderer本体の削除と重複CSS整理はR4Bへ分離する。
- R4Aは既存chart/version DOM、class、dataset、操作順、文言、runtime style、CSS、MutationObserver、resize/delegation listenerを変更しない。compact一覧は独立rendererのため対象外とし、`docs/list.html`と`docs/list.js`を変更しない。

## VERSION-TREE-RENDER-CONSOLIDATION R4B1 到達不能な旧renderer削除

- R4Aで通常経路から切り離した`renderChartsLegacy`と`renderChartsWithProgressThumbnailsLegacy`は、direct/indirect参照、`window`公開、inline handler、event、timer、pipeline登録がないことを確認した上で削除する。旧rendererだけが使用していた`renderEmpty`、`renderEmptyList`、進捗側`makeVersionUiModel`、`versionActionUiUnavailableWarned`も削除する。
- 正式描画経路はR4Aと同じく`favorites-filter`→`branch-append-base`→`tree`→`favorites`→`stored-progress-thumbnails`→`common-mount`とする。base renderer、stageの登録名・順序・required属性、`replace/append/detail`の動作は変更しない。
- `window.renderCharts`、`window.BmsChartRenderPipeline`、`window.mountChartUi`、`window.loadCharts`、`window.rerenderCurrentChartList`、detail/favorite/progressの公開globalと、`chart-ui:mounted`、`chart-list-load-settled`、`chart-detail:rendered`のevent契約を維持する。
- 保存済み進捗model、`applyStoredProgressThumbnails`、progress image mount/scheduler、MutationObserverは現行経路なので削除しない。`branch-append-ui.js`の正式base rendererとcompact一覧は対象外とする。
- chart/version DOM、class、dataset、文言、操作順、CSS、runtime style、listener、observer、responsive/theme仕様は変更しない。script順は維持し、変更した`app.js`と`progress-thumbnail-list.js`だけを`chart-render-cleanup-r4b1-01`でcache bustする。
- R4B1は旧描画コードの除去だけを対象とし、wrapper再導入、renderer統合、Worker/API変更を行わない。CSS/runtime style整理はR4B2へ分離する。

## VERSION-TREE-RENDER-CONSOLIDATION R4B2a CSS回帰基準と所有関係

- 版ツリーCSSは部品ごとに正式所有者を定め、完全重複だけを段階的に除去する。`.thumbnail-cell .progress-thumbnail`の`width`と`max-width`は`branch-tree-list.css`を正式所有者とし、`list-ui-refresh.css`は移行中のレイアウト補正層として`min-width`等の固有補正だけを保持する。
- R4B2aは同値だった`width: 100%`と`max-width: 100%`だけを`list-ui-refresh.css`から除去する。版grid列、actions/thumbnail/graphのgap、未使用selector、tree connector、production JavaScript、favorite/progressのruntime styleは変更しない。
- white/default/dark × 390/760/1366pxの隔離fixtureで、版・各control・thumbnailの件数、computed style、bounding rect、親からのclip量、document横overflow、tree overlay、detail card、compact一覧を変更前後比較する。フォント名、navigation時間、環境依存の微小差は厳密な表示仕様にしない。
- 次の5件はR4B2aで修正しない既知問題であり、正常仕様として固定しない。予期せず解消した場合は既知問題記録を更新し、新しいclipまたは固定色の増加は回帰として扱う。
  - `KNOWN-CSS-001`: 390pxの深い版ツリーでpending lifecycle badgeが右端からクリップする場合がある（R4B2bで修正済み）。
  - `KNOWN-CSS-002`: 390pxの深い版ツリーでprocessing lifecycle badgeが右端からクリップする場合がある（R4B2bで修正済み）。
  - `KNOWN-CSS-003`: darkテーマでも追記停止ボタン背景にlight固定色が残る（R4B2cで修正済み）。
  - `KNOWN-CSS-004`: favorite待機色に固定色が残る（R4B2dで修正済み）。
  - `KNOWN-CSS-005`: detail対象行の背景にlight固定色が残る（R4B2eで修正済み）。
- 既知問題を正常仕様として固定しない。R4B2aの比較は今回の重複除去がそれらを増減させていないことだけを確認し、個別修正は後続Phaseへ分離する。

## VERSION-TREE-RENDER-CONSOLIDATION R4B2b モバイルlifecycleバッジ

- 390pxでは`.version-title-line`を折返し可能にし、`.version-state-badges`を`flex: 1 1 100%`で必要に応じて次行へ移す。バッジ群は複数行へ折返せるが、個々のlifecycleバッジは`white-space: nowrap`を維持し、pill内では改行しない。
- lifecycle配置の正式所有者は`branch-tree-list.css`、色・border・padding・font-size等の視覚スタイル所有者は`version-management-ui.css`とする。版grid列、tree indent、actions/thumbnail gap、production JavaScript、HTML DOMは変更しない。
- `KNOWN-CSS-001`（pendingの右クリップ）と`KNOWN-CSS-002`（processingの右クリップ）はR4B2bで修正済み。grace、manual、immediate、processing、tombstoned、deletedをコンテナ単位で検査し、再発は通常の回帰失敗とする。
- `KNOWN-CSS-003`はR4B2c、`KNOWN-CSS-004`はR4B2d、`KNOWN-CSS-005`はR4B2eで修正済みとし、既知CSS問題warningは残さない。

## VERSION-TREE-RENDER-CONSOLIDATION R4B2c 追記停止ボタンのテーマ配色

- `button.secondary.append-policy-disabled-button:disabled`とそのhover／focus-visible／active状態は`branch-tree-list.css`が対象selectorを所有し、`theme.css`の`--append-disabled-bg`、`--append-disabled-border`、`--append-disabled-text`、`--append-disabled-shadow`を使用する。汎用の`button.secondary:disabled`は変更しない。
- white／defaultは従来の背景とborder-colorを維持する。従来の文字色`#82918d`は背景`#eef3f1`に対して2.93:1だったため、通常文字の最低目標4.5:1を満たす最小調整として専用文字色`#65716e`（4.52:1）を使用する。
- darkは背景`#2b3934`、文字`#9caaa5`、border`#76978b`を使用し、geometryを変えないinset borderで周囲のdark surfaceから識別できるようにする。disabled属性、文言、class、aria、cursor、opacity、focus順、click不可の挙動は変更しない。
- 通常の追記投稿、追記不可、旧形式、中間履歴、投稿管理、DL不可、汎用secondary disabled、withdrawal action、lifecycle badgeは対象外とする。`KNOWN-CSS-004`はR4B2d、`KNOWN-CSS-005`はR4B2eで修正済みとする。

## VERSION-TREE-RENDER-CONSOLIDATION R4B2d favorite静的CSSとテーマ配色

- favorite filter button、versionごとのfavorite button、favorite状態の版ラベル色、640px以下のfavorite filter幅は`favorites-list.css`を正式所有者とする。`.list-toolbar`の共通`display`、`align-items`、`gap`、`justify-content`は引き続き`style.css`が所有し、重複させない。
- favorite配色は`theme.css`の`--favorite-filter-*`と`--favorite-star-*` semantic tokenを使用する。white／defaultは従来値を基準とし、星glyphのcontrast不足だけを最小調整する。darkはdark surface上のidle／hover／active配色へ切り替え、light固定背景と`#b6c0c9`固定待機色を使用しない。
- `favorites-list.js`はfavoriteのlocalStorage、filter、data/post-render stage、button生成、aria、同一version同期と局所再描画だけを所有する。`injectStyles`、`#favoriteListStyles`、favorite用`createElement("style")`を廃止し、favorite runtime styleは0件とする。progress runtime styleは後続Phaseまで1件を維持する。
- `index.html`は`theme.css`の直後、`favorites-list.js`の実行前に`favorites-list.css`を読み込む。R4B2dで変更するtheme CSS、favorite CSS、favorite JavaScriptだけに`favorite-theme-r4b2d-01`を使用し、`list.html`は変更しない。
- filter文字は4.5:1以上、星glyphとfocus indicatorは3:1以上を目標とする。選択状態は色だけでなく`★`、`is-active`／`is-favorite`、`aria-pressed`でも識別し、favorite-only切替で追加fetchを行わない。
- `KNOWN-CSS-004`はR4B2d、`KNOWN-CSS-005`はR4B2eで修正済みとし、再発は通常の回帰失敗にする。既知CSS問題の残件はない。

## VERSION-TREE-RENDER-CONSOLIDATION R4B2e 選択中detailのテーマ配色

- 選択中detailの構造・selectorは`chart-detail-link.css`が所有し、テーマ別の値は`theme.css`の`--detail-section-*`、`--detail-target-*`、`--detail-target-badge-*`が所有する。heading／recent link、通常／error／success status、row focusは既存の`--primary-hover`、`--muted`、`--danger`、`--success`、`--primary`を使用し、JavaScriptでテーマ判定しない。
- white／defaultはsection背景`#f3f8f6`、target背景`#e9f6f1`、accent`#23806f`、badge背景`#ffffff`と文字`#155f51`を維持する。従来のtarget／badge border `#79a99f`は背景に対して3:1未満だったため、同系色の`#6a948a`へ限定調整して3:1以上を確保する。
- darkはsection背景`#17231f`とborder`#587168`、target背景`#203c33`、accent`#63b99b`、inner border`#76978b`、badge背景`#26342f`と文字`#d4e4de`を使用する。link／status／badge文字は4.5:1以上、target accent／border／focusは3:1以上を満たす。
- 390pxで絶対配置の「選択中」badgeがお気に入り操作へ重なっていたため、640px以下だけbadgeの`top`を44pxへ移す。row／sectionの高さ・幅、grid、gap、DOM、lifecycle／favoriteの所有CSSは変更せず、760pxと1366pxのbadge位置も変更しない。
- detail URL、target切替、append-success、management-refresh、lifecycle／favorite併存、render pipeline、compact一覧、production JavaScript、progress runtime style、追記batch境界は変更しない。`chart-detail-link.css`と`theme.css`だけを`detail-theme-r4b2e-01`でcache bustする。
- `KNOWN-CSS-005`はR4B2eで修正済みとし、darkでlight固定section／target／badge色へ戻る場合、contrast不足、badge重なり、clip、横overflow、既知warningの再発を通常の回帰失敗にする。`KNOWN-CSS-001`～`005`はすべて修正済みである。

## VERSION-TREE-RENDER-CONSOLIDATION R4B2f progress画像thumbnail静的CSS

- `.progress-thumbnail-image-wrap`、`.progress-thumbnail-image`、`.thumbnail-cell .progress-thumbnail-image-wrap`、empty時の`.progress-thumbnail-value`、640px以下の画像枠幅は`progress-thumbnail-list.css`を正式所有者とする。高さ38px、最大幅220px、最小幅96px、`object-fit: contain`、`overflow: hidden`とmobileの`max-width: none`を従来どおり維持する。
- 画像枠の配色は`theme.css`の`--progress-image-bg`、`--progress-image-border`、`--progress-image-empty-text`を使用する。white／defaultは背景`#f4f7f9`とborder`#dfe6ec`を維持し、従来のempty文字`#8a96a3`は背景比2.80:1だったため、近似色`#66727f`（4.56:1）へ限定調整する。
- darkは背景`#17231f`、border`#587168`、empty文字`#b8c7c1`を使用する。empty文字は9.24:1、borderと背景は3.07:1を確保し、画像そのものへfilterやopacityを適用しない。
- `progress-thumbnail-list.js`は進捗model、canvas／SVG、動的inline CSS custom property、画像URL解決、load／error／fallback、再mount、MutationObserver、requestAnimationFrame scheduler、公開global、`stored-progress-thumbnails` post-render stageだけを所有する。`ensureProgressImageThumbnailStyle`と`#progress-image-thumbnail-style`を廃止し、production runtime `<style>`はfavoriteとprogressを含め0件とする。
- `index.html`は`theme.css`→`favorites-list.css`→`progress-thumbnail-list.css`の順でhead内に読み込み、progress JavaScriptより先に適用する。R4B2fで変更するtheme CSS、progress CSS、progress JavaScriptだけに`progress-style-r4b2f-01`を使用し、`list.html`は変更しない。
- 画像load成功、同一src再mount、URL変更、decode error、map fallback、empty、URL欠落、不正画像source、blob拒否、favorite-only、detail再描画、load-moreの既存契約を維持する。CSS移設によりObserver callback、scheduler、pipeline stage、版行geometry、lifecycle／favorite／detail表示を増減させない。

## SECURITY-HASH-DOMAIN-SEPARATION

- 永続的なsecurity hashはHMAC-SHA-256とし、key versionは整数で管理する。version 1は旧共通鍵方式、version 2は用途別HMAC方式である。新規書込みはversion 2だけを使用し、旧共通鍵によるfallback、previous key、dual-readは設けない。
- Secretは`PASSWORD_HASH_SECRET`（管理パスワード）、`ABUSE_HASH_SECRET`（IP／UA fingerprintとhash BAN）、`WITHDRAWAL_IDEMPOTENCY_SECRET`（取り下げ冪等性）へ分離する。domain labelはそれぞれ`password`、`abuse-subject`、`withdrawal-idempotency`とし、messageへservice名、domain、key version、canonical inputを区切って含める。
- `versions.password_hash_version=1`の管理パスワードはsecurity cutover時に失効し、新Secretでは検証しない。利用者操作には`MANAGEMENT_PASSWORD_EXPIRED`を返し、ADMIN_TOKENによる既存の管理者経路を維持する。plaintextがないため自動再hashは行わない。
- `post_logs.fingerprint_hash_version=1`は新しいrate limit集計へ含めない。cutover直後はfingerprint単位のrate limit履歴が実質リセットされ、旧ログは通常cleanupまで監査用に保持する。
- IP／UAのBANは投稿ログのfingerprintと同じ`abuse-subject` domainを使用する。Migration 0010はversion 1のhash BANを再hashせず無効化し、file SHA-256 BANはそのまま維持する。管理APIは旧鍵BANを`legacyKeyInvalidated=true`で識別でき、新しいhash BANだけをversion 2で照合する。
- `version_withdrawals`はidempotencyとrequester fingerprintに別々のversion列を持つ。version 1のterminal行は監査用に保持するが、新しい冪等性照合はversion 2だけを対象とする。version 1の`pending`または`processing`が1件でも存在する間はcutoverを禁止し、既存lifecycle処理で安全な状態へ解消する。
- `delete_requests`のfingerprintもversion管理する。旧行はversion 1として保持し、新規行だけversion 2で記録する。公開レスポンスへhash値、Secret値、fingerprintを追加しない。
- cutover preflightはローカル`node_modules/wrangler/package.json`の`bin`を解決し、`process.execPath`からWrangler JavaScriptを引数配列・`shell=false`・timeout付きで実行する。Migration 0010前でもwithdrawalのpending/processing件数は常にCOUNTし、remote Secret名はproductionの`secret list --format json`だけから取得する。candidateの必須Secretは`wrangler.toml`の`secrets.required`、`versions upload`、`versions view --json`、preview runtimeで別途検証し、latest-version secret listへ依存しない。

## VERSION-COMMENT-PROGRESS-01 公開版コメントと進捗ヒント

- 公開中の各versionは投稿者コメント全文、公開コメント件数、最新公開コメントを表示できる。一覧では投稿者コメントを最大2行、最新公開コメントを最大1行にまとめ、長文は小さな「全文を見る」表示を含む共通dialogから確認する。改行と長い連続文字を保持し、本文は常にplain textとして扱う。
- 共通dialogは曲名、差分名、版、作者、投稿者コメント、公開コメントを表示する。公開コメントは古い順、20件単位で読み込み、500 Unicode code point以内の本文を二重送信なしで投稿する。成功時は再読込せず一覧、件数、最新previewを更新する。
- `version_comments`はversion、本文、作成日時、version 2のIP／UA fingerprint、非表示状態だけを保持する。公開APIへfingerprint、hash version、非表示理由を返さない。versionの完全削除時は対応コメントも削除し、非表示コメントは件数、最新、一覧のすべてから除外する。
- 公開コメント投稿は公開可否を書込み直前にも確認し、既存の`ABUSE_HASH_SECRET`によるfingerprintとactive BANを適用する。投稿制限は同一IPにつき3件/10分・10件/1時間とし、UAを集計条件に含めない。制限の再確認とコメントINSERTを同じSQL文で原子的に実施し、並行送信時も上限を超えないようにする。設定不足やDB失敗はfail closedとし、本文、IP／UA、hash、Secretをログへ出さない。migrationや追加Secretは不要。
- `/api/charts`、chart detail、`/api/versions`は既存SQL内で`commentCount`と`latestComment`を集約し、画面からversion単位の追加HTTP requestを行わない。旧Worker payloadで集約値がない場合は件数0、最新なしとして後方互換表示する。
- 初回投稿と追記投稿の進捗マップは、解析済み・編集可能・今回の塗りが0件の場合だけ中央へ「ここをドラッグ」を表示する。1件以上の塗り、drag中、没譜面、完成版固定、解析中、解析失敗、map利用不可では非表示とし、全消去で0件へ戻ると再表示する。hintは`pointer-events:none`で座標判定へ影響しない。
## SUBMISSION-STATUS-ADMIN-CORRECTION-01

- 初回投稿の投稿状態は「制作途中」「完成版（初回は選択不可）」「完成済み没譜面」の3行で表示する。制作途中は `is_rejected=0`、`completed_at=NULL`、`progress=0～99`、`allow_append=1` とする。完成済み没譜面は `is_rejected=1`、`completed_at=NULL`、`progress=100` とし、追記受付を選択できる。
- 初回の通常完成版は拒否し、通常完成版は追記投稿からのみ作成する。追記投稿では制作途中と完成版を選択可能にし、没譜面を拒否する。完成版から制作途中へ戻す際と、初回の完成済み没譜面から制作途中へ戻す際は、選択前の進捗マップsnapshotを復元する。
- 管理ページは認証済み管理者へversionの投稿状態確認一覧を提供し、制作途中・完成版・完成済み没譜面への手動補正を許可する。hidden、file削除済み、withdrawal pending、processing、tombstoned、deletedは補正不可とする。
- 管理補正は `expectedUpdatedAt` で競合を検出し、対象version、共通progress map正規化、chart全体のcompletion collapse再計算、chart更新時刻、`admin_logs`を単一D1 batch transactionで更新する。失敗時は部分更新を残さない。
- 要確認候補は、rejectedとmap進捗、未完成と100%、完成と100%未満、rejectedとcompletedの重複、rejectedと100%未満、保存progressとmap算出progressの大幅差をread-onlyで判定する。旧形式・解析不能mapは判定不可として断定しない。
- RC★／RC★★ HTMLはheaderの切替navと別groupに、公開トップへ戻るabsolute URLを1件表示する。error HTMLにも同じ共通helperのリンクを表示し、JSON feedは変更しない。
- 新しいD1 Migrationは追加せず、既存versions列・version_withdrawals・admin_logsを使用する。

## PUBLIC-UI-REFINEMENT-01

- 共通headerはリサイクルセンター、RC★、RC★★、使い方、投稿する、投稿一覧、更新履歴、テーマを判別できる順で表示し、RC★とRC★★を独立リンクとして維持する。現在地は文字色と下線で示し、1024px以下ではkeyboard操作可能なmenuへ切り替える。
- トップは「BMS差分共有サイト」「未完成譜面・没譜面を共有する」を主情報とし、差分投稿だけをprimary CTAにする。最近の投稿の取得件数、追加読み込み、全件リンク、chart指定表示は変更しない。
- 投稿フォームは譜面ファイル、楽曲情報、差分情報、進捗と投稿状態、投稿後の管理、内容確認の6区分とする。サブタイトル、サブアーティスト、原曲配布URLは任意項目detailsへ置き、解析または入力で値がある場合は開く。
- 内容確認にはファイル名、曲名、差分名、作者、難易度、投稿状態、進捗、追記受付、管理パスワードの設定有無だけを表示する。パスワード本文は表示しない。変更操作は対象fieldを表示してfocusする。validationは上部summaryとinline errorを併用し、summaryから対象fieldへ移動できる。
- 公開版の操作名は「原曲」「DL」「追記投稿」「コメント」「投稿操作」とする。投稿操作dialogの見出しは「投稿後の操作」とし、管理者用機能と区別する。DL表記とリンクは維持する。
- 独立投稿一覧は検索、3段階の主状態、完成済み選択時だけ表示する3種の副状態、並び順、お気に入りを常時表示し、期間はdetailsへ置く。既存status parameter 5値とURL互換を維持し、適用中条件は個別解除と一括解除ができるchipで示す。
- 独立投稿一覧の結果は投稿日、譜面、難易度・作者、進捗、コメント、操作の6領域とする。件数summaryは「件」に統一し、操作領域にDLを直接表示する。
- 使い方は「このサイトでできること」「最短手順」「詳しい使い方」「投稿管理」「安全案内」の順とし、拡張子はbms・bme・bml・zipの小文字を維持する。更新履歴はdata-copy-entry付きの新しい順flat listを維持する。
- RC★／RC★★ HTMLはトップへ戻る、表名、RC切替、テーマの順にheaderへ置く。「原曲」「DL」「コメント」を表示し、JSON取込リンクをdetailsへまとめる。JSON feed、ETag、HEAD、難易度分類は変更しない。
- 公開UIはsystem fontとgreen accentを維持し、body 16px、主要文字14px以上、desktop操作40px以上、mobile操作44pxを基本とする。API schema、D1、R2、Secret、投稿状態logicは変更しない。

## PUBLIC-UI-REFINEMENT-PATCH-02

- トップheroは「全差分作者が求めていた」「没譜面・未完成譜面の専用投稿サイト」「追記機能・難易度表機能つき」の従来構成へ戻し、主要導線を「差分を投稿する」「投稿一覧を見る」「概要＆使い方」とする。
- 公開版の操作名は「原曲」「DL」「追記投稿」「コメント」「削除」とし、「投稿操作」は使用しない。操作部は原曲／DL、追記投稿、コメント／削除の2列3段gridを基本とする。削除確認では実行をdanger、キャンセルをneutral surfaceとして区別する。
- 独立投稿一覧でも5操作を表示する。追記投稿は対象版の詳細へ移動し、削除は共通削除確認dialogを使用する。完成済み副状態rowは非表示時も同じ高さを予約し、状態切替でviewport位置を変えない。
- 使い方と更新履歴は共通の`114ch`上限を使用し、狭幅ではviewportへ収める。本文leadは`88ch`を上限とする。
- 投稿フォームは初期状態で譜面ファイルsectionだけを表示し、ファイル選択時点で楽曲情報以降の5sectionを表示する。解析失敗時も選択が維持される限り後続入力を隠さない。resetまたはファイル解除時は再び隠す。
- 投稿フォームのsection背景は共通surfaceへ統一し、section間は単一の下線だけで区切る。操作領域と内容確認だけを`surface-muted`とし、作者欄だけの背景・左線・全周枠を設けない。
- 想定難易度pickerは選択前後とも常時展開し、compact summaryへ切り替えない。選択値は同じpicker内のpreviewだけを更新する。
- RC★／RC★★の投稿者コメントは吹き出し記号`💬`で表示し、`aria-label="コメント"`、desktop 40px以上、mobile 44px以上、hover／focus／active状態を備える。API schema、JSON feed、D1、R2、Secret、投稿ロジックは変更しない。

## PROGRESS-MAP-POINTER-UI-01

- 投稿フォームのファイル選択後sectionは160msの表示アニメーションを維持するが、終了後に`transform`を保持しない。進捗マップのtooltipと右クリックpopoverはviewport基準の`position: fixed`を維持し、小節・時間・ノーツ情報をpointerから12pxの近傍へ表示する。viewport端では既存どおり反転または10px margin内へ収める。
- 投稿状態の「制作途中」「完成版」「完成済み没譜面」は、各選択labelへ`padding-inline-start: 5px`を付け、radioと選択row左端の間隔を確保する。rowのgrid、説明、badge、disabled条件、44px操作高は変更しない。
- 公開更新履歴へ2026/08/05の投稿フォーム操作性改善を追加する。API schema、Worker処理、D1、R2、Secret、投稿状態ロジック、進捗マップ保存形式は変更しない。

## PUBLIC-LIST-DENSITY-PATCH-01

- トップページの最近の投稿、chart指定detail、お気に入り絞り込み、管理後の再描画、および`list.html`は、日時、譜面情報、難易度・作者、進捗、コメント、操作をdesktopで横方向に配置する。進捗とコメントは別columnとし、情報、状態badge、進捗thumbnail、favorite、操作を削除せず、技術IDは新たに表示しない。
- 760px以下はcardへ移行し、390pxを含むmobileでは2列を基本として追記投稿だけを全幅にできる。desktopの版操作は`VERSION-ROW-LAYOUT-PATCH-02`に従って固定2段、mobile操作は44px以上、`white-space: nowrap`、`min-width: 0`を維持する。
- desktopの通常行はコメントなし108px以内、コメントあり132px以内、長文140px以内を原則とし、固定heightは使わない。row paddingは10～14px、列gapは12～18px、inner gapは3～7px、metadataとcommentのline-heightは1.35～1.5とする。
- 投稿者コメントは最大2行、最新コメントは最大1行とし、どちらもない場合はcomment領域を非表示にする。全文とコメント一覧は既存dialogで確認し、in-place投稿後は空領域を復帰させず対象行だけを更新する。
- 一覧上の削除はdanger outline、確認dialogの実行だけをdanger塗りつぶし、キャンセルをneutralとする。API、Worker、D1、R2、Secret、投稿・取り下げ・削除ロジック、progress map形式は変更しない。
- 2026/08/05更新履歴には、進捗tooltip、投稿状態radio余白、投稿カード・一覧行の密度改善の3項目を掲載する。

## PUBLIC-COMMENT-ACTION-BALANCE-01

- トップページの投稿カード、chart指定detail、favorite／management後の再描画、および`list.html`では、desktopのコメント領域を`minmax(300px, 1.5fr)`相当、操作領域を内容幅とし、1366px以上でコメント領域を操作領域より広くする。1024px付近でもコメントを280px以上確保しつつ操作列の最小幅を190pxまで縮め、操作を最大2段まで折り返し、進捗thumbnail幅は維持する。
- 投稿者コメント本文は15px、line-height 1.55、最大2行、ラベルは12.5px相当とする。最新コメント本文は13.6px相当、line-height 1.45、最大1行とし、長い連続文字は`overflow-wrap:anywhere`で処理する。「全文を見る」は独立した大きな行やabsolute overlayにせず、本文直下の小さいinline linkとして表示する。
- desktop操作は固定2段grid、gap 6px、button内容幅とする。原曲↗、DL、追記、💬と件数、削除を32～34px高、13～14px、左右padding 8～11px、角丸5～6pxで表示し、各操作へ`width:100%`を指定しない。追記のaccessible nameは「追記投稿を開始」、コメントは件数を含む「コメントを開く」表現を維持する。
- 760px以下は2列を基本とするgridへ切り替え、操作高44px以上と`width:100%`を適用する。独立一覧の「操作」field labelはgrid itemにせず非表示とし、`origin / download`、`append`、`comment / delete`の明示的な2列だけを生成する。削除は一覧でdanger outline、確認dialog実行時だけdanger塗りつぶしを維持する。API、Worker、D1、R2、Secret、投稿・コメント・削除処理は変更しない。

## VERSION-ROW-LAYOUT-PATCH-02

- desktopの版一覧は、ツリー余白、版、難易度、作者、進捗、進捗サムネイル、コメント、操作の8列を見出しと各行で共有する。見出しは各列の明示classで配置し、`nth-child`へ依存しない。見出しと行は同じ列定義、column gap、左右padding、box sizingを使用する。
- desktopの操作は`origin / download / append`と`comment / delete`の固定2段gridとし、1段や3段へ自動変形させない。操作列は185～215px相当、操作高32～34px、gap 6pxとする。原曲がない場合もDL、追記、コメント、削除のgrid areaを維持する。760px以下は44px以上の2列card操作を維持する。
- 投稿者コメントの可視ラベルは表示せず、左accentと引用記号を備えた15px・最大2行のquote表現とする。最新コメントも可視ラベルを表示せず、区切り線と`aria-hidden`の吹き出し記号を備えた13～14px・最大1行のreply表現とする。両方の種別名は`visually-hidden`要素とbuttonのaccessible nameで保持する。
- 1366px付近では進捗サムネイルを210～260px、コメントを280～360px、操作を185～215pxの目安とし、コメント列を操作列より広くする。1024px付近でもサムネイル170px以上、コメント220px以上を確保し、各grid子へ`min-width:0`を適用して横overflowを出さない。
- コメントmodal、投稿後のin-place更新、favorite、lifecycle、DL、追記、削除の可否、API、Worker、D1、R2、Secret、投稿データは変更しない。

## PUBLIC-UI-TOUCHUP-AND-CHANGELOG-03

- 投稿者コメント本文は14px、font-weight 500、line-height 1.5、最大2行とする。最新コメントの13～14px・最大1行との差を維持しつつ、左accentを2pxへ抑え、本文が一覧全体で強くなりすぎない表示にする。全文表示dialogとplain text処理は変更しない。
- 進捗表示は共通Version UI Modelが`progress`、完成状態、没譜面状態から`incomplete`、`completed`、`rejected_completed`を決定する。0～99%は状態にかかわらず通常進捗色、100%かつ`completed`または`rejected_completed`だけを完了色とする。没譜面は進捗色とは別の状態badgeを維持し、top／chart detail／独立投稿一覧で同じ判定を使用する。
- 版一覧のheaderとrowは同じ明示的grid列を維持する。進捗見出しはpill中央へ合わせ、操作見出しは右側へ32pxの内側余白を設けて固定2段button groupの視覚中心へ合わせる。版、難易度、作者、サムネイル、コメントの実データ位置は変更せず、`nth-child`へ依存しない。
- 独立投稿一覧のdesktopはコメント列を`minmax(320px, 1.75fr)`、操作列を`max-content`とし、操作cellも内容幅へ縮める。5操作の固定2段、32px高、gap 6pxを維持し、820px以下は2列・44px以上・全幅へ戻す。
- 公開更新履歴へ2026/08/07のコメント・進捗・一覧表示改善を追加する。2026/08/05には未記載だった投稿フォームの段階表示を追記し、既存の公開内容や運用トラブルを重複掲載しない。Worker、API、D1、R2、Secret、production dataは変更しない。

## PUBLIC-UI-TOUCHUP-AND-CHANGELOG-03-PATCH1

- 独立投稿一覧は投稿日、譜面、難易度・作者、進捗、コメント、操作の6列をheaderとrowで共有し、進捗badgeとcomment blockを兄弟要素として別columnへ配置する。表示順は常に進捗、コメントとする。top／chart detailの版、難易度、作者、進捗、進捗サムネイル、コメント、操作の既存順序も維持する。
- 進捗badgeは0～99%を灰緑系のsubdued色、100%かつ`completed`または`rejected_completed`を黄色系の完了色とする。99%は完成fieldがあっても完了色にせず、状態未確定の100%も通常色とする。没譜面は別の状態badgeで補助し、進捗色の判定は共通Version UI Modelへ集約する。
- 独立一覧のheaderとrowは同じCSS grid変数と明示的な`list-heading-*` classを使用する。投稿日、譜面、難易度・作者、コメントは内容開始位置へ、進捗はpill中央へ、操作は2段button groupの視覚中心へ合わせる。branch treeもheaderとrowの左右paddingおよびgrid定義を一致させ、1024pxではコメントを230px以上確保する。
- desktop一覧は進捗へ70px、コメントへ`minmax(360px, 2.1fr)`、操作へ`minmax(154px, max-content)`を割り当てる。操作列の最小幅を実button群に合わせることでheader／data rowの列幅を一致させ、余白は最小限にする。1180px未満は進捗を独立行領域、コメントを広い領域として維持し、820px以下では進捗、コメント、操作の順でstackする。コメント2行／最新1行、操作2段、mobile 44px以上を維持する。
- Worker、API、D1、R2、Secret、production data、投稿・管理処理は変更しない。

## APPEND-DROP-FORM-REVEAL-01

- 追記投稿中にドロップゾーンへ有効な譜面ファイルを1件投下した場合、追記用ファイル解析と共通投稿フォームのfile change処理を両方実行する。追記側のlistenerは同一要素に登録された後続listenerを遮断しない。
- 共通投稿フォームはfile inputへファイルが設定されたchangeで、`data-post-requires-file`を持つ楽曲情報、差分情報、進捗と投稿状態、投稿後の管理、内容確認の5sectionをすべて表示し、`has-selected-chart-file`をformへ付与する。クリック選択とdrop選択、新規投稿と追記投稿で同じ表示規則を使う。
- 追記用BMS解析、進捗map互換性検証、親version引継ぎ、append submit interceptionは維持する。Worker、API、D1、R2、Secret、production dataは変更しない。

## RELATED-SITES-01 他サイト

- 公開ページの共通ヘッダーは「更新履歴」とテーマの間に「他サイト」を表示する。トップ、投稿一覧、使い方、更新履歴から `docs/links.html` に移動でき、現在地は `aria-current="page"` で示す。
- 「他サイト」には不放逸とAI差分庫の名称、一言説明、各トップへの直接リンクを掲載する。リンクは同じタブで開き、テーマ設定や投稿情報をURLに追加しない。既存の文章編集ブロックは変更しない。
- 1024px以下では従来のメニューを使い、端末を横向きにしたときなど高さが足りない場合はメニュー内を縦にスクロールできる。
