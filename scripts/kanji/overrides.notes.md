# Notes on overrides.json

`overrides.json` stays pure JSON, so it cannot hold comments. This file gives the reason for
each entry, one line per override. Keep it in step when you add or remove an override.

- `ban`: Tatoeba sentence ids, removed from every kanji that would use them (no backfill).
- `force`: a sentence question added by hand.
- `alone`: the readings of a kanji's alone question, or `null` for no alone question. Its order
  also orders the readings of sentence targets spelled with that kanji alone when the sentence's
  English translation shares no word with any entry's glosses.

The generator puts first the JMdict entry whose glosses share the most words with the sentence's
translation (then the one matching in an earlier sense); the overrides below fix what that leaves wrong.

The target is in brackets where it matters; "gives X" is what the generator produced, "is Y" the right reading.

## ban

- 197752 バンド[名]はレッド・ホット。 wrong reading: gives な, is めい
- 519636 [七子]ちゃんは… name: a given name read as a common word
- 2562501 [入]って。 main-reading order: gives い first, is はいって
- 8634781 [月見]て！ wrong segmentation: the sentence is 月(を)見て, not 月見 つきみ
- 11052109 [外見]て！ wrong segmentation: the sentence is 外(を)見て, not 外見 がいけん
- 11367248 [本]だ。 main-reading order: gives もと first, is ほん
- 179417 [空]は青い。 main-reading order: gives から first, is そら
- 1560170 [本田]さんは… name: a surname read as ほんでん
- 8549262 トムとメアリーは[兄妹]です。 wrong reading: only けいまい accepted, きょうだい rejected
- 12035426 バス[代]はいくら？ wrong reading: gives しろ, is だい
- 13894319 [着]すぎだって。 wrong reading: gives ちゃく, is き
- 176723 [薫]さんは… name: a given name (かおる / かおり)
- 234304 [藤]さんが… name: a surname with an uncertain reading
- 13168046 くそ食らえ！ profanity
- 75114 死ね！ profanity (translated "Fuck you!")
- 1507516 消え失せろ。 profanity (translated "fuck off")
- 11853685 できちゃった[婚]なのよ。 sexual content (婚 glossed "sexual intercourse")
- 13168067 畜生！ profanity (translated "Fuck!")
- 219316 この野郎！ profanity
- 401904 「阿婆擦れ」…ヤリマン… profanity, sexual content
- 344775 ウンコ漏れそう。 profanity
- 11619975 ロシアの軍艦よ、くたばれ！ profanity (translated "go fuck yourself")
- 347553 往生せいや！ profanity (translated "Fuck you!")
- 429545 クソ暑い。 profanity (translated "fucking hot")
- 8224435 幼稚園児は性欲の対象ではない。 sexual content
- 11870739 ユリウス[暦]で… wrong reading: gives こよみ, is れき
- 203506 火の[中水]の中… wrong segmentation: gives 中水 ちゅうすい
- 173180 [高木]さん、… name: a surname read as こうぼく
- 11340618 この[人知]ってる？ rare spelling: gives 人知 じんち across a word boundary
- 701209 あり[得]ねぇー。 wrong reading: gives とく, is え
- 184632 [各]ロボットには… wrong reading: gives おのおの, is かく
- 10557986 あいつは[気狂い]だ。 offensive word (a slur)
- 146867 [少しく]たびれた。 okurigana: rare 少しく すこしく over 少し + くたびれた
- 187461 [何時ごろ]？ rare spelling: gives いつごろ, the translation means なんじごろ
- 194176 もう[若く]ない。 rare spelling: gives 若く しく, is わかく
- 3366910 [外出し]たいな。 okurigana: rare 外出し そとだし over 外出 がいしゅつ
- 3506567 [古す]ぎるわ。 okurigana: rare 古す ふるす over 古 + すぎる
- 194495 もうお[済み]ですか。 wrong reading: gives ずみ, is すみ
- 9576830 いちいち[指示す]るの… okurigana: rare 指示す さししめす over 指示 しじ
- 2304855 [変じ]ゃない？ okurigana: rare 変じ へんじ over 変 へん
- 161711 いつも[想]っています。 wrong reading: gives そう, is おも
- 1328423 もう[若くは]ない。 rare spelling: gives もしくは, is わかく
- 4851 [愛し]てる。 wrong reading: gives はし, is あい
- 1487072 [陽]の当たらない世界です。 wrong reading: gives よう, is ひ
- 152147 私を[甘く]見るな。 wrong reading: gives うまく, is あまく
- 12481728 花が[咲い]ていた。 wrong reading: gives わらい, is さい
- 176155 …秩序を[保ち]ます。 wrong reading: gives もち, is たもち
- 83969 風邪は[伝染す]る。 okurigana: rare 伝染す うつす over 伝染 でんせん
- 8881092 楽器は[弾ける]？ wrong reading: gives はじける, is ひける
- 9932166 …写真を[撮り]たい。 wrong reading: gives どり, is とり
- 183709 湯を[噴出す]る。 okurigana: rare 噴出す ふきだす over 噴出 ふんしゅつ
- 80030 [黙り]なさい、… wrong reading: gives だんまり, is だまり
- 173335 行動の機は[熟し]た。 wrong reading: gives こなし, is じゅくし
- 206944 装飾を[凝ら]している。 wrong reading: gives こごら, is こら
- 182610 水の[泡だ]った。 okurigana: rare 泡だ あわだ over 泡 あわ
- 7577265 [入れ]！ wrong word: gives 入れ いれ "container", is はいれ (a force would keep that gloss)
- 99409 彼は役職から[退]いた。 wrong reading: gives ど (どく and しりぞく both gloss "retire"), is しりぞ
- 79520 約束は[守り]なさい。 wrong word: gives 守り もり "babysitting", is the verb 守る まもり
- 78718 来て[下]さい。 wrong word: gives 下す "to make a decision", is 下さる
- 12823395 [来た]よ。 wrong word: gives the interjection 来た "all right", is 来る

## force

- 明 80438 [明日]は休みだ。 missing word: no generated question targeted 明日 (あした / あす / みょうにち)
- 印 142978 正解に[印]をつけてください。 main-reading order: gives いん first, is しるし
- 後 195443 また[後]で。 translation match: "later" picks のち, is あと
- 間 224701 ここしばらくの[間]。 translation match: "time" picks ま, is あいだ
- 寒 183996 [寒気]がする。 translation match: "cold" picks かんき, is さむけ

## alone

- 本 [ほん] main-reading order: two common entries, the first gave もと
- 前 [まえ, ぜん] main-reading order: two common entries, the first gave the wrong main reading
- 空 [そら, から] main-reading order: two common entries, the first gave から
- 文 [ぶん, ふみ] main-reading order: two common entries, the first gave ふみ
- 字 [じ, あざ] main-reading order: two common entries, the first gave あざ
- 象 [ぞう, しょう] main-reading order: two common entries, the first gave しょう "form"
- 床 [ゆか, とこ] main-reading order: two common entries, the first gave とこ "bed"
- 仏 [ほとけ, ふつ] main-reading order: two common entries, the first gave ふつ "France"
- 罰 [ばつ, ばち] main-reading order: two common entries, the first gave ばち
- 盲 null offensive word: the alone reading was めくら
