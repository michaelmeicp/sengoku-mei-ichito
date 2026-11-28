# 戰國・梅一刀

以日本戰國為舞台的繁體中文單人策略網頁遊戲。你扮演架空武將**梅一刀**，帶領梅家由一座城起步。歷史人物以原創肖像演繹；地圖、陣營及故事為遊戲配置，不是史實重現。

**[在 GitHub Pages 開始遊戲](https://michaelmeicp.github.io/sengoku-mei-ichito/)**

## 先上戰場
從主畫面點「立即出陣」。直接在棋盤選兵，再點地格移動、選敵攻擊或待命。回合結束時，敵方也會走位、射擊和防守；出手順序會改變戰果。先用弓隊打開壓力點，讓步兵過渡口、騎兵找側翼。戰敗可重試。

[下載獨立 HTML 戰場](https://michaelmeicp.github.io/sengoku-mei-ichito/play-offline.html)：儲存後用支援 JavaScript 的桌面瀏覽器開啟，不需連線。此檔是同一個戰場關卡，不包含完整戰役；戰場勝負不覆蓋原戰役存檔。

## 完整戰役怎麼玩
1. 新建戰役，選擇難度。點選城池，查看相鄰道路、地形、城防與守軍。
2. 先整頓內政、募集兵力及備糧。出陣前挑主副將、兵種、陣形與兵數，先看勝算與代價。
3. 透過外交暫時穩住一面，查看戰報與事件，再結束回合。勢力會在回合間行動。
4. 以畫面內的戰役目標為準。達到勝利門檻可繼續經營，失守全部領地則可重開。存檔留在此瀏覽器；想換裝置，可匯出並匯入 JSON。

梅一刀開局五圍與個人能力全滿，永久屬於玩家。城池的金糧、部隊人數及補給仍受戰況影響。

## 實際遊戲畫面

![遊戲戰場，畫面中可直接點選軍隊與地格下達命令](docs/screenshots/07-tactical-desktop.png)
[手機戰場](docs/screenshots/06-tactical-mobile.png) · [實際選擇攻擊目標](docs/screenshots/08-tactical-attack.png)

[操作逐幀畫面：移軍、交戰與敵軍反擊](docs/screenshots/09-tactical-motion.webp)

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
- [產品規格](docs/GAME_DESIGN.md) · [可操作戰場規格](docs/TACTICAL_GAME.md) · [戰場美術驗收](docs/TACTICAL_VISUAL_QA.md) · [戰場玩法驗收](docs/TACTICAL_PLAY_QA.md) · [美術驗收](docs/VISUAL_QA.md) · [玩法驗收](docs/PLAY_QA.md) · [素材及來源](CREDITS.md)

這是獨立作品，並非光榮特庫摩、青鳥互娛或 Qookka Games 的官方產品；未使用其遊戲素材。
