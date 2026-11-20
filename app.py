import gradio as gr


def greet(name: str) -> str:
    """Return a friendly greeting for the given name."""
    name = name.strip() or "World"
    return f"Hello, {name}! 👋"


demo = gr.Interface(
    fn=greet,
    inputs=gr.Textbox(label="Your name", placeholder="Type your name here"),
    outputs=gr.Textbox(label="Greeting"),
    title="Zxcvbnm",
    description="Edit app.py in VS Code, then push to Hugging Face to update this Space.",
)

demo.launch()
