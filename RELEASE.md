# こみちライフ v3.0　本編と復旧手順

2026-12-30 切替。旧版の復旧点は backup/before-v3-3c7aea5。旧 main は 3c7aea5037b77c1042eac1218087bfadc19f517c。開発用は integration/komichi-v3-life の v3-life/、配信用候補は release/v3-life-rc1。配信候補の index.html は生成物。両ブランチをまとめて main にマージしない。移行後の正本は本編側のコードと STATUS.md。旧候補の再生成で移行後の修正を上書きしない。

## 再現
開発用ブランチの v3-life で、基準の main と同じ index.html、assets/sprites-data.js が親にある状態で実行する。出力先は存在しないディレクトリを指定する。
```sh
python3 build.py
python3 release-test.py
python3 release.py ../../komichi-v3-output
```
release-test.py は一時ディレクトリで統合、転送、7日間、交差、座席、旧版への復帰、初回案内の分岐を検査する。画面・DBは模擬。release-browser.py はローカル検査専用で独立したテストキーを使用。出力先の seed.html を localhost で開く。テスト用ページを配信しない。

## 初回移行と配信時の確認記録
1. main の最新SHAと差分を確認。変更があれば取り込んで作り直す。自動配信設定を確認する。旧版のJSONと画像を保全。legacy-export.html は旧版本編と同じオリジンで利用する専用の読み取りページ。ファイルは非公開で保管する。
2. iPhone Safariで確認。初回は旧版がある場合のみ案内。確認画面で日付、住人、残高、関係、画像枚数を照合。旧版のタブを閉じたうえで確定する。初回の引き継ぎでは旧版の保存時刻からの留守進行を省略。旧版データなしの新規起動と、次回起動で案内が再表示されないことも確認する。後からは住人管理の保存・復旧にある「旧版から引き継ぐ」を使用。
3. 実データで部屋絵、立ち絵、勤務・給与、帰宅、日記、着席、ピンチ、バックグラウンド復帰、JSON再復元を照合。画像DBが開けない場合は中止。旧版の通常JSONには部屋絵がない。上限32MiB。旧版と異なるブラウザやホーム画面では保存場所が異なる場合がある。
4. 切替は単独コミット。index.html、assets/v3/、legacy-export.html を配信。旧版と共用する assets/sprites-data.js は維持。切替後に実機で動作を確認。

## 切り戻し
- 旧版は komichi-life-save-v1 と komichi-life-images、試験は komichi-life-iso-trial-v1 と komichi-life-iso-images、本番候補は komichi-life-v3-save-v1 と komichi-life-v3-images。各保存に .backup と .before-import がある。画像を含む旧版データを変更・消去しない。
- 問題があれば新しい街のJSONも可能な限り書き出し、切替コミットだけを revert し再配信する。強制pushやブラウザのサイトデータ消去をしない。旧版で最後に保存した日付と残高を照合する。移行後の進行は旧版には反映されない。新しい保存先は残して再切替時に使う。
