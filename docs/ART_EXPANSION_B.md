# 擴編原畫 B｜今川、武田、上杉
本組只涵蓋擴編表第 13–24 行。十二張為本作原創的生成式數位繪畫；服飾與相貌是角色詮釋，不是傳世寫真。只以本作信玄與梅一刀作筆觸與遊戲內一致性的檢查，不使用商業遊戲原畫或第三方立繪。未聲稱與任何商業原作等值。

**製作與覆核。** 先按每人的年齡、輪廓、視線、髮鬚、衣甲、光線與場景獨立編寫畫稿，生成三張 1024 × 1536 四人分幅原畫。首次縮圖覆核發現部分冠盔貼近畫框，將朝比奈、今川氏真、瀨名、直江四人原創稿重新取景，再逐一輸出 512 × 768 WebP。終稿檢視十二人接觸表；逐檔以 Pillow 載入所有像素、核對尺寸，以 FFmpeg 完整解碼，並計算下列 SHA-256。十二個雜湊皆不同；差異不是單靠雜湊認定，也比較面相及剪影。個別人物取較寬景保留衣裝與扇，實際手機圖格仍應以正確比例檢查；此批次沒有代替全作的 UI 與獨立美術驗收。

| 人物 | 成品／識別 | SHA-256 |
|---|---|---|
| [朝比奈泰朝](../assets/portraits/asahina.webp) | 朱繩月飾鐵兜、蓄落腮鬍，回望河橋。 | `ec61c1d632a312c9ad6b13333d5a29e2f0aa547f09364a9b879c4de504ccfbb8` |
| [今川氏真](../assets/portraits/ujizane.webp) | 烏帽、淺藍錦衣與摺扇，側目遠望秋園。 | `2ebbc9dc0c33aa3c027f0d771498a02a20cc0e3b16a8088380831e2191b92f29` |
| [岡部元信](../assets/portraits/okabe.webp) | 低罩鐵盔、灰白八字鬍、暗紫甲繩，在木門下正視。 | `2e36428e38a21e12f6d9f041f3b133e559e4c6fdc028ccb99776b79f628ea855` |
| [鵜殿長照](../assets/portraits/udono.webp) | 高束髮、平直鼻梁、無盔側面，海口旌旗。 | `b1f9eae79c4891064ef60fa6fdc9975489ed57673fdada842fd44cf96cf47ad6` |
| [瀨名氏俊](../assets/portraits/sena.webp) | 豐頰、墨帽、米白錦紋，持扇坐鎮暖褐色屏風前。 | `e7ba5a965cd0faaec510834e8153886003e377ccd5d78be5ea9259d218562e59` |
| [真田幸隆](../assets/portraits/sanada.webp) | 風霜尖臉、薄鬍、靛藍肩背，回頭看向雨嶺。 | `2a0f09da37863042aa2d7bc07e1bbff434e4ecd38ff902be6045cdd227a43a43` |
| [山縣昌景](../assets/portraits/yamagata.webp) | 矮重朱盔、寬顴緊唇，正迎風中的赤色旗幟。 | `b12a834218d02269aea2ae2464595bce72162c8e700a2e8e5d5dc293103fda6e` |
| [馬場信春](../assets/portraits/baba.webp) | 灰髮高髻、濃白鬚線、赭黃陣羽織與枯草。 | `0ad8ba5601a9a30860665a2ba056b67362edaba3a4cf98ca207ba5f4812dc0ed` |
| [高坂昌信](../assets/portraits/kosaka.webp) | 清瘦長頰、束髮、淡紋胴衣，凝視白樺霧谷。 | `89f9d9edfe40f993ab15de183615bf5a58b6cc99229e4bbfeb664380e7bd5bfc` |
| [武田勝賴](../assets/portraits/katsuyori.webp) | 暖色斜光下的青年騎將，金色彎月兜飾與朱黑甲。 | `09056101bb55b4bea5e0718abcb4db2671a35d2a1e568f5726d7d3944cb616bc` |
| [直江景綱](../assets/portraits/naoe.webp) | 長白鬍、立帽、低垂眉眼，青綠雲松紋衣與屏風。 | `278e98690709bbf1b5fae717778b1bb965b2562348387c84d322e23af467d127` |
| [柿崎景家](../assets/portraits/kakizaki.webp) | 長鬢、濃眉、揚起的下巴，黑白紋衣襯冬浪。 | `4d3097dcc6c5ff0dcec1e9530706ba8ec478efd7920229da51adf657dffd911f` |
