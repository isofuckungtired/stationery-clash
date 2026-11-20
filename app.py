import os
from pathlib import Path

import gradio as gr

BASE_DIR = Path(__file__).parent
GAME_HTML = (BASE_DIR / "game_template.html").read_text(encoding="utf-8")
GAME_CSS = (BASE_DIR / "game.css").read_text(encoding="utf-8")
GAME_JS = (BASE_DIR / "game.js").read_text(encoding="utf-8")


with gr.Blocks(title="文具大亂鬥") as demo:
    gr.HTML(
        value="",
        html_template=GAME_HTML,
        css_template=GAME_CSS,
        js_on_load=GAME_JS,
    )


if __name__ == "__main__":
    demo.launch(
        server_name="0.0.0.0",
        server_port=int(os.environ.get("PORT", "7860")),
    )
