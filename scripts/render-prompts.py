"""Render the fixed output languages before bundling Convex."""
from pathlib import Path
import json
from jinja2 import Environment, FileSystemLoader, StrictUndefined

root = Path(__file__).resolve().parents[1]
template = Environment(
    loader=FileSystemLoader(root / "backend/prompts"), undefined=StrictUndefined
).get_template("timeline.jinja2")
languages = {"ko-KR": "한국어", "en-US": "English", "ja-JP": "日本語", "zh-CN": "简体中文"}
prompts = {code: template.render(language=name, locale=code) for code, name in languages.items()}
(root / "backend/prompts/timeline.generated.json").write_text(
    json.dumps(prompts, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
