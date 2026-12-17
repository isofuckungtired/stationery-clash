---
title: Zxcvbnm
emoji: 📉
colorFrom: gray
colorTo: blue
sdk: gradio
sdk_version: 6.32.0
python_version: '3.12'
app_file: app.py
pinned: false
---

# 📚 文具大亂鬥

GitHub 原始碼：https://github.com/isofuckungtired/stationery-clash

3 路線即時卡片對戰：選卡片 → 點擊我方半場出兵 → 拆掉敵方國王塔獲勝。

## 卡片特色一覽

| 卡片 | 費用 | 特色 |
|---|---|---|
| ✏️ 鉛筆兵 | 2 | 便宜快速，每第三次攻擊造成兩倍傷害（三連突刺） |
| 📎 迴紋針群 | 2 | 一次 4 隻，攻擊讓敵人減速 |
| 🖊️ 原子筆 | 3 | 中距離，子彈穿透 2 名敵人 |
| 🧽 橡皮擦 | 3 | 高血量坦克，每秒自我修復 |
| 📏 尺劍客 | 4 | 超長射程，穿透 3 名敵人 |
| ✂️ 剪刀手 | 4 | 高爆發，對低於 30% 血的目標造成兩倍傷害 |
| 🖍️ 蠟筆炮 | 5 | 範圍轟炸並減慢敵人 |
| 🗜️ 訂書機 | 6 | 超高血量，攻擊時短暫定身目標 |

## 視覺與回饋

- 擬真桌面質感：木紋外框、紙纖維戰場、流動河道與木製橋樑
- 塔與單位有立體光影、底座陰影，低血量時會閃爍警示
- 點擊回饋：卡片按壓/選取動畫、出兵漣漪與塵埃、無效點擊提示
- 戰鬥回饋：子彈拖尾、命中火花與衝擊波、暴擊數字、震屏與受擊閃光、勝利紙屑
- 音效：右上角 🔊 可開關（WebAudio 合成，無需音效檔，設定會記憶）

本機開發與修改方式請見 `app.py`、`game.js`、`game.css`、`game_template.html`。
修改 `game_template.html` 後請執行 `.\.venv\Scripts\python.exe build_static.py` 更新 Vercel 用的 `index.html`。
