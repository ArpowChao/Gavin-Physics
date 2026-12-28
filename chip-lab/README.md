# 晶片邏輯實驗室

用瀏覽器打開 `index.html` 就能用，不需要網路，也不用登入。要帶到別台電腦時，整個 `chip-lab` 資料夾一起複製。

- 16 關，四章。每關：猜猜看 → 一步步學 → 帶你解題 → 自己挑戰。最後是六位數的密碼任務（答案在 `js/lessons.js` 每一關的 `vault.ans`）。
- 學習進度只存在這台裝置的瀏覽器（localStorage：`gp_chiplab_v1`），不含姓名，不會上傳。

## 名字先後

- OR、AND、NOT、XOR 都是學生找出規則以後才出現名字。之前公車寫「1 號」「2 號」，其他關寫「新晶片」（`js/labs/town.js` 的 `NEW`；步驟的 `see` 或 `after` 有 `name` 才顯示真名）。
- 電晶體在第 10 關先用水管比喻，再看真的零件，最後才接上燈和 B、C、E。

## 想改內容

| 想改什麼 | 改哪裡 |
|---|---|
| 猜猜看、挑戰、小測驗、密碼線索 | `js/lessons.js` |
| 一步步學、帶你解題 | `js/teach/ch1.js`～`ch4.js`（欄位說明在 `ch1.js` 開頭） |
| 首頁文字、章節名稱 | `js/course.js` |
| 公車、微波爐、冰箱、樓梯、汽車的圖和電路 | `js/scenes.js`、`js/labs/town.js` |
| 其他實驗台 | `js/labs/` |
| 名詞小卡的說明 | `js/helper.js` |
| 半透明的手（操作示範） | 步驟和挑戰裡的 `ghost`、`demo`，寫法在 `js/ghost.js` 開頭 |
| 要先學過哪些關 | `js/lessons.js` 每一關的 `need` |
| 卡片插圖、晶片鎮夜景 | `js/art.js` |

`js/framework/` 和 `css/app.css` 取自 Gavin-Physics 的 `wave-lab`（只改了幾處文字），水宮鳥在 `js/framework/mascot.js`。`js/framework/lesson.js` 多了兩行 `WL.onStep`、`app.js` 的自由實驗多了 `leave =`，都是給操作示範用的，日後更新框架要補回去。`js/domstage.js` 是新加的，讓 SVG 物件也能當實驗台。

改了文字以後，如果出現字型不一樣的字，執行 `python3 tools/build_font.py <NotoSansTC[wght].ttf>` 重做字型子集。

改完 `js/` 或 `css/`，要放上網站前執行 `python3 tools/stamp.py`，學生才會拿到新版。
