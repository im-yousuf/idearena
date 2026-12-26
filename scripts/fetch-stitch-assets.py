"""Fetch canonical brand/Yuta assets from the IDEArena Stitch project via its MCP endpoint."""
import base64
import json
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIG = Path.home() / ".config" / "opencode" / "opencode.jsonc"
PROJECT_ID = "11978027349961034494"
ENDPOINT = "https://stitch.googleapis.com/mcp"

ASSETS = [
    "images/idearena_icon.svg",
    "images/idearena_logo_horizontal.svg",
    "images/yuta_waving.jpg",
    "images/yuta_teaching.jpg",
    "images/yuta_thinking.jpg",
    "images/yuta_celebrating.jpg",
    "images/yuta_curious.jpg",
    "images/student_avatar.jpg",
]


def api_key():
    text = CONFIG.read_text(encoding="utf-8")
    match = re.search(r'"X-Goog-Api-Key"\s*:\s*"([^"]+)"', text)
    if not match:
        sys.exit("X-Goog-Api-Key not found in " + str(CONFIG))
    return match.group(1)


def fetch_resource(uri, key):
    payload = {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "resources/read",
        "params": {"uri": uri},
    }
    req = urllib.request.Request(
        ENDPOINT,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "X-Goog-Api-Key": key,
            "Accept": "application/json, text/event-stream",
        },
        method="POST",
    )
    with urllib.request.urlopen(req) as resp:
        result = json.loads(resp.read().decode("utf-8"))
    if "error" in result:
        raise RuntimeError(result["error"])
    return result["result"]["contents"][0]


def main():
    key = api_key()
    out_dir = ROOT / "public" / "assets"
    out_dir.mkdir(parents=True, exist_ok=True)
    for path in ASSETS:
        uri = f"stitch://projects/{PROJECT_ID}/files/{path}"
        content = fetch_resource(uri, key)
        target = out_dir / Path(path).name
        if content.get("text") is not None:
            target.write_text(content["text"], encoding="utf-8")
        else:
            target.write_bytes(base64.b64decode(content["blob"]))
        print(f"{target.relative_to(ROOT)} ({content.get('mimeType')})")


if __name__ == "__main__":
    main()
