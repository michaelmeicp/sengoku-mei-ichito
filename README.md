# 戰國・梅一刀

以日本戰國為舞台的繁體中文單人策略網頁遊戲。你扮演架空武將**梅一刀**，帶領梅家由一座城起步。歷史人物以原創肖像演繹；地圖、陣營及故事為遊戲配置，不是史實重現。

**[在 GitHub Pages 開始遊戲](https://michaelmeicp.github.io/sengoku-mei-ichito/)**

## 怎麼玩
1. 新建戰役，選擇難度。點選城池，查看相鄰道路、地形、城防與守軍。
2. 先整頓內政、募集兵力及備糧。出陣前挑主副將、兵種、陣形與兵數，先看勝算與代價。
3. 透過外交暫時穩住一面，查看戰報與事件，再結束回合。勢力會在回合間行動。
4. 以畫面內的戰役目標為準。達到勝利門檻可繼續經營，失守全部領地則可重開。存檔留在此瀏覽器；想換裝置，可匯出並匯入 JSON。

梅一刀開局五圍與個人能力全滿，永久屬於玩家。城池的金糧、部隊人數及補給仍受戰況影響。

## 實際遊戲畫面
| 地圖及治理（桌面） | 武將詳情（手機） |
| --- | --- |
| ![正常戰役中的地圖與內政](docs/screenshots/01-map-desktop.png) | ![手機上梅一刀的滿值武將面板](docs/screenshots/02-officer-mobile.png) |

![實際完成戰鬥後的逐段戰報](docs/screenshots/03-battle-desktop.png)

![手機軍圖：城池名稱、地形與勢力](docs/screenshots/04-map-mobile.png)

[遊戲內四頁武將錄的實拍（48 人）](docs/screenshots/05-officers-48.webp)

## 原創武將肖像
![四十八名武將的原創肖像聯覽（非遊戲截圖）](docs/art-contact.webp)

## 本機執行及驗收
- 不需要後端或登入。執行 `python3 -m http.server 8000`，開啟 `http://localhost:8000/`。
- `npm test` 執行 Node.js 測試；`node scripts/release-check.mjs` 查核發布結構及美術、README 截圖是否齊備。
- [詳細需求](docs/GAME_DESIGN.md) · [美術驗收](docs/VISUAL_QA.md) · [玩法驗收](docs/PLAY_QA.md) · [素材及來源](CREDITS.md)

這是獨立作品，並非光榮特庫摩、青鳥互娛或 Qookka Games 的官方產品；未使用其遊戲素材。
