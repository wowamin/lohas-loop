# STEP 2A：現有 Lohas Loop 世界盤點

本階段已完成資料提取與本機驗證，等待使用者確認。沒有重建世界、移動建物、修改正式 MAP UI 或部署。

## 驗收成果

1. [現有世界配置 JSON](current-world-layout.json)：來源、座標、道路、路口、114 棟建物、環境、碰撞、任務／探索圈、MAP 轉換、素材及瀏覽器實測。
2. [現有 3D 世界正上方截圖](current-world-top-down.png)：同一個正常遊戲場景與 Canvas，北方朝上；保留道路及建築位置，另加開發格線與邊界。
3. [碰撞／觸發圈截圖](current-world-collisions-triggers.png)：紅色碰撞盒、金色主線抵達、藍色發現、綠色互動。
4. [現有 MAP UI 截圖](current-map-ui.png)及[正式部署頁截圖](deployed-map-ui.png)。
5. [參考圖差異報告](WORLD_LAYOUT_DIFF.md)：KEEP／MOVE 候選／MODIFY／ADD／REVIEW，含尺寸建議與後續候選檔案。
6. [可重用素材清單](REUSABLE_ASSETS.md)：67 個既有模型／圖片／HDR／原始美術檔，以及現有程序元件、材質與缺檔備援。
7. [測試與檔案完整性紀錄](validation.json)：實際命令、瀏覽器結果、正式站核對、286 檔來源／素材檢查及未測項目。

建議暫保留 **3072 × 2048** 遊戲單位、3:2。六站目前位置已符合參考圖的大方向；最需要人工決定的是中央總部／噴水池配置、道路與建物的視覺比例，以及 MAP 的公里表述。詳見差異報告。

## 本機重現

已安裝依賴時，在專案根目錄執行：

```powershell
node tools/current-world-layout.mjs
npm.cmd run dev -- --host 127.0.0.1 --port 5278 --strictPort
```

開發俯視入口：<http://127.0.0.1:5278/?scene=world-overview&quality=low>。

這是既有 DEV-only 檢視的擴充，不是另一個遊戲世界。上方可切正上方／斜俯視／既有據點近景，並開關格線、碰撞體、任務與探索範圍。只有正上方模式顯示盤點圖層；返回駕駛後沿用原第三人稱鏡頭。此網址不在正式站啟用。

在另一個 PowerShell 執行截圖驗證，再更新 JSON 以納入最新實測：

```powershell
node tests/current-world-layout.browser.mjs
node tools/current-world-layout.mjs
```

工具讀取 `.test-artifacts/world-layout` 的本輪驗證結果，並將結果嵌入 JSON；若沒有實測結果，會標為 `pendingReview`，不假稱通過。一般電腦需要可用的 Chrome 與 WebGL 2；可設定 `TEST_WEBGL_BACKEND=software` 使用軟體渲染，但不能把軟體結果當作一般 GPU 效能。

## 驗證摘要

TypeScript／Vite 正式建置、134 項既有測試及本輪 Chrome 驗證通過。建置命令是 `npm.cmd --ignore-scripts run build`，執行原 build 腳本，略過會重生既有素材的 prebuild。原有素材與正式遊戲來源均以開始時雜湊核對。

本機資料包含本階段之前已有的聖誕樹修改；部署頁目前確認的是六站 marker 與總部／噴水池等可見輸出，不宣稱完整遠端原始碼／3D 場景逐檔相同。完整測試與未測項目在差異報告末段。
