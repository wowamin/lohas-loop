# STEP 2A：現有世界與參考圖差異

盤點日期：2026-12-22（Asia/Taipei）。專案：`D:/lohas-loop`，`main`。本階段只盤點，停止於人工確認；以下分類是後續審核建議，沒有執行移動或重建。

## 依據與版本範圍

- [機器可讀快照](current-world-layout.json)：直接匯入目前正式遊戲分支所用資料，而非複製歷史報告或自行填座標。每筆道路、建物、植栽、碰撞與觸發資料均附來源檔案。
- [目標原圖](../references/world-map-reference.png)：1536 × 1024，原檔保持不變。SHA-256：`def0ce87c5b70ef5c9dafa7c35901c48b711f90026da6234457ce22b418d13e2`。
- 已讀取 README、package.json、DEVELOPMENT_LOG、src 與 public/assets；工作區與上層沒有找到 AGENTS.md。README／package 的 `lohas-rush` 是既有名稱，Git 根目錄及本次作業為 `lohas-loop`。
- 開始時已有 README、city.ts、City.tsx、reference-world-phase2.test.mjs 的修改，以及未追蹤的 HeadquartersChristmasTree.ts；全部保留。快照包含這份本機工作樹，不能視為整個部署版本逐檔相同。
- 已用 Chrome 唯讀開啟[正式網站](https://wowamin.github.io/lohas-loop/)，HTTP 200；六個 MAP 據點、總部 `(38,6)`、噴水池 `(38,42)` 與本機一致。部署入口 JS 與實測資料保存在快照的 `provenance.deploymentAudit`。這是可見輸出的核對，不是完整遠端 Three.js 場景提取。

## 現有世界：實際資料流

`main.tsx → App.tsx → City.tsx` 是正常遊戲入口。主要配置經由 `referenceWorldLayout.ts → referenceWorld.ts` 接入，並由 `city.ts`、`roadNetwork.ts`、`referenceEnvironment.ts` 提供給路面、模型、碰撞、任務與 RouteMap。

因此目前已經有依參考圖描繪的世界。`cityGenerator` 的歷史配置、`data/geography/tainanWorld.ts` 的地理方案，以及 `reference-world` 的獨立 2D 預覽，不能被當作另一份正式世界座標。部分原始資料仍寫 `proposal` 或「尚未建立實體路面」，但實際分支已消費這些路線；快照保留原註記並另註實際使用狀態。

| 項目 | 本次確認結果 | 實際來源 |
| --- | --- | --- |
| 世界範圍 | X −1536～1536；Z −1024～1024；3072 × 2048 | `referenceWorldLayout.worldBounds` |
| 座標 | 東 +X、北 −Z、高度 +Y；位置對以 XZ 表示 | `referenceMapProjection.ts`、`campusGeometry.ts` |
| 比例 | 原圖每像素對應兩軸各 2 遊戲單位 | `referencePixelToWorld` |
| 地形 | 程序海島、平原、東側山區；沒有 DEM／實測高度圖 | `terrainModel.ts`、`referenceEnvironment.ts` |
| 實際地形網格 | 21 個直接子 mesh、4172 三角形；海面 18000 × 18000、Y=−3.8 | 場景及 terrainModel 實測 |
| 道路 | 319 節點、329 段；主路寬 52、圓環 48、接駁路 12 | `referenceWorld.roads/roadNodes` |
| 路面高度 | 瀝青 Y=.09、鋪面 Y=.025、標線 Y=.105；鋪面比瀝青總寬多 7 | `roadModel.ts` |
| 路口 | 42 個 cross、46 個 tee；另 115 corner、6 straight | `roadNetwork.streetJunctions` |
| 建物 | 114：5 主線、66 店家、36 住宅、6 服務建物、1 總部 | `city.buildings` |
| 植栽 | 541 環境植栽、214 路樹、4 樂活島樹；其中 263 山林樹冠貼實際山坡 | `referenceEnvironment`、`city`、`Vegetation` |
| 碰撞 | 859 障礙盒＋可通行遮罩；車輛包絡半徑 2.45 | `city.obstacles`、`collisionSystem.ts` |
| 任務／探索 | 5 主線抵達圈＋12 個探索點各自的發現／互動圈，共 29 圈 | `locations`、`explorationLocations` |
| 出生點 | X=354、Z=478、angle=−0.911167584157976、speed=0 | `roadNetwork.SPAWN` |

路口是既有圖論的節點分類，並非對所有線段幾何交叉另做完整測量；沒有共同節點的潛在線段交叉仍為 `pendingReview`。世界矩形、海岸線、海面背景、可駕駛區域也不是同一個邊界。實際通行先排除海洋、山區及魚塭，再允許道路走廊、園區、中央廣場及建物前庭，最後檢查碰撞盒；不能僅以 `CITY_LIMIT=1536` 宣稱整片平原可駕駛。

## 六大據點及中央設施

以下為目前真正使用的建築原點 XZ，不是標籤中心或原圖屋頂位置。入口、抵達點、停車格、旋轉角、模型來源、碰撞尺寸及來源行號均在 JSON。

| 據點 | ID | 世界 XZ | 分類建議 |
| --- | --- | --- | --- |
| 永春大和 | daihe | 568, 404 | KEEP；比例 REVIEW |
| 樂活安南 | annan | 702, −96 | KEEP；比例 REVIEW |
| 樂活七股龍山 | longshan | −542, 400 | KEEP；比例 REVIEW |
| 樂活七股義合 | yihe | −602, −116 | KEEP；比例 REVIEW |
| 樂活新營 | xinying | 18, −482 | KEEP；比例 REVIEW |
| 樂活島 | lohas-island／yuguang-community-center | −834, 740 | KEEP；支線識別保留 |
| 樂活總部 | headquarters | 38, 6 | REVIEW：現有使用者決定與原圖不同 |
| 前庭噴水池 | central-fountain | 38, 42；半徑 15 × 10 | REVIEW；不自行搬回圓環中心 |

Chrome 直接核對六站、總部與診所，共 8 個具名 Three.js group 的位置／旋轉及實際 Box3。329 段道路也逐筆核對場景 `userData` 的端點／寬度。其他批次建物以正式使用的 `buildings` 資料提取；沒有宣稱每一個批次 instance 都有獨立具名模型。模型實測包絡與碰撞設定分開保存，例如新營設定高度 27.6，實際模型最高約 27.58。

## 差異分類

KEEP＝保留；MOVE＝位置調整候選；MODIFY＝形狀／呈現調整；ADD＝缺少項目；REVIEW＝仍需人工決定。分類不代表已授權實作。

| 比對項目 | 現況與原圖的差異 | 分類與後續建議 |
| --- | --- | --- |
| 道路主要走向 | 北側折返、中央橢圓、東側弧路、西南環線已存在，方向與參考圖一致 | **KEEP** 主拓撲；不再建立第二套道路 |
| 接駁、路口與路寬 | 六園區迴車路與其餘 108 棟建物接駁，形成原圖沒有的密集短支路；俯視圖像梳齒。主路 52 明顯大於約 12～14 的據點本體占地 | **MODIFY／REVIEW** 支路顯示、路幅與路口圓角；不能直接刪除承載抵達點的道路 |
| 六站位置 | 東南大和、東側安南、西南龍山、西側義合、北側新營、西南海岸樂活島已具相同大方向 | **KEEP** 錨點及識別；原圖入口多處遮蔽，精確方位仍 **REVIEW** |
| 建築相對比例 | 原圖用放大、斜視的建築圖示；真實俯視是小型屋頂，視覺占比差很大。現有模型仍有照片／程序建物外觀 | **MODIFY／REVIEW** 地圖符號或展示尺度；先決定示意圖與實際遊戲尺寸的關係，不能把插畫外框當碰撞占地 |
| 其他店家與住宅 | 實際有大量沿路分配的既有建物；原圖只有少數不具名小屋。世界縮到全域時，現有小建物細節不易閱讀 | **KEEP** 既有資產／ID；**REVIEW** 視覺密度與哪些應成為地標 |
| 噴水池與總部 | 原圖池在圓環中心；現況是總部 `(38,6)`、前庭池 `(38,42)`。DEVELOPMENT_LOG 記錄 12/11 的使用者明示安排 | **REVIEW** 優先；若日後決定改回原圖，噴水池回中心屬 **MOVE 候選**，總部新址為 **unknown**。本階段維持現況 |
| 海岸線 | 現有海岸直接沿全畫布描線，凹灣與西南半島已存在；3D 另有島身、沙灘、淺灘及波浪 | **KEEP** 輪廓；邊緣精度／淺灘寬度 **MODIFY／REVIEW**。沒有唯一真實地理座標可反推 |
| 山區 | 東側實際有高度函式與三角面、7 個峰值控制點。俯視呈多邊形塊面，與原圖斜視群山的輪廓／層次不同；MAP 更是簡化色塊 | **KEEP** 東側區域；**MODIFY／REVIEW** 輪廓、坡面層次與 MAP 符號，不新增另一套 DEM |
| 農田與魚塭 | 3D 已有 4 農田、4 魚塭；正式全域 MAP 沒有逐一繪出它們 | **KEEP** 世界現有配置；後續 MAP 的對應圖層為 **ADD 候選**，本次不修改 MAP |
| 植栽配置 | 已重用 759 個植栽定義，分布比原圖的少數大樹更細密。全域 MAP 不呈現全部環境植栽 | **KEEP** 程序模型與批次；**MODIFY／REVIEW** 群落大小、密度、樹種對應及全域符號；不逐棵臆測原圖位置 |
| 燈塔與帆船 | layout 有位置宣告，但缺模型，正式 3D 沒有呈現 | **ADD** 缺少素材；宣告的 traced 點保留為參考，不冒充已渲染物件 |
| 不具名小屋 | reference-house 宣告不等於正式道路基地上的特定建築；原圖未提供身分 | **REVIEW**，對應建物 ID 為 **unknown**，不新建重複房屋 |
| 整體比例 | 世界是 3:2；全域 MAP 是 3072 × 3072 正方形視窗，因此上下海面留白較多。原圖另有標題、圖例、比例尺，不能當成等距地圖測量 | **KEEP** 暫用 3:2；MAP 取景與插畫風格 **MODIFY／REVIEW** |
| MAP 文字與公里 | 原圖有 0–10 km 尺；遊戲局部半徑實際 `(1536+2)/5=307.6` 遊戲單位，介面卻描述約 1 km | **REVIEW** 比例尺及單位；不得假稱目前可對應真實台南公里 |
| 出生點 | 目前是南側道路 `(354,478)`；原圖紅點是示意「你的位置」，不是固定出生點的測量依據 | **KEEP** 現有出生點；若要搬移，必須另確認道路與朝向 |

原圖錨點是既有人工描線資料，原註記估計誤差 ±6 像素，即目前比例的 ±12 遊戲單位。這不是本輪對原圖重新量測出的精確誤差，也不等於實際建築測量。原圖為透視示意，無法唯一還原真實正交地形；無法確認處已列 `unknown`／`pendingReview`。

## MAP 座標轉換核對

正式 RouteMap 的 SVG 直接使用 `x=worldX`、`y=worldZ`。全域 viewBox 是 `-1536 -1536 3072 3072`，與實際世界 Z 邊界 ±1024 不同；此正方形框沒有把世界本身改成正方形。

全域 HTML 玩家點：`left=(x+1536)/3072×100%`、`top=(z+1536)/3072×100%`。局部圖跟隨玩家，viewBox 為 `(player.x−307.6, player.z−307.6, 615.2, 615.2)`。原圖像素則使用 `X=2×px−1536`、`Z=2×py−1024`。不得把這三種框的高度混算。

Chrome 已核對六站 marker，並將 HTML 玩家點與 SVG `getScreenCTM()` 投影比較，誤差小於 1px。本次沒有修改 RouteMap、其 CSS 或投影函式。

## 建議世界尺寸

**本階段建議維持 3072 × 2048 遊戲單位，X±1536、Z±1024，3:2。**

理由：這與 1536 × 1024 原圖兩軸各 2 單位／像素一致；現有海岸、六站、道路、停車、觸發圈、碰撞及存檔修訂已共同使用此配置。改成正方形或拉伸單軸會造成不同尺度；若只為讓地圖更像插畫而全面放大世界，也無法解決建築圖示誇張、視角與路幅不一致的問題。

這是保留已驗證配置的建議，不是證明目前尺度最終適合遊戲。若後續要重定物理尺寸，應先確認車速／路程時間、道路寬度、模型比例、六站空間與存檔遷移，再統一變換；真實公里尺寸仍為 `pendingReview`。

## 本階段實際檔案與後續候選

本階段新增：`tools/current-world-layout.mjs`、`tests/current-world-layout.browser.mjs`、`src/world/debug/CurrentWorldLayoutOverlay.tsx`、本目錄 JSON／報告／截圖。修改：既有 DEV-only `src/world/debug/WorldOverview.tsx`、`DEVELOPMENT_LOG.md`。沒有改正式世界資料或正常遊戲元件；未覆寫既有圖像、模型或材質。

以下只是後續經確認後可能需要改的檔案，不在 STEP 2A 執行：

| 檔案 | 可能用途及前提 |
| --- | --- |
| `src/world/data/referenceWorldLayout.ts` | 經確認的錨點、主道路、海岸或農田配置；維持唯一來源 |
| `src/world/data/referenceWorld.ts` | 當既有店家基地或接駁規則確需調整時，修改衍生規則，避免另存一套座標 |
| `src/world/data/referenceEnvironment.ts` | 核准後的植栽群落及山腳衍生方式 |
| `src/game/geography/roadModel.ts` | 核准後的路面、標線及交會處外觀 |
| `src/game/geography/terrainModel.ts`、`environmentGeometry.ts` | 核准後的海岸、山坡及田園呈現；重用現有材質 |
| `src/game/geography/referenceFountainModel.ts`、既有建築模型元件 | 只在尺寸／呈現審核確認後修改；碰撞及相機包絡須同步驗證 |
| `src/world/systems/worldAccess.ts`、`src/data/city.ts` | 若通行空間或碰撞尺寸改動，核對衍生規則；不人工複製新座標 |
| `src/game/RouteMap.tsx`、`src/game/route-map.css` | 只有另行核准 MAP 階段後，才補田園、植栽／圖示／比例尺；本次不動 |

## 實際驗證與未測範圍

- `npx.cmd tsc -b`：通過。
- `npm.cmd --ignore-scripts run build`：通過；TypeScript＋Vite 正式建置，766 modules。使用 `--ignore-scripts` 是因原 `prebuild` 會重新輸出既有 GLB／WebP；本次必須保留素材。實際執行的仍是 `build` 腳本 `tsc -b && vite build`。
- `npm.cmd test`：134 項通過，0 失敗。
- `node tests/current-world-layout.browser.mjs`：Chrome／RTX 4060，1800×1200 實際場景正交俯視、六個名稱、完整邊界、格線、碰撞／觸發切換、8 模型 transform／bounds、329 道路資料、噴水池／植栽；一般遊戲 W／Space／R、單 Canvas、MAP 投影、390×844 手機模擬載入。頁面及 Shader 錯誤 0。
- 正式網站唯讀觀察：HTTP 200、六站 MAP marker 與總部／噴水池座標一致，另保存部署頁截圖；沒有發布或寫入網站。
- 靜態檢查正式輸出：新增開發 overlay 與 audit 標記未進入 `dist/assets/*.js`；原第三人稱鏡頭來源檔保持原樣。
- 原有來源／素材以 286 檔基線 SHA-256 比對：允許的既有檔變動僅 WorldOverview 與本紀錄；參考原圖、public、art、world.glb、正式場景資料、原先未提交的修改均保存。
- 未測：全程六站 Chrome 實駕、完整上下車／室內往返、真實手機、Safari、PWA 離線更新、效能基準；未逐一比對所有批次 instance，也未提取遠端完整 Three.js 場景。

## 截圖

- [現有 3D 世界正上方](current-world-top-down.png)
- [碰撞與任務／探索範圍](current-world-collisions-triggers.png)
- [斜俯視輔助檢查](current-world-oblique.png)
- [現有全域 MAP UI](current-map-ui.png)／[市區 MAP UI](current-map-ui-city.png)
- [現有遊戲及 MAP 全畫面](current-game-map-expanded.png)／[手機模擬](current-map-ui-mobile.png)
- [正式部署頁唯讀截圖](deployed-map-ui.png)

等待使用者確認：保留 3072×2048 尺寸與六站錨點；中央維持總部＋前庭池或改回原圖；後續先調整 MAP 示意比例還是實際道路／建物尺度。確認前不重建道路、不移動建築、不修改正式 MAP UI。
