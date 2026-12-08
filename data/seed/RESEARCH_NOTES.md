# 豆乳ビスケット シード調査メモ（2026-10-16 時点）

## 1. 調査方法と重大な制約

- **この環境では Web ページ本文を直接取得できませんでした。** kaldi.co.jp、web.archive.org、news.yahoo.co.jp、news.allabout.co.jp、ameblo.jp、trilltrill.jp などはどれも、WebFetch／curl の段階で DNS エラーまたはプロキシ拒否（403）になりました。この環境のネットワークポリシーで許可されていないホストと思われます。
- そのため、**すべての値は Web 検索ツール（WebSearch）が返した「タイトル・URL・要約・抜粋引用」から拾ったもの**です。一次ページを開いて目で確かめた値は 1 件もありません。
  - 検索ツールの要約は自動生成で、抜粋の引用元が明示されないこともあります。実際、宇治抹茶の枚数を「7枚」とする回答と「9枚」とする回答が出るなど、揺れがありました。
  - CSV の `confirmed` は「検索結果の抜粋・要約で、情報源にそう書かれていると示されたもの」という意味です。**ページ本文で検証した `confirmed` ではありません。**
- 公式 X（@KALDI_webshop）の投稿日時は、ステータス ID（Snowflake）から算出しました（例: 1782605393279221944 → 2024-04-23 12:00 JST）。
- ameblo 記事の時期は、記事 ID の並び（例: 12730283794 がプリンの 2022 年 3 月頃、12960308207 が宇治抹茶の 2026 年 3 月頃）から推定しました。この方法で決めたものはすべて `estimated` とし、notes に記載しています。
- 実施した検索はおよそ 45 回です。対象は、フレーバー別・年別・アソート別、福袋、公式 X です。

## 2. 情報源の信頼度

| 区分 | 例 | 信頼度 | 備考 |
|---|---|---|---|
| 公式オンラインストア商品ページ | kaldi.co.jp/ec/pro/disp/1/<JAN> | 高（ただし時期不明） | 1 つの JAN ページが年をまたいで使い回され、表示価格は**最新の販売期のもの**になる。年の特定ができない。旧価格が残っている例もある（マロン 241 円／312 円）。 |
| 公式キャンペーンページ | kaldi.co.jp/campaign/halloween/ | 高 | 2026 年ハロウィン特集。 |
| 公式 X / Threads | x.com/KALDI_webshop/status/... | 高 | 投稿日時は ID から算出できる。ただし投稿日＝発売日とは限らない。 |
| 業界紙・グルメメディア | 食品産業新聞社、グルメ Watch、えん食べ | 中〜高 | ウィンターバッグ 2025 の発売日 12/5 は複数の媒体で一致。 |
| ニュース・ライフスタイル系 | All About、Yahoo!エキスパート、BuzzFeed、ichioshi、サンキュ!、トクバイ | 中 | 記事日付が要約に出ないことが多く、価格の年を特定しにくい。トクバイには宇治抹茶「9枚」の誤記と思われる記載あり。 |
| 個人ブログ | ameblo（ushico、na-tsu-tsu999 など）、grape-teineilife、teaat10 | 中〜低 | 購入日・購入価格の実体験として有用。福袋の中身は複数ブログで一致したものだけを採用。 |
| もぐナビ | mognavi.jp | 低〜中 | 発売日欄はほぼ「----」。 |
| Amazon・楽天・フリマ | 転売出品 | 低 | 枚数の参考にのみ使い、価格は採用しない。 |
| まとめ・SEO 系 | momo-store、kakakunara など | 低 | 「かぼちゃ」「チョコミント」は名前だけ挙がっていて裏付けがないため**未登録**。 |

## 3. 情報が矛盾していた点

1. **宇治抹茶クリームの枚数**：公式の商品名は「7p」、トクバイニュースは「9枚」でした。公式に合わせて 7 を採用しています。
2. **プレーンの商品名**：公式の表記は「豆乳サンドビスケット 10p」ですが、限定品は「豆乳ビスケット ○○クリーム」と呼ばれています。シリーズ名がいつ変わったのか、そもそも変わったのかは分かりませんでした。
3. **プレーンの価格推移**：198 円 → 247 円（All About）→ 302 円（公式オンラインストア）。JAL Mall は 347 円でした。改定日はいずれも不明です。
4. **抹茶ミルク 198 円**：税込と書く情報源と税抜と書く情報源がありました。price_tax は空欄にしています。
5. **すいか**：237 円（「新発売」記事）と 258 円の記事があります。初登場の年（2022 年か 2023 年か）は特定できませんでした。
6. **さくら**：216 円、235 円、278 円、321 円の記載があり、それぞれ何年の価格かは不確実です。
7. **紫いも／紅いも**：表記が揺れています（公式は「紫いもクリーム」）。
8. **クリスマスパック 2023 の中身**：「キャラメル＋アップルシナモン」（ブログ、公式ページの説明）と「メープル＋アップルシナモン」（オンラインストアのレビュー）で食い違いました。価格も 645 円と 753 円があり、どちらが何年の価格か不明です。
9. **ハロウィンパック**：2024 年が 645 円だったという説は未確認です。2026 年版の発売時期も、公式特集の「10 月中旬発売予定」（要約による）と、ブログの「8 月下旬発売予定」で食い違っています。
10. **お正月パック 2024 の中身**：「塩キャラメル・いちご・ピーナッツ」とする記事と、「きなこ・いちご・塩キャラメル 各 6 枚」とするレビューがありました。後者は 2025 年版と混同している可能性があります。
11. **アソートパック（夏）の価格**：427 円（ichioshi）、505 円（公式・2025 年）、455 円（値下げ後）。
12. **2026 年初夏の豆乳ビスケット缶**：2025 年版と同じ 842 円・同じ 4 種ですが、えん食べは「エンボス加工」の缶と書いており、2025 年の「動物柄」とはデザインの表現が違います。再販なのか新しいデザインなのかは不明です。

## 4. どうしても分からなかった点

- **終了時期（ended_on）**：すべて空欄です。季節限定品は「なくなり次第終了」で、終了日を書いた情報源は見つかりませんでした。
- プレーンの初登場時期：「2015 年 3 月」とする要約がありましたが、出典を特定できなかったため空欄です。
- ピーナッツ、ココナッツ、杏仁豆腐、レモン、いちご（初期）、ラムレーズンの販売年。2019〜2021 年頃に複数回出たとみられます。
- ピスタチオの初登場年。2024 年の公式 X に「今年も」とあるので、2024 年より前に出ていることは確かです。
- 2025 年のプリン、さくら、ミルクティー、紫いもの各販売期があったかどうか。
- 2025 年のハロウィンパックとクリスマスパックの年別の中身と価格。公式ページは 26p で 753 円ですが、年は不明です。
- 2024 年・2025 年のアソートパックとお正月パックの、味ごとの枚数。18÷3＝6 と推測できますが、推測は書かない方針なので空欄にしています。
- リニューアルの有無。「進化した豆乳ビスケット」という記事は宇治抹茶を指していて、定番品の配合変更を示す情報は見つかりませんでした。
- 塩キャラメル 2021 年秋 216 円、アソートパック 2021 年 12 月再登場、プリン 2023 年 3 月。いずれも要約に出てきたものの、出典 URL を特定できませんでした。行は残し、値は estimated または空欄にしています。

## 5. 人間が確認すべき点（優先度順）

1. **ネットワーク制限の解除後に、公式オンラインストアの各 JAN ページと web.archive.org のスナップショットを確認する**。年ごとの価格・枚数・販売期の確定には、これが最も効果があります。対象の JAN は次のとおりです。
   4515996904844、4515996915475、4515996923807、4515996923814、4515996939099、4515996940330、4515996906091、4515996940767、4515996940552、4515996942983、4515996104671、4515996931697
2. 「estimated」で、ameblo 記事 ID から時期を推定した行（strawberry-2020、rum-raisin-2020、watermelon-2023、sakura-2025／2026、tiramisu-2025 など）。
3. 2026 年ハロウィンパックの発売日（公式特集ページの文言）。
4. クリスマスパックとハロウィンパックの、年と価格（645 円／753 円）の対応。
5. watermelon-first と watermelon-2023 が同じ販売期かどうか（重複の可能性あり）。plain-allabout は販売期ではなく価格の参考値なので、アプリのモデルに合わせて統合または削除してください。
6. ティラミス（正式名称と価格）、オランジュショコラ（単品販売の有無）、ピーナッツ（単品販売の有無）。
7. 2026 年のその他の新作（夏・秋の単品）を見落としていないか。検索で確認できた 2026 年の単品は、さくら、いちごクリーム、宇治抹茶、プリンです。

## 6. データ設計上の判断

- 同じ商品の年ごとの販売を、別々の release 行にしています。年が特定できない公式ページの価格は `*-os` という行にまとめました。
- ウィンターバッグ（6 品入りの雑貨セット）はビスケットの詰め合わせではないため、アソートとして登録していません。中に入っている「オランジュショコラ」は単品の release（価格は空欄）として登録しました。
- 「ハロウィンパック メープルクリーム 18p」は味が 1 種類だけなので、メープルの単品 release として登録しました。
- アソートにしか入っていない味（塩バニラ、きなこ、バニラ、キャラメル、アップルシナモン、ホワイトチョコ、あまおういちご）と、ピーナッツ（要確認）には、flavors.csv の notes に「アソート限定」と書いています。
- 「2026年福袋の紅白パック」は、お正月パックとは名前が違うので別アソート（kohaku-pack）にしました。


## 付録: 調査時のメモ（原文）

CSV の `notes` 列は、サイトを見る人向けの文に書き直してある。調査時に書いた元のメモ（情報源の細部や判断の理由）はここに残す。

| ファイル | 行 | 元のメモ |
|---|---|---|
| flavors.csv | plain | 通年の定番。公式オンラインストアの現行表記は「豆乳サンドビスケット 10p」。 |
| flavors.csv | strawberry | 2026年春は「いちごクリーム」表記。複数のアソート/お正月パックにも入る。 |
| flavors.csv | rum-raisin | 情報は個人ブログ1件のみ。 |
| flavors.csv | lemon | もぐナビでは「豆乳サンドビスケット レモンクリーム」表記。アソート・缶にも入る。 |
| flavors.csv | peanut | アソート限定（要確認：単品販売の記録は見つからず、アソート/お正月パックでのみ確認） |
| flavors.csv | matcha-milk | 2026年の「宇治抹茶クリーム」とは別商品として扱う。 |
| flavors.csv | annin-tofu | 季節限定。発売年未特定。 |
| flavors.csv | coconut | 過去フレーバー一覧の記事で名前が挙がるのみ。販売期・価格は未確認（販売期データなし）。 |
| flavors.csv | salted-caramel | 単品のほかお正月パックにも入る。 |
| flavors.csv | pudding | 2021年お正月パック（福袋）で初登場、2022年に単品化との記述あり。 |
| flavors.csv | purple-sweet-potato | 記事によっては「紅いも」「紅芋」と表記。2026年ハロウィンパックにも入る。 |
| flavors.csv | pistachio | 7枚入り。缶・お正月パックにも入る。 |
| flavors.csv | sakura | もぐナビ等では「豆乳ビスケット さくら」表記もあり。 |
| flavors.csv | milk-tea | 缶にも入る。 |
| flavors.csv | marron | 7枚入り。 |
| flavors.csv | tiramisu | 情報は個人ブログとAmazon転売出品のみ。正式名称要確認。 |
| flavors.csv | uji-matcha | 7枚入り（9枚とする記事あり）。 |
| flavors.csv | orange-chocolat | バッグ限定（ウィンターバッグ2025同梱）。単品販売は未確認。 |
| flavors.csv | salted-vanilla | アソート限定（夏のアソートパック） |
| flavors.csv | kinako | アソート限定（お正月パック） |
| flavors.csv | maple | ハロウィンパックに入る。メープルのみの「ハロウィンパック メープルクリーム 18p」も存在（単一味のため単品扱い）。 |
| flavors.csv | vanilla | アソート限定（ハロウィンパック） |
| flavors.csv | caramel | アソート限定（クリスマスパック） |
| flavors.csv | apple-cinnamon | アソート限定（クリスマスパック） |
| flavors.csv | white-chocolate | アソート限定（2026年福袋の紅白パック） |
| flavors.csv | amaou-strawberry | アソート限定（2026年福袋の紅白パック） |
| assorts.csv | assort-pack | 年によって中身が変わる。2024年以降は夏季限定・数量限定。 |
| assorts.csv | new-year-pack | 福袋同梱品で単品価格なし。年ごとに中身が変わる。 |
| assorts.csv | kohaku-pack | 福袋同梱品。お正月パックの後継の可能性あり。 |
| assorts.csv | halloween-pack | 26枚入り（メープル・バニラ）→2026年は24枚入り（メープル・紫いも）。 |
| assorts.csv | christmas-pack | キャラメル・アップルシナモン。 |
| assorts.csv | biscuit-can | 2025年は動物柄の缶、2026年初夏はエンボス加工の缶。 |
| flavor_releases.csv | plain-current | 公式オンラインストア表示（取得時期不明）。過去価格として198円（古い記事）・247円税込（All About）の記載あり。JAL Mall店は347円。2015年3月初登場とする記述も検索結果にあったが出典を特定できず空欄。 |
| flavor_releases.csv | plain-allabout | All About記事時点の価格。記事日付未確認（検索結果では約1年〜1年半前）。販売期の区切りではなく価格改定前の参考値。 |
| flavor_releases.csv | strawberry-2020 | ブログに216円（税抜200円）。開始時期はブログ記事時点で販売中だったことからの推定（記事日付は検索結果からの推定）。 |
| flavor_releases.csv | strawberry-2026 | 商品名「豆乳ビスケット いちごクリーム 10枚」。えん食べ2026年春新着まとめに掲載（発売日不明）。別記事で278円・235円の記載もあり（年不明）。 |
| flavor_releases.csv | rum-raisin-2020 | ブログに221円（税抜205円）。開始時期はブログ記事時点で販売中だったことからの推定（記事日付は検索結果からの推定）。 |
| flavor_releases.csv | lemon-early | 夏限定。ブログで216円（税区分未記載）、もぐナビで10枚・198円。時期不明。 |
| flavor_releases.csv | matcha-milk-2019 | 2019-03-31付ブログ時点で販売中。198円の税込/税抜が情報源で食い違うため price_tax 空欄。 |
| flavor_releases.csv | annin-tofu-a | ブログで216円（税込）。Amazon転売出品名に10枚入り。年は未特定（2020〜2021年頃か）。 |
| flavor_releases.csv | salted-caramel-2021 | 検索結果の要約に「2021年秋の発売時は216円（税込）」とあったが出典記事を特定できず。価格は空欄。要確認。 |
| flavor_releases.csv | salted-caramel-os | 公式オンラインストア表示（数量限定・季節限定、取得時在庫なし）。販売年不明。 |
| flavor_releases.csv | pudding-2022 | 2021年お正月パックで初登場→2022年3月に新フレーバーとして単品発売との記述。235円は初期紹介記事（サンキュ!）の価格で2022年分と推定。 |
| flavor_releases.csv | pudding-2023 | 2023-04-05付記事で数量限定として紹介、ブログで3月に店頭で見かけたとの記述（検索要約より。URL特定できず）。要確認。 |
| flavor_releases.csv | pudding-2024 | All Aboutに「2024年4月には発売」「3月〜4月くらいに販売」。 |
| flavor_releases.csv | pudding-2026 | 2026年春のブログ記事あり。278円はBuzzFeed 2026年版まとめの掲載値（掲載年の価格か要確認）。2025年の販売有無は未確認。 |
| flavor_releases.csv | purple-sweet-potato-2022 | 2022年秋に新登場（初登場）との記述。月は秋口と推定。 |
| flavor_releases.csv | purple-sweet-potato-2023 | BuzzFeedに「昨年も大好評」「258円」。grape-teineilifeの2023年まとめに「紅いも」。 |
| flavor_releases.csv | purple-sweet-potato-os | 公式オンラインストア表示（数量限定・季節限定）。販売年不明（2024年以降か）。 |
| flavor_releases.csv | watermelon-first | Yahoo!エキスパート記事で「新発売」「夏の新フレーバー」として237円。年は未特定（2022〜2023年か）。製造は宝製菓と記載。 |
| flavor_releases.csv | watermelon-2023 | 夏期限定。開始時期はブログ記事時点で販売中だったことからの推定（記事日付は検索結果からの推定）。first と同一販売期の可能性あり。 |
| flavor_releases.csv | watermelon-2024 | grape-teineilife 2024年まとめに掲載。258円はAll About記事の値（記事年は2024年と推定）。 |
| flavor_releases.csv | pistachio-pre2024 | 2024年の公式Xが「今年も登場」としているため2024年以前に販売歴あり（年不明）。2023年説もあるが出典未特定。 |
| flavor_releases.csv | pistachio-2024 | 公式X（2024-04-23投稿、ID から日時算出）で「今年も登場」。228円/7枚はAll About。 |
| flavor_releases.csv | sakura-allabout | All About「1枚約20円」記事。年未特定（2022年頃と推定される）。235円とする記事もあり。 |
| flavor_releases.csv | sakura-2025 | ichioshi記事で278円（記事年未確認）。開始時期はブログ記事時点で販売中だったことからの推定（記事日付は検索結果からの推定）。公式ページのレビューが2025年2月付。 |
| flavor_releases.csv | sakura-2026 | 公式オンラインストア321円（数量限定、取得時在庫なし）。321円が2025年分か2026年分かは要確認。 |
| flavor_releases.csv | milk-tea-a | サンキュ!記事の価格。年不明。 |
| flavor_releases.csv | milk-tea-2024 | grape-teineilife 2024年まとめに掲載。価格未確認（278円とする記事あり、年不明）。 |
| flavor_releases.csv | milk-tea-os | 公式オンラインストア表示（数量限定・季節限定）。販売年不明。 |
| flavor_releases.csv | marron-2024 | ブログに「昨年241円→今年312円」。公式ページにも旧価格241円の表示が残っていた。 |
| flavor_releases.csv | marron-2025 | 公式X（2025-10-08投稿）で「秋限定…今年も登場」。2026年秋の販売は未確認。 |
| flavor_releases.csv | tiramisu-2025 | 「限定品」。7枚はAmazon転売出品の記載。開始時期はブログ記事時点で販売中だったことからの推定（記事日付は検索結果からの推定）。 |
| flavor_releases.csv | uji-matcha-2026 | 公式「7p」。トクバイニュースは9枚と記載（誤記と判断）。Yahoo!記事3/19付・もぐナビ口コミ3/21付から3月中旬までに発売と推定。 |
| flavor_releases.csv | orange-chocolat-2025 | ウィンターバッグ（税込1,800円、6品セット）同梱品。単品価格なし。 |
| flavor_releases.csv | maple-hw18 | 商品名「豆乳ビスケット ハロウィンパック メープルクリーム 18p」。販売年不明（取得時完売）。 |
| assort_releases.csv | assort-pack-2019 | bg-mania 2019-12-24記事時点で販売中。ブログに351円（税抜325円）。 |
| assort_releases.csv | assort-pack-2021 | 検索結果の要約に「2021年12月に同じ組み合わせ・価格据え置きで再登場」とあったが出典URLを特定できず。中身・価格は要確認のため assort_contents 未登録。 |
| assort_releases.csv | assort-pack-2024 | 夏季・数量限定。427円はichioshi記事の値（2024年分と推定）。 |
| assort_releases.csv | assort-pack-2025 | 夏季・数量限定。ブログに「505円→455円」の値下げ表記。公式ページ505円（取得時在庫なし）。 |
| assort_releases.csv | new-year-pack-2021 | 2021年食品福袋に同梱。 |
| assort_releases.csv | new-year-pack-2023 | 2023年食品福袋（4,500円）に同梱。ブログの「390円」は推定価値で販売価格ではないため空欄。 |
| assort_releases.csv | new-year-pack-2024 | 2024年食品福袋（4,500円）に同梱。中身が塩キャラメル・いちご・ピーナッツとする記事と、きなこ・いちご・塩キャラメル各6枚とするレビューで食い違い。推定価値427円。 |
| assort_releases.csv | new-year-pack-2025 | 2025年食品福袋（抽選予約販売）に同梱。 |
| assort_releases.csv | kohaku-pack-2026 | 2026年食品福袋（5,500円）に同梱。記事中の「302円相当」は推定価値のため price 空欄。 |
| assort_releases.csv | halloween-pack-2023 | オレンジ包装=メープル、黒包装=バニラ。価格未確認。 |
| assort_releases.csv | halloween-pack-26p-753 | 公式「ハロウィンパック 26p」753円。BuzzFeedレビューの時期から2025年分と推定。2024年は645円とする記述もあるが要確認。 |
| assort_releases.csv | halloween-pack-2026 | 公式「ハロウィンパック 24p」。発売時期は公式特集で「10月中旬発売予定」との要約と、ブログの「8月下旬発売予定」で食い違い。要確認。 |
| assort_releases.csv | christmas-pack-2023 | ブログに645円（カード割引で613円）。645円がどの年の価格かは要確認。2023年版の中身はキャラメル+アップルシナモンとする記述と、メープル+アップルシナモンとするレビューで食い違い。 |
| assort_releases.csv | christmas-pack-2024 | 「今冬も登場」。価格未確定（公式ページは753円表示だが年不明）。 |
| assort_releases.csv | christmas-pack-os | 公式オンラインストア表示（数量限定）。販売年不明（2024年または2025年）。 |
| assort_releases.csv | biscuit-can-2025 | 公式X 2025-02-21投稿。動物柄キャニスター缶。8枚（4種×2枚）はブログの記載。 |
| assort_releases.csv | biscuit-can-2026 | えん食べ「2026年初夏」新着まとめに掲載。エンボス加工のデザイン缶。2025年版の再販か別デザインかは要確認。枚数未確認。 |
| assort_contents.csv | assort-pack-2024/peanut | 味ごとの枚数未確認（18枚÷3種=6枚の可能性） |
| assort_contents.csv | assort-pack-2024/salted-vanilla | 味ごとの枚数未確認 |
| assort_contents.csv | assort-pack-2024/strawberry | 味ごとの枚数未確認 |
| assort_contents.csv | assort-pack-2025/peanut | 味ごとの枚数未確認 |
| assort_contents.csv | assort-pack-2025/salted-vanilla | 味ごとの枚数未確認 |
| assort_contents.csv | assort-pack-2025/strawberry | 味ごとの枚数未確認 |
| assort_contents.csv | new-year-pack-2024/salted-caramel | 中身に食い違いあり（release notes参照） |
| assort_contents.csv | new-year-pack-2024/strawberry | 中身に食い違いあり |
| assort_contents.csv | new-year-pack-2024/peanut | 要確認：きなことするレビューあり |
| assort_contents.csv | new-year-pack-2025/strawberry | 味ごとの枚数未確認 |
| assort_contents.csv | new-year-pack-2025/kinako | 味ごとの枚数未確認 |
| assort_contents.csv | new-year-pack-2025/salted-caramel | 味ごとの枚数未確認 |
| assort_contents.csv | kohaku-pack-2026/white-chocolate | 各5枚は購入者レビューによる |
| assort_contents.csv | kohaku-pack-2026/amaou-strawberry | 各5枚は購入者レビューによる |
| assort_contents.csv | halloween-pack-26p-753/maple | 味ごとの枚数未確認 |
| assort_contents.csv | halloween-pack-26p-753/vanilla | 味ごとの枚数未確認 |
| assort_contents.csv | christmas-pack-2023/caramel | メープル+アップルシナモンとするレビューあり（要確認）。13枚はブログ記載（年の対応は要確認） |
| assort_contents.csv | christmas-pack-2023/apple-cinnamon | 13枚はブログ記載（年の対応は要確認） |
| assort_contents.csv | christmas-pack-2024/caramel | 13枚はブログ記載 |
| assort_contents.csv | christmas-pack-2024/apple-cinnamon | 13枚はブログ記載 |
| assort_contents.csv | biscuit-can-2025/strawberry | 各2枚はブログ記載 |
| assort_contents.csv | biscuit-can-2025/lemon | 各2枚はブログ記載 |
| assort_contents.csv | biscuit-can-2025/milk-tea | 各2枚はブログ記載 |
| assort_contents.csv | biscuit-can-2025/pistachio | 各2枚はブログ記載 |
