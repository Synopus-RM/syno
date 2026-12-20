"""Syno 3D: Tripo, the paid fallback, through Tripo's official Python SDK.

Refuses to spend unless 3d/assets.json already holds an owner-approved spend
entry for Tripo (manifest.mjs spend ... --approved), and records what was
actually spent against that entry. Downloads into 3d/source/generated/ and
records each model as a draft asset.

Needs: pip install tripo3d   and TRIPO_API_KEY in the environment (never in a file
the agent prints). The SDK talks to Tripo's current API (v3).

  python tripo_job.py balance
  python tripo_job.py image   <root> --spend 1 --id hero --image ref.png [--faces 40000] [--plan paid|free]
  python tripo_job.py text    <root> --spend 1 --id prop --prompt "..."  [--faces 20000]
  python tripo_job.py texture <root> --spend 2 --id hero-tex --task <model task id> [--prompt "..."]
  python tripo_job.py rig     <root> --spend 3 --id guide-rig --task <model task id> [--from guide]
  python tripo_job.py animate <root> --spend 4 --id guide-anim --task <rig task id> --clips preset:idle,preset:walk
"""
import argparse
import asyncio
import datetime
import json
import os
import sys
from pathlib import Path

MANIFEST = Path("3d") / "assets.json"
OUT = Path("3d") / "source" / "generated"


def load_manifest(root):
    path = Path(root) / MANIFEST
    if not path.exists():
        sys.exit(f"No {MANIFEST}. Run manifest.mjs init first.")
    return path, json.loads(path.read_text("utf8"))


def approved_spend(manifest, number):
    """Returns the 1-based spend entry if it is for Tripo and approved; else stops."""
    spend = manifest.get("spend", [])
    if not number or number < 1 or number > len(spend):
        sys.exit("Give --spend N: the number of an approved Tripo spend entry (manifest.mjs check lists them).")
    entry = spend[number - 1]
    if entry.get("tool", "").lower() != "tripo":
        sys.exit(f"Spend entry {number} is for {entry.get('tool')}, not Tripo.")
    if not entry.get("approvedOn"):
        sys.exit(f"Spend entry {number} has no owner approval. Ask the owner first.")
    return entry


def record(root, manifest_path, manifest, asset_id, file_path, plan, task_id, parent=None):
    licence = {"id": "tripo-free" if plan == "free" else "tripo-paid", "attribution": None, "accepted": None}
    if plan == "free":
        licence["attribution"] = "3D model generated with Tripo (tripo3d.ai), CC BY 4.0"
    entry = {
        "id": asset_id, "kind": "model", "path": str(Path(file_path).relative_to(root)), "source": "tripo",
        "sourceUrl": None, "licence": licence, "load": "lazy", "status": "draft",
        "addedOn": datetime.date.today().isoformat(), "generation": {"tripoTask": task_id},
        "note": "Tripo output. Clean up and optimise before review.",
    }
    if parent:
        entry["derivedFrom"] = parent
    assets = manifest.setdefault("assets", [])
    assets[:] = [a for a in assets if a.get("id") != asset_id] + [entry]
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", "utf8")


async def run(args):
    try:
        from tripo3d import TripoClient
    except ImportError:
        sys.exit("The Tripo SDK is not installed: pip install tripo3d")
    if not os.environ.get("TRIPO_API_KEY"):
        sys.exit("TRIPO_API_KEY is not set. Put it in the environment, never in the chat or a committed file.")

    async with TripoClient() as client:
        if args.cmd == "balance":
            b = await client.get_balance()
            print(json.dumps({"balance": getattr(b, "balance", None), "frozen": getattr(b, "frozen", None)}))
            return

        root = Path(args.root).resolve()
        manifest_path, manifest = load_manifest(root)
        spend = approved_spend(manifest, args.spend)
        before = (await client.get_balance()).balance

        if args.cmd == "image":
            task_id = await client.image_to_model(image=args.image, face_limit=args.faces, texture=True, pbr=True)
        elif args.cmd == "text":
            task_id = await client.text_to_model(prompt=args.prompt, face_limit=args.faces)
        elif args.cmd == "texture":
            task_id = await client.texture_model(original_model_task_id=args.task, text_prompt=args.prompt)
        elif args.cmd == "rig":
            task_id = await client.rig_model(original_model_task_id=args.task, out_format="glb")
        elif args.cmd == "animate":
            clips = [c.strip() for c in (args.clips or "preset:idle").split(",")][:5]
            task_id = await client.retarget(args.task, animations=clips, out_format="glb")
        else:
            sys.exit(f"Unknown command {args.cmd}")

        task = await client.wait_for_task(task_id, timeout=args.timeout)
        out_dir = root / OUT / args.id
        out_dir.mkdir(parents=True, exist_ok=True)
        files = await client.download_task_models(task, str(out_dir))
        model = files.get("model") or next((f for f in files.values() if f), None)
        if not model:
            sys.exit(f"Tripo task {task_id} finished without a model file.")

        after = (await client.get_balance()).balance
        spend["actual"] = (spend.get("actual") or 0) + max(before - after, 0)
        spend.setdefault("tasks", []).append(task_id)
        record(root, manifest_path, manifest, args.id, model, args.plan, task_id, args.from_id)
        print(json.dumps({"task": task_id, "file": model, "credits": before - after, "spendEntry": args.spend}))


def main():
    p = argparse.ArgumentParser(description="Tripo jobs for Syno 3D (paid; needs an approved spend entry).")
    p.add_argument("cmd", choices=["balance", "image", "text", "texture", "rig", "animate"])
    p.add_argument("root", nargs="?", default=".")
    p.add_argument("--spend", type=int)
    p.add_argument("--id")
    p.add_argument("--image")
    p.add_argument("--prompt")
    p.add_argument("--task")
    p.add_argument("--clips")
    p.add_argument("--faces", type=int, default=None)
    p.add_argument("--plan", choices=["paid", "free"], default="paid")
    p.add_argument("--from", dest="from_id")
    p.add_argument("--timeout", type=float, default=900)
    args = p.parse_args()
    if args.cmd != "balance" and not args.id:
        p.error("--id is required")
    asyncio.run(run(args))


if __name__ == "__main__":
    main()
