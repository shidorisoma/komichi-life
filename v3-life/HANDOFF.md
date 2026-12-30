# こみちライフ v3.0　Muse・ChatGPT 共同作業メモ

2026-12-30 時点。本編移行前の統合候補。基準は shidorisoma/komichi-life の main 3c7aea5037b77c1042eac1218087bfadc19f517c。ルートの index.html は旧本編のまま。このブランチをマージしても本編の切替にはならない。

## 最初に
1. ルートの STATUS.md とこのファイル、直近のコミットを確認する。コードとテストを優先する。基準以後の main の差分を確認してから取り込む。
2. 移行後は各自、最新の main から作業別にブランチを作り、作業範囲・対象ファイルを共有する。共通エントリや保存処理は担当を分け、同じ範囲の同時変更を避ける。コードと STATUS.md の変更を同じコミットにまとめ、テスト結果・未確認事項・次の担当を記す。強制更新はしない。
3. この候補では v3-life/ が作業ルート。dist/life/index.html は生成物。baseline/index.html は基準本編の固定コピー。build.py の元コード置換は行番号依存。元を入れ替える場合、ハッシュだけ更新せず置換位置、処理順、保存キーを再確認する。公開版への統合時は生成物を本編に丸ごと上書きせず、相対パスと追加変更を照合して統合し、以後の正本を一本化する。

## 再現・検証
Python 3 と Node.js 24 を使用。追加パッケージ不要。リポジトリのルートから実行する。

```sh
cd v3-life
python3 build.py
git diff --exit-code -- dist/life/index.html
for t in check crowd junction integration transfer week legacy-test; do node "$t.cjs" || exit 1; done
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

ブラウザで http://127.0.0.1:8080/life/ を開く。/ は歩行試験、/map.html は素材地図。既存の本編用ポートとの共用を避ける。保存データ、認証情報、個人の画像はコミットしない。

- dist/town.js は個別PNGを内包したカタログと配置。承認済み980配置を維持。dist/town-layout.json、dist/map.html と同時に検査。dist/walk.js は通行判定と経路探索。adapter.js は投影・描画。traffic.js は進路・交差・出発待ち。migration.js は勤務の引き継ぎ・復元前の表示。build.py は本編との接続。dist/sprites.js は本編と同じ画像データ。
- check は22地点間462経路と配置、crowd は橋・9人の着席、junction は交差・出発・住宅案内、integration は旧形式と24時間、transfer は読込・勤務・収支・破損・容量不足・留守進行、week は9人で毎日再読込する7日間の試験。Nodeの模擬画面と人工セーブを使用。実機試験は別。乱数で行動が変わるため失敗時は直前の行動、経路、時刻、取引履歴を記録する。

## 移行・切り戻し
- 本編 localStorage は komichi-life-save-v1、試験は komichi-life-iso-trial-v1。どちらも JSON v5。地図は16から301へ。試験の IndexedDB は komichi-life-iso-images。別オリジンの端末データは自動移行されない。
- 本編で画像を読み込んだ後に「現在の街を書き出す」でJSONを保全。試験版の住人管理から保存・復旧を開き、ファイルを選択。住人名、残高、関係、ログの件数を照合。復元確定まで書き込まない。試験版内の復元前控えは .before-import の1世代、直前保存は .backup。試験版のJSONを本編に逆輸入しない。部屋絵も必要なら下記の専用ページで書き出す。実機要検証。
- 屋外散歩や席は旧座標を破棄し再選択。世帯は維持し11戸で5棟の入口を共用。店内勤務の給与は退勤時、屋外仕事は新経路で検査する。混雑の全条件を保証しない。
- 本番切替は持ち主ちゃんの指示後。切替前の main のSHAと配信設定を記録し、旧セーブを保持したまま別キーで移行。検証対象は実機Safariのピンチ・ドラッグ・ホーム復帰・日付境界・部屋と住人画像・保存容量・復旧。異常時は移行を中断し切替コミットを revert、旧キーで再開する。新規進行を旧版に逆変換する仕組みは未実装。

## 画像を含む移行（2026-12-30）
- 旧本編の通常JSONには部屋の画像が入らない。画像込みで移す際は本編切替の前に、同じオリジンで legacy-export.html を配信し、同じ端末・ブラウザで本編を保存して閉じてから書き出す。未配信。GitHubのファイル表示やSitesからは旧データを参照できない。書き出しページは旧キーの読み取り専用。旧DBがない場合は中止する。個人のJSONはGitHubに置かない。
- images.js と legacy-template.html を元に build.py が試験版と旧版用ページを生成。上限32MiB。画像は端末内で処理。試験版では復元ごとに別の imageScope で画像を書き込み、完了後に保存先を切り替える。前回復元前のJSONに対応する画像を保持。通常の自動保存は同じ画像領域を参照するため、画像編集前の状態は編集前にファイルに書き出して保管する。復元を繰り返した場合の古い画像領域の回収は未実装。
- node legacy-test.cjs は読み取り専用の模擬DB。実ブラウザでは python3 browser-test.py でローカル専用の dist/life/test.html を生成し、localhost の /life/test.html で PASS を確認。別キーでテスト画像を使用。生成した test.html は配信・コミットせず検証後に消す。公開前にSafari実機でファイル保存と選択、端末容量、旧本編からの移行を確認する。
