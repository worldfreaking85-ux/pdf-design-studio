"""
Add API keys and model names to the database (run inside the backend folder):

  python -m app.manage status                          what is connected
  python -m app.manage set-key gemini                  asks for the key (hidden while typing)
  python -m app.manage remove-key gemini
  python -m app.manage set-model gemini-pro <model name>
  python -m app.manage disable claude-opus             hide a model from the picker (enable = show)
  python -m app.manage read-page page.jpg              test PaddleOCR (free page reading) on one page
  python -m app.manage learn                           learn references/ + guide/ now and retrain
  python -m app.manage learn-status                    what has been learned, how good the models are
  python -m app.manage export-finetune                 write fine-tuning files to learned/finetune/

Companies: openai, anthropic, gemini, mistral. A running server picks changes up within a few seconds.
"""
import argparse
import asyncio
import getpass
import sys
import time
from pathlib import Path
from typing import Any

import httpx

from app.catalog import catalog
from app.config import settings
from app.db import keystore
from app.db.database import Session, engine, init_db
from app.db.seed import seed
from app.http import close_client, open_client
from app.vision import paddle_ocr

SERVER = f"http://{settings.host}:{settings.port}/api"


async def status() -> None:
    keys = dict(await keystore.list_keys())
    print("API keys")
    for provider, updated in keys.items():
        print(f"  {provider:10s} {'saved ' + updated.strftime('%d %b %Y') if updated else '-- not set --'}")
    print("\nModels")
    for m in await keystore.list_models():
        if m.provider == "auto":
            continue
        ready = m.enabled and bool(m.model_id) and keys.get(m.provider) is not None
        state = "connected" if ready else "hidden" if not m.enabled else "needs key" if m.model_id else "needs model name"
        print(f"  {m.key:14s} {m.model_id or '-':32s} {state}")
    print("\nOn this computer")
    print(f"  {'paddleocr':14s} {'installed' if paddle_ocr.available() else 'not installed (see ocr_worker/requirements.txt)'}")


async def read_page(path: Path) -> None:
    mime = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp"}.get(path.suffix.lower())
    if not mime:
        sys.exit("Use a PNG, JPEG or WebP image of the page")
    print("Reading the page (the first page takes longer while the models load)…")
    start = time.perf_counter()
    try:
        result = await paddle_ocr.parse(path.read_bytes(), mime)
    finally:
        paddle_ocr.close()
    print(f"{result['width']}x{result['height']} px, {len(result['blocks'])} blocks, {time.perf_counter() - start:.0f} s\n")
    for b in result["blocks"]:
        text = " ".join(b["text"].split())
        print(f"  {b['label']:18s} {b['box']}  {text[:70]}")


def print_training(report: dict[str, Any] | None) -> None:
    if not report:
        print("Not trained yet.")
        return
    print(f"Trained {report['trained_at']} from {report['examples'] or 'no examples'}")
    for name, info in report["models"].items():
        print(f"  {name:11s} trained  {info}")
    for name, why in report["skipped"].items():
        print(f"  {name:11s} waiting  {why}")


async def learning_status() -> None:
    from app.routes.learning import status as read_status

    st = await read_status()
    print(f"Folders: {st['folders']['references']}  and  {st['folders']['guide']}")
    print(f"Files learned: {st['files'] or 'none yet'}")
    for kind, by_category in st["examples"].items():
        print(f"  {kind:12s} {sum(by_category.values()):5d}  {by_category}")
    for path, note in st["problems"].items():
        print(f"  problem  {path}: {note[:160]}")
    print()
    print_training(st["training"])


async def _server_up(http: httpx.AsyncClient) -> bool:
    try:
        return (await http.get(f"{SERVER}/health", timeout=1)).is_success
    except httpx.HTTPError:
        return False


async def learn() -> None:
    """Asks the running server to learn (so two learners never read the same files), else learns here."""
    async with httpx.AsyncClient(timeout=10) as http:
        if await _server_up(http):
            print("The AI server is running — it is learning now:")
            await http.post(f"{SERVER}/learning/run")
            shown = ""
            while True:
                await asyncio.sleep(2)
                st = (await http.get(f"{SERVER}/learning/status")).json()
                lr = st["learner"]
                line = f"  {lr['state']} {lr['file']} {'page %d/%d' % tuple(lr['page']) if lr['page'][1] else ''}".rstrip()
                if line != shown:
                    print(line)
                    shown = line
                if lr["state"] == "idle":
                    break
            if lr["last_error"]:
                sys.exit(f"Learning failed: {lr['last_error']}")
            print_training(st["training"])
            return

    from app.learning.learner import learner

    await open_client()
    await catalog.reload()

    def progress(file: str, page: int, pages: int) -> None:
        print(f"  {file}  page {page}/{pages}" if pages > 1 else f"  {file}")

    learner._progress = progress  # type: ignore[method-assign]
    print("Learning references/ and guide/ (a newspaper page takes about a minute on this computer)…")
    try:
        report = await learner.run(retrain=True)
    finally:
        paddle_ocr.close()
        await close_client()
    if learner.last_error:
        sys.exit(f"Learning failed: {learner.last_error}")
    sync = learner.last_sync
    print(f"Read {len(sync['learned'])} new or changed files, forgot {len(sync['forgotten'])} deleted ones.")
    for path, error in sync["errors"].items():
        print(f"  could not read {path}: {error}")
    print_training(report)


async def run(args: argparse.Namespace) -> None:
    await init_db()
    async with Session() as session:
        await seed(session)
    try:
        match args.command:
            case "status":
                await status()
            case "read-page":
                await read_page(Path(args.image))
            case "learn":
                await learn()
            case "learn-status":
                await learning_status()
            case "export-finetune":
                from app.learning.learner import export_now

                for name, value in (await export_now()).items():
                    print(f"  {name:18s} {value}")
            case "set-key":
                key = args.key or getpass.getpass(f"Paste the {args.provider} API key (hidden): ")
                if len(key.strip()) < 10:
                    sys.exit("That doesn't look like an API key")
                once = keystore.single_copy(key)
                if len(once) < len("".join(key.split())):
                    print("The key was pasted more than once — saving it one time.")
                await keystore.set_key(args.provider, key)
                print(f"Saved the {args.provider} key (encrypted, {len(once)} characters).")
            case "remove-key":
                await keystore.delete_key(args.provider)
                print(f"Removed the {args.provider} key.")
            case "set-model":
                await keystore.update_model(args.model, model_id=args.name)
                print(f"{args.model} now uses {args.name}.")
            case "enable" | "disable":
                await keystore.update_model(args.model, enabled=args.command == "enable")
                print(f"{args.model} {args.command}d.")
    except (ValueError, LookupError, RuntimeError) as e:
        sys.exit(str(e))
    finally:
        await engine.dispose()


def main() -> None:
    parser = argparse.ArgumentParser(prog="python -m app.manage", description="Manage AI keys and models.")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("status")
    p = sub.add_parser("set-key")
    p.add_argument("provider", choices=keystore.PROVIDERS)
    p.add_argument("key", nargs="?", help="omit to type it hidden")
    sub.add_parser("remove-key").add_argument("provider", choices=keystore.PROVIDERS)
    p = sub.add_parser("set-model")
    p.add_argument("model", help="e.g. gemini-pro, claude-sonnet, gpt")
    p.add_argument("name", help="the company's model name")
    sub.add_parser("enable").add_argument("model")
    sub.add_parser("disable").add_argument("model")
    sub.add_parser("read-page").add_argument("image")
    sub.add_parser("learn")
    sub.add_parser("learn-status")
    sub.add_parser("export-finetune")
    asyncio.run(run(parser.parse_args()))


if __name__ == "__main__":
    main()
