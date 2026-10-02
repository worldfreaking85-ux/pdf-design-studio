"""
PaddleOCR helper process, started by app/vision/paddle_ocr.py with backend/.venv-ocr
(setup: ocr_worker/requirements.txt). Keeps the models loaded between pages.

stdin, one JSON per line:   {"id": 1, "path": "C:/.../page.png"}
stdout, one JSON per line:  {"id": 1, "result": {...}}  or  {"id": 1, "error": "..."}
Exits after IDLE_SECONDS without work so the memory is given back; the server restarts it when needed.
"""
import json
import os
import queue
import sys
import threading
import traceback

IDLE_SECONDS = 600

# Paddle prints progress to stdout (some of it from C++), so the replies get the
# real stdout and everything else goes to stderr (the server's log file).
_replies = os.fdopen(os.dup(1), "w", encoding="utf-8")
os.dup2(2, 1)
sys.stdout = sys.stderr
# Paddle runs small commands while loading; if they inherit the request pipe (which
# stays open) they wait on it forever, so they get an empty stdin instead.
_requests = os.fdopen(os.dup(0), "r", encoding="utf-8")
os.dup2(os.open(os.devnull, os.O_RDONLY), 0)
sys.stdin = open(os.devnull, encoding="utf-8")

_pipeline = None


def _load():
    global _pipeline
    if _pipeline is None:
        from paddleocr import PPStructureV3

        _pipeline = PPStructureV3(
            # The server text detector is ~3x slower and runs out of memory on 8 GB laptops.
            text_detection_model_name="PP-OCRv5_mobile_det",
            text_recognition_model_name="te_PP-OCRv5_mobile_rec",
            use_doc_orientation_classify=False,
            use_doc_unwarping=False,
            # Printed pages are upright; the line-orientation model flips Telugu lines and garbles them.
            use_textline_orientation=False,
            use_table_recognition=False,
            use_formula_recognition=False,
            use_seal_recognition=False,
            use_chart_recognition=False,
        )
    return _pipeline


def parse(path: str) -> dict:
    page = _load().predict(path)[0]
    res = page.json["res"]
    w, h = res["width"], res["height"]
    blocks = [
        {
            "label": b["block_label"],
            "box": [round(b["block_bbox"][0] / w, 4), round(b["block_bbox"][1] / h, 4),
                    round(b["block_bbox"][2] / w, 4), round(b["block_bbox"][3] / h, 4)],
            "text": b["block_content"].strip(),
            "order": b.get("block_order"),
        }
        for b in res["parsing_res_list"]
    ]
    return {"width": w, "height": h, "blocks": blocks, "markdown": page.markdown.get("markdown_texts", "")}


def _read_requests(q: "queue.Queue[str | None]") -> None:
    for line in _requests:
        q.put(line)
    q.put(None)


def main() -> None:
    q: "queue.Queue[str | None]" = queue.Queue()
    threading.Thread(target=_read_requests, args=(q,), daemon=True).start()
    while True:
        try:
            line = q.get(timeout=IDLE_SECONDS)
        except queue.Empty:
            return
        if line is None:
            return
        if not line.strip():
            continue
        req = json.loads(line)
        try:
            reply = {"id": req["id"], "result": parse(req["path"])}
        except Exception as e:
            traceback.print_exc()
            reply = {"id": req["id"], "error": f"{type(e).__name__}: {e}"}
        _replies.write(json.dumps(reply, ensure_ascii=False) + "\n")
        _replies.flush()


if __name__ == "__main__":
    main()
