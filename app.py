import os
from pathlib import Path

import gradio as gr

try:
    import spaces

    @spaces.GPU(duration=1)
    def _zerogpu_probe() -> str:
        """ZeroGPU 啟動檢查用，UI 不會呼叫，也不會配置 GPU。"""
        return "ok"
except ImportError:
    _zerogpu_probe = None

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
    if _zerogpu_probe is not None:
        # 註冊到隐藏按鈕，讓 ZeroGPU 的啟動掃描能看到這個 decorated handler；
        # 使用者不會點擊它，因此不會真的配置 GPU。
        probe_button = gr.Button("probe", visible=False)
        probe_button.click(fn=_zerogpu_probe, inputs=[], outputs=[])


if __name__ == "__main__":
    demo.launch(
        server_name="0.0.0.0",
        server_port=int(os.environ.get("PORT", "7860")),
    )
