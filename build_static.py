"""產生 Vercel / GitHub Pages 可直接使用靜態 index.html。"""

from pathlib import Path

BASE_DIR = Path(__file__).parent
template = (BASE_DIR / "game_template.html").read_text(encoding="utf-8")

html = """<!doctype html>
<html lang="zh-Hant">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>文具大亂鬥</title>
  <link rel="stylesheet" href="game.css">
  <style>
    body { margin: 0; padding: 12px; background: #f1f5f9; }
  </style>
</head>
<body>
""" + template + """
<script>
  // game.js 原本由 Gradio 提供 element，這裡改用頁面上的 .sg-root
  window.element = document.querySelector('.sg-root');
</script>
<script src="game.js"></script>
</body>
</html>
"""

(BASE_DIR / "index.html").write_text(html, encoding="utf-8")
print("index.html generated")
