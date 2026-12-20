"""Syno 3D: Higgsfield images and videos, through Higgsfield's official Python SDK.

Three uses, each recorded in 3d/assets.json:
  reference  an image to feed Hunyuan3D or Tripo (image to 3D); kept in 3d/source/refs/
  site       a hero video loop or still shown on the site; saved in site/public/media/
  reel       a clip for the promo reel (reel.mjs); kept in 3d/media/reel/

Paid. Refuses to run unless 3d/assets.json holds an owner-approved spend entry for
Higgsfield (manifest.mjs spend ... --approved). Each request id is saved in that
entry BEFORE waiting, so a timeout or a dropped connection is picked up with
`resume` instead of paying for the same job twice.

Needs: pip install higgsfield-client, and HF_KEY ("key:secret") or HF_API_KEY and
HF_API_SECRET in the environment (never in the chat or a committed file).
The app ids and their inputs are listed in Higgsfield Cloud (cloud.higgsfield.ai);
copy the exact id, for example bytedance/seedream/v4/text-to-image.

  python higgsfield.py image  <root> --spend 2 --id hero-ref --app <app id> --prompt "..." [--args '{"aspect_ratio":"1:1"}'] [--use reference]
  python higgsfield.py video  <root> --spend 2 --id hero-loop --app <app id> --image 3d/renders/hero.png --image-key <input name> --prompt "..." [--use site|reel]
  python higgsfield.py resume <root> --id hero-loop
"""
import argparse
import datetime
import json
import os
import sys
import time
import urllib.request
from pathlib import Path

MANIFEST = Path("3d") / "assets.json"
FOLDERS = {"reference": Path("3d") / "source" / "refs", "site": Path("site") / "public" / "media", "reel": Path("3d") / "media" / "reel"}
MEDIA_EXT = {".png", ".jpg", ".jpeg", ".webp", ".mp4", ".webm", ".mov", ".gif"}


def today():
    return datetime.date.today().isoformat()


def load_manifest(root):
    path = Path(root) / MANIFEST
    if not path.exists():
        sys.exit(f"No {MANIFEST}. Run manifest.mjs init first.")
    return path, json.loads(path.read_text("utf8"))


def save_manifest(path, manifest):
    path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", "utf8")


def approved_spend(manifest, number):
    """Returns the 1-based spend entry if it is for Higgsfield and approved; else stops."""
    spend = manifest.get("spend", [])
    if not number or number < 1 or number > len(spend):
        sys.exit("Give --spend N: the number of an approved Higgsfield spend entry (manifest.mjs check lists them).")
    entry = spend[number - 1]
    if entry.get("tool", "").lower() != "higgsfield":
        sys.exit(f"Spend entry {number} is for {entry.get('tool')}, not Higgsfield.")
    if not entry.get("approvedOn"):
        sys.exit(f"Spend entry {number} has no owner approval. Ask the owner first.")
    return entry


def find_request(manifest, asset_id):
    for n, entry in enumerate(manifest.get("spend", []), 1):
        for r in entry.get("requests", []):
            if r.get("id") == asset_id:
                return n, entry, r
    sys.exit(f"No Higgsfield request was recorded for {asset_id}.")


def media_urls(result):
    """Every media URL in a result, whatever shape the app returns (images[], video, videos[] ...)."""
    found = []

    def walk(x):
        if isinstance(x, dict):
            for k, v in x.items():
                if k == "url" and isinstance(v, str) and v.startswith(("http://", "https://", "file://")):
                    found.append(v)
                else:
                    walk(v)
        elif isinstance(x, list):
            for v in x:
                walk(v)

    walk(result)
    return list(dict.fromkeys(found))


def kind_of(path):
    return "video" if path.suffix.lower() in {".mp4", ".webm", ".mov"} else "image"


def download(urls, folder):
    folder.mkdir(parents=True, exist_ok=True)
    files = []
    for i, url in enumerate(urls, 1):
        ext = Path(url.split("?")[0]).suffix.lower()
        ext = ext if ext in MEDIA_EXT else ".bin"
        target = folder / f"{i:02d}{ext}"
        with urllib.request.urlopen(url, timeout=300) as r, open(target, "wb") as out:
            out.write(r.read())
        files.append(target)
    return files


def record(root, manifest, asset_id, files, use, req):
    """One draft asset per file: <id>, then <id>-2, <id>-3 ... for extra outputs."""
    assets = manifest.setdefault("assets", [])
    ids = []
    for i, f in enumerate(files):
        aid = asset_id if i == 0 else f"{asset_id}-{i + 1}"
        entry = {
            "id": aid, "kind": kind_of(f), "path": str(f.relative_to(root)), "source": "higgsfield", "sourceUrl": None,
            "licence": {"id": "higgsfield-paid", "attribution": None, "accepted": None},
            "load": "lazy", "status": "draft", "addedOn": today(), "use": use,
            "generation": {"app": req["app"], "requestId": req["requestId"], "prompt": req.get("prompt")},
            "bytes": f.stat().st_size,
        }
        assets[:] = [a for a in assets if a.get("id") != aid] + [entry]
        ids.append(aid)
    return ids


def wait_and_save(client, root, manifest_path, manifest, req, timeout):
    import higgsfield_client as hf

    controller = client.get_request_controller(req["requestId"])
    deadline = time.time() + timeout
    while True:
        status = controller.status()
        if isinstance(status, hf.Completed):
            break
        if isinstance(status, (hf.Failed, hf.NSFW, hf.Cancelled)):
            req["state"] = type(status).__name__.lower()
            save_manifest(manifest_path, manifest)
            hint = " The prompt or image was flagged as unsafe; change it." if isinstance(status, hf.NSFW) else ""
            sys.exit(f"Higgsfield request {req['requestId']} ended as {req['state']}.{hint}")
        if time.time() > deadline:
            sys.exit(f"Still running after {timeout} s. It is paid for and saved: run `higgsfield.py resume {root} --id {req['id']}` later.")
        time.sleep(4)
    result = controller.get()
    urls = media_urls(result)
    if not urls:
        sys.exit(f"Request {req['requestId']} finished without a media URL: {json.dumps(result)[:400]}")
    files = download(urls, Path(root) / FOLDERS[req["use"]] / req["id"])
    req["state"] = "done"
    ids = record(root, manifest, req["id"], files, req["use"], req)
    save_manifest(manifest_path, manifest)
    print(json.dumps({"request": req["requestId"], "assets": ids, "files": [str(f.relative_to(root)) for f in files]}))


def run(args):
    try:
        import higgsfield_client as hf
    except ImportError:
        sys.exit("The Higgsfield SDK is not installed: pip install higgsfield-client")
    if not (os.environ.get("HF_KEY") or (os.environ.get("HF_API_KEY") and os.environ.get("HF_API_SECRET"))):
        sys.exit("Set HF_KEY (or HF_API_KEY and HF_API_SECRET) in the environment, never in the chat or a committed file.")

    root = Path(args.root).resolve()
    manifest_path, manifest = load_manifest(root)
    client = hf.SyncClient()

    if args.cmd == "resume":
        _, _, req = find_request(manifest, args.id)
        return wait_and_save(client, root, manifest_path, manifest, req, args.timeout)

    entry = approved_spend(manifest, args.spend)
    if not args.app:
        sys.exit("Give --app: the exact Higgsfield app id from Higgsfield Cloud.")
    arguments = json.loads(args.args) if args.args else {}
    if args.prompt:
        arguments["prompt"] = args.prompt
    if args.cmd == "video":
        if not args.image or not args.image_key:
            sys.exit("A video from an image needs --image and --image-key (the app's input name for the image, as Higgsfield Cloud lists it).")
        image = args.image
        if not image.startswith(("http://", "https://")):
            image = client.upload_file(str((root / image) if not Path(image).is_absolute() else Path(image)))
        arguments[args.image_key] = image
    use = args.use or ("reference" if args.cmd == "image" else "site")

    controller = client.submit(args.app, arguments=arguments)
    req = {"id": args.id, "requestId": controller.request_id, "app": args.app, "use": use, "prompt": args.prompt, "on": today(), "state": "submitted"}
    entry.setdefault("requests", []).append(req)
    save_manifest(manifest_path, manifest)  # saved before waiting: a paid request is never lost
    wait_and_save(client, root, manifest_path, manifest, req, args.timeout)


def main():
    p = argparse.ArgumentParser(description="Higgsfield jobs for Syno 3D (paid; needs an approved spend entry).")
    p.add_argument("cmd", choices=["image", "video", "resume"])
    p.add_argument("root", nargs="?", default=".")
    p.add_argument("--spend", type=int)
    p.add_argument("--id", required=True)
    p.add_argument("--app")
    p.add_argument("--prompt")
    p.add_argument("--args", help="extra app inputs as JSON")
    p.add_argument("--image")
    p.add_argument("--image-key", dest="image_key")
    p.add_argument("--use", choices=list(FOLDERS))
    p.add_argument("--timeout", type=int, default=1200)
    run(p.parse_args())


if __name__ == "__main__":
    main()
