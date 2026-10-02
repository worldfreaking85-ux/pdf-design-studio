"""
Fine-tuning files made from the examples, in backend/learned/finetune/:

  plan.jsonl          chat examples for fine-tuning an LLM as the page planner: the stories
                      of a real page in, that paper's choices (lead, importance, headline) out
  category.jsonl      text → category, for fine-tuning a classifier
  layout_coco.json    page images + blocks in COCO format, for fine-tuning a layout
                      detector (DocLayout-YOLO) on newspaper pages; images are in ../pages/
"""
import json
from collections import defaultdict
from typing import Any

from app.prompts.editor import EDITOR_SYSTEM

from .features import kind
from .paths import FINETUNE, PAGES

COCO_CLASSES = ("title", "text", "image", "caption", "other")
MIN_STORIES_PER_PAGE = 2
MAX_STORY_CHARS = 4_000


def _plan_examples(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    pages: dict[tuple[str, int], list[dict[str, Any]]] = defaultdict(list)
    for r in rows:
        if r["kind"] == "story" and r["data"].get("body") and r["data"].get("headline"):
            pages[(r["path"], r["page"])].append(r)
    out = []
    for stories in pages.values():
        if len(stories) < MIN_STORIES_PER_PAGE:
            continue
        stories.sort(key=lambda r: r["data"]["rank"])
        ids = {r["id"]: f"s{i}" for i, r in enumerate(stories, 1)}
        batch = "\n\n".join(f"[{ids[r['id']]}]\n{r['data']['body'][:MAX_STORY_CHARS]}" for r in stories)
        answer = {
            "lead_id": ids[stories[0]["id"]],
            "stories": [{"id": ids[r["id"]], "importance": r["data"]["importance"],
                         "category": r["category"] if r["category_known"] else "general",
                         "headline": r["data"]["headline"], "summary": "", "related": []} for r in stories],
        }
        out.append({"messages": [
            {"role": "system", "content": EDITOR_SYSTEM},
            {"role": "user", "content": batch},
            {"role": "assistant", "content": json.dumps(answer, ensure_ascii=False)},
        ]})
    return out


def _coco(rows: list[dict[str, Any]]) -> dict[str, Any]:
    images, annotations = [], []
    for r in rows:
        d = r["data"]
        if r["kind"] not in ("page", "guide_image") or not d.get("blocks") or not (PAGES / d.get("image", "")).is_file():
            continue
        image_id = len(images) + 1
        w, h = d["width"], d["height"]
        images.append({"id": image_id, "file_name": d["image"], "width": w, "height": h})
        for b in d["blocks"]:
            x0, y0, x1, y1 = b["box"]
            box = [round(x0 * w, 1), round(y0 * h, 1), round((x1 - x0) * w, 1), round((y1 - y0) * h, 1)]
            annotations.append({"id": len(annotations) + 1, "image_id": image_id,
                                "category_id": COCO_CLASSES.index(kind(b.get("label", ""))) + 1,
                                "bbox": box, "area": round(box[2] * box[3], 1), "iscrowd": 0})
    return {"images": images, "annotations": annotations,
            "categories": [{"id": i, "name": n} for i, n in enumerate(COCO_CLASSES, 1)]}


def export_all(rows: list[dict[str, Any]]) -> dict[str, Any]:
    FINETUNE.mkdir(parents=True, exist_ok=True)
    plan = _plan_examples(rows)
    category = [{"text": r["text"], "label": r["category"]} for r in rows
                if r["text"].strip() and (r["kind"] in ("news", "feedback") or (r["kind"] == "story" and r["category_known"]))]
    coco = _coco(rows)
    for name, items in (("plan.jsonl", plan), ("category.jsonl", category)):
        with (FINETUNE / name).open("w", encoding="utf-8") as f:
            f.writelines(json.dumps(item, ensure_ascii=False) + "\n" for item in items)
    (FINETUNE / "layout_coco.json").write_text(json.dumps(coco, ensure_ascii=False), encoding="utf-8")
    return {
        "folder": str(FINETUNE),
        "plan_examples": len(plan),
        "category_examples": len(category),
        "layout_pages": len(coco["images"]),
        "layout_boxes": len(coco["annotations"]),
    }
