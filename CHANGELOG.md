# CHANGELOG

## 2026-12-21（五）
- 修改：每日 Email 主旨的日期改為寄出當天（台北時間），例：楓之谷每日經驗追蹤 2026-12-21；信內文的「資料日期」仍是前一天。
- 原因：使用者希望主旨顯示收信當天的日期，原本用資料日期會慢一天。

## 2026-12-21（四）
- 修改：每日 Email 的「最高戰力」只顯示數字，不再標註裝備／極限屬性／能力預設。
- 原因：使用者覺得括號內的預設資訊不需要。`power.json` 仍照常記錄預設編號，不影響資料累積。

## 2026-12-21（三）
- 修改：每日 Email 主旨改為「楓之谷每日經驗追蹤 YYYY-MM-DD」（例：楓之谷每日經驗追蹤 2026-12-20），日期為資料日期。
- 原因：使用者偏好此格式，取代先前的「YYMMDD經驗追蹤」。

## 2026-12-21（二）
- 修改：每日 Email 拿掉 ID 欄，主旨改為「YYMMDD經驗追蹤」（例：261221經驗追蹤，日期為寄出當天的台北日期），表格最右邊新增「最高戰力」欄，並標註當時使用的裝備／極限屬性／能力預設。
- 新增：`public/data/<id>/power.json`，由 `fetch-data.js` 的 `updatePower` 每天記錄戰鬥力與當時使用的預設；信裡的最高戰力取這份紀錄的最大值。已用目前資料建立第一筆。
- 原因：Nexon API 只提供目前穿著那一套的戰鬥力，沒有各預設各自的戰力，無法直接算出「戰力最高的預設」，所以改成每天累積紀錄。只會包含實際換上過的預設，需要時間累積才有參考價值。

## 2026-12-21
- 新增：`send-daily-mail.js`，每日用 Gmail SMTP 寄出 jerry、lushi、yuming 的等級、現在經驗值與昨天成長%（升級當天顯示「升級了」；缺資料顯示「—」），alucard 不寄。
- 修改：`.github/workflows/update.yml` 在抓資料與 commit 之後新增「Send daily mail」步驟，僅排程與手動執行時跑，失敗不擋部署；nodemailer 只在 CI 內安裝，不進 `package.json`。
- 原因：讓夥伴每天收到經驗進度。資料日期不是昨天時不寄，避免寄出過期資料。需設定 Secrets：`GMAIL_USER`、`GMAIL_APP_PASSWORD`、`MAIL_TO`。

## 2026-10-28
- 新增：`mcp-server.js`，本機 stdio MCP server，提供 `list_characters`、`get_profile`、`get_history`、`lookup_character`、`refresh_character` 五個工具。
- 新增：`package.json`（依賴 `@modelcontextprotocol/sdk`、`zod`，僅 MCP server 使用）與 `README.md`。
- 原因：讓 Claude 能直接查詢角色資料、查詢任意角色，並在冷卻限制下觸發向 Nexon 更新；網站與部署流程不受影響。
- 新增：`worker/mcp.mjs`，在 Cloudflare Worker 提供 Streamable HTTP 的 MCP 端點 `/mcp/<MCP_PATH>`（`list_characters`、`get_profile`、`get_history`、`lookup_character`），給 claude.ai 自訂連結器使用；`worker/lookup.mjs` 入口加上路由。
- 保護：路徑密碼（Secret `MCP_PATH`，未設定則關閉、錯誤一律 404）、整體每分鐘 120 次、角色查詢每小時 6 次的限流。
- 原因：本機 stdio 版 claude.ai 連不到，需要公開 HTTPS 端點；不提供 refresh，避免公開觸發耗額度的抓取。需 `wrangler secret put MCP_PATH` 並 `wrangler deploy` 後才生效。
- 新增：Worker 的 `/favicon.ico`、`/favicon.png` 轉送網站圖示，讓 claude.ai 連接器清單顯示圖示（claude.ai 無上傳欄位，只抓網域根目錄的 favicon）。

## 2026-10-20
- 修正：`fetch-data.js` 抓取日期改用台北時間的昨天。
- 原因：原本用 UTC 計算，排程在台灣凌晨執行時會抓到前天的資料，網頁資料落後兩天。
- 新增：音樂曲庫加入「地球防衛總部吹笛版」（qm6CIm7rNlY），並設為花心傑睿的預設音樂。
- 修正：曲庫三首瑞恩相關曲目名稱開頭多餘的「－」已移除。
- 新增：英文歌單 208 首（來源為 Classic MapleStory BGM 歌單，已去掉 `[MapleStory BGM]` 前綴），與中文歌單分區顯示在同一份曲目清單。新增 `music-list-en.txt`，`sync-music.js` 同步寫入 `config.json` 的 `musicLibraryEn`，`player.js` 上下首與隨機只在同一歌單內輪播。
- 新增：`player.js` 播放器曲名旁加入 8 條頻譜條，播放時模擬律動（低音區跟節拍、高音區快速閃動），暫停、分頁隱藏或系統開啟減少動態效果時停止或隱藏。
- 原因：YouTube 內嵌無法讀取實際音訊，只能模擬；目的是讓播放時有視覺回饋。
- 原因：英文曲名無法對應台服中文名稱，分成兩個歌單可避免中英混雜與重複。
- 同步在 `public/changelog.json` 新增 V004。
