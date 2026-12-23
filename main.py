import json
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

BASE = Path(__file__).parent
app = FastAPI()


@app.get("/api/thu")
def lay_thu():
    return json.loads((BASE / "loichuc.json").read_text(encoding="utf-8"))


@app.get("/api/anh")
def lay_anh():
    duoi = {".jpg", ".jpeg", ".png", ".webp"}
    thu_muc = BASE / "static" / "anh"
    if not thu_muc.is_dir():
        return []
    return [f"anh/{f.name}" for f in sorted(thu_muc.iterdir()) if f.suffix.lower() in duoi]


@app.get("/api/decor")
def lay_decor():
    duoi = {".png", ".webp", ".gif"}
    thu_muc = BASE / "static" / "decor"
    if not thu_muc.is_dir():
        return []
    return [f"decor/{f.name}" for f in sorted(thu_muc.iterdir()) if f.suffix.lower() in duoi]


# Đặt sau API để không che mất /api/...
app.mount("/", StaticFiles(directory=BASE / "static", html=True), name="static")