# 現有可重用素材

由 tools/current-world-layout.mjs 唯讀掃描 public、art 與根目錄 world.glb；未產生或覆寫任何素材。逐檔 SHA-256、圖片尺寸及 GLB 節點／mesh／動畫數見 current-world-layout.json 的 reusableAssets。檔案存在不代表正式場景已載入，參考照片也不代表可當作遊戲貼圖。授權沿用各既有 README；未另行驗證第三方授權。

## 可沿用程式元件

- daihe：src/game/DaiheCenterBuilding.tsx
- annan：src/game/AnnanCenterBuilding.tsx
- xinying：src/game/XinyingCenterBuilding.tsx
- longshan：src/game/QiguCenterBuilding.tsx
- yihe：src/game/QiguCenterBuilding.tsx
- yuguang-community-center：src/game/LohasIslandBuilding.tsx
- headquarters：src/game/HeadquartersBuilding.tsx
- clinic：src/game/ClinicBuilding.tsx
- roads：src/game/geography/roadModel.ts
- terrain-and-coast：src/game/geography/terrainModel.ts
- surface-materials：src/game/rendering/materials.ts
- vegetation：src/game/rendering/Vegetation.tsx
- campus：src/game/buildings/campusModel.ts

道路沿用既有路面／標線／圓角交會幾何；地形沿用海岸、沙灘、淺灘、水波、山坡、農田／魚塭；植栽沿用六個 InstancedMesh 批次。材質 createSurface 提供 plaster／concrete／asphalt／tile／grass／metal／glass／water／marking；瀏覽器在非 simple 材質中載入15張既有 WebP；低畫質／simple 材質可略過貼圖。Node工具及瀏覽器貼圖失敗備援才使用程序 DataTexture。

## 現有檔案

| 路徑 | 類型 | bytes | 狀態 |
| --- | --- | ---: | --- |
| art/buildings/world-refinement/building_refined.blend | blend | 9,192,242 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/building_refined.glb | glb | 5,222,280 | authoring-or-reference-not-loaded-by-active-scene; 112 meshes |
| art/buildings/world-refinement/building_refined_front.png | png | 1,897,615 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/building_refined_lod1.glb | glb | 4,849,852 | authoring-or-reference-not-loaded-by-active-scene; 112 meshes |
| art/buildings/world-refinement/building_refined_lod2.glb | glb | 4,505,056 | authoring-or-reference-not-loaded-by-active-scene; 112 meshes |
| art/buildings/world-refinement/building_refined_preview.png | png | 2,077,256 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/embedded_source_images/Image_0.png | png | 717,866 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/embedded_source_images/Image_1.png | png | 302,053 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/embedded_source_images/Image_2.png | png | 2,029,776 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/embedded_source_images/Image_3.png | png | 328,753 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/source_view_01.png | png | 1,677,911 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/source_view_02.png | png | 1,637,430 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/source_view_03.png | png | 1,581,188 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/source_view_04.png | png | 1,651,719 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/textures/Runtime_Image_0_1024.jpg | jpg | 394,601 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/textures/Runtime_Image_1_1024.jpg | jpg | 174,366 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/textures/Runtime_Image_3_1024.jpg | jpg | 185,414 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/textures/plaster_normal_256.png | png | 112,408 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/textures/plaster_orm_256.png | png | 50,683 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/textures/tile_basecolor_512.png | png | 232,865 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/textures/tile_normal_512.png | png | 146,317 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/textures/tile_orm_512.png | png | 6,455 | authoring-or-reference-not-loaded-by-active-scene |
| art/buildings/world-refinement/threejs_validation.png | png | 195,222 | authoring-or-reference-not-loaded-by-active-scene |
| art/references/accessibility/caregiver-character-sheet.png | png | 2,044,769 | authoring-or-reference-not-loaded-by-active-scene |
| art/references/accessibility/driver-character-sheet.png | png | 1,864,546 | authoring-or-reference-not-loaded-by-active-scene |
| art/references/accessibility/grandma-character-sheet.png | png | 2,043,873 | authoring-or-reference-not-loaded-by-active-scene |
| art/references/accessibility/grandpa-character-sheet.png | png | 1,939,401 | authoring-or-reference-not-loaded-by-active-scene |
| art/references/accessibility/kombi-rear-lift.jpg | jpg | 161,362 | authoring-or-reference-not-loaded-by-active-scene |
| art/references/accessibility/staria-rear-lift.png | png | 817,634 | authoring-or-reference-not-loaded-by-active-scene |
| art/references/accessibility/van-rear-reference.png | png | 343,714 | authoring-or-reference-not-loaded-by-active-scene |
| art/references/accessibility/van-roof-reference.png | png | 208,275 | authoring-or-reference-not-loaded-by-active-scene |
| art/references/accessibility/van-side-reference.png | png | 155,725 | authoring-or-reference-not-loaded-by-active-scene |
| art/vehicles/lohas-service-van.blend | blend | 178,764 | authoring-or-reference-not-loaded-by-active-scene |
| public/ChatGPT Image 2026年9月21日 下午04_12_52.png | png | 1,766,655 | available-review-consumer |
| public/assets/branding/clinic-logo.webp | webp | 64,430 | active-clinic-signage |
| public/assets/branding/clinic-sign.webp | webp | 85,618 | active-clinic-signage |
| public/assets/environments/lohas-afternoon.hdr | hdr | 529,508 | active-lighting-environment |
| public/assets/models/lohas_service_van.glb | glb | 235,088 | available-review-consumer; 31 meshes |
| public/assets/optimized/lohas_building_reference.glb | glb | 14,168 | active-headquarters-loader; 1 meshes |
| public/assets/optimized/lohas_service_van.glb | glb | 36,820 | active-service-van-loader; 31 meshes |
| public/assets/textures/asphalt-color.webp | webp | 35,000 | active-browser-WebP-when-non-simple-material; Node-tools-use-procedural-DataTexture |
| public/assets/textures/asphalt-normal.webp | webp | 60,594 | active-browser-WebP-when-non-simple-material; Node-tools-use-procedural-DataTexture |
| public/assets/textures/asphalt-roughness.webp | webp | 26,096 | active-browser-WebP-when-non-simple-material; Node-tools-use-procedural-DataTexture |
| public/assets/textures/concrete-color.webp | webp | 25,404 | active-browser-WebP-when-non-simple-material; Node-tools-use-procedural-DataTexture |
| public/assets/textures/concrete-normal.webp | webp | 47,572 | active-browser-WebP-when-non-simple-material; Node-tools-use-procedural-DataTexture |
| public/assets/textures/concrete-roughness.webp | webp | 26,116 | active-browser-WebP-when-non-simple-material; Node-tools-use-procedural-DataTexture |
| public/assets/textures/grass-color.webp | webp | 44,318 | active-browser-WebP-when-non-simple-material; Node-tools-use-procedural-DataTexture |
| public/assets/textures/grass-normal.webp | webp | 47,572 | active-browser-WebP-when-non-simple-material; Node-tools-use-procedural-DataTexture |
| public/assets/textures/grass-roughness.webp | webp | 26,112 | active-browser-WebP-when-non-simple-material; Node-tools-use-procedural-DataTexture |
| public/assets/textures/plaster-color.webp | webp | 25,404 | active-browser-WebP-when-non-simple-material; Node-tools-use-procedural-DataTexture |
| public/assets/textures/plaster-normal.webp | webp | 39,844 | active-browser-WebP-when-non-simple-material; Node-tools-use-procedural-DataTexture |
| public/assets/textures/plaster-roughness.webp | webp | 26,148 | active-browser-WebP-when-non-simple-material; Node-tools-use-procedural-DataTexture |
| public/assets/textures/tile-color.webp | webp | 26,714 | active-browser-WebP-when-non-simple-material; Node-tools-use-procedural-DataTexture |
| public/assets/textures/tile-normal.webp | webp | 50,296 | active-browser-WebP-when-non-simple-material; Node-tools-use-procedural-DataTexture |
| public/assets/textures/tile-roughness.webp | webp | 26,098 | active-browser-WebP-when-non-simple-material; Node-tools-use-procedural-DataTexture |
| public/grandma_wheelchair.glb | glb | 498,492 | available-not-imported-by-current-main-scene; 409 meshes |
| public/grandpa_wheelchair.glb | glb | 255,864 | available-not-imported-by-current-main-scene; 126 meshes |
| public/icons/icon-180.png | png | 3,067 | available-review-consumer |
| public/icons/icon-192.png | png | 3,137 | available-review-consumer |
| public/icons/icon-512.png | png | 6,518 | available-review-consumer |
| public/icons/icon.svg | svg | 820 | available-review-consumer |
| public/lohas_building_reference.glb | glb | 318,660 | available-review-consumer; 558 meshes |
| public/lohas_car1.jpg | jpg | 2,222,640 | available-review-consumer |
| public/lohas_car2.jpg | jpg | 1,979,294 | available-review-consumer |
| public/lohas_car3.jpg | jpg | 2,049,200 | available-review-consumer |
| public/lohas_car4.jpg | jpg | 2,280,902 | available-review-consumer |
| world.glb | glb | 12,140,204 | available-not-imported-by-current-main-scene; 84 meshes |

## 缺檔與待確認

- public/assets/models/scooter.glb：檔案不存在；目前使用 src/game/assets/fallbackModels.ts 的既有程序模型。
- public/assets/models/blue_truck.glb：檔案不存在；目前使用 src/game/assets/fallbackModels.ts 的既有程序模型。
- public/assets/models/traffic_cone.glb：檔案不存在；目前使用 src/game/assets/fallbackModels.ts 的既有程序模型。
- public/assets/models/shophouse.glb：檔案不存在；目前使用 src/game/assets/fallbackModels.ts 的既有程序模型。
- 燈塔與帆船：配置僅有 missing-asset 宣告，尚無正式模型，不在本階段生成。
- 已搜尋 src：root world.glb、art 建築精修 LOD 與 grandpa／grandma GLB 未被現行主場景載入。PWA另明確排除兩個輪椅GLB原檔；後續接入與尺寸仍須審核。
