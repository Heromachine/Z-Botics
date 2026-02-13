#!/usr/bin/env python3
"""
Write random box coordinates for the Z-Botics web client.

Usage:
  python tools/box_drop_trigger.py
      Manual mode: press Enter to drop a box, q to quit.

  python tools/box_drop_trigger.py --interval 2
      Timer mode: drops a box every 2 seconds until Ctrl+C.
"""

from __future__ import annotations

import argparse
import json
import random
import time
from datetime import datetime, timezone
from pathlib import Path

MAP_WIDTH = 1024
MAP_HEIGHT = 1024
DEFAULT_SIZE = 100


def trigger_file_path() -> Path:
    project_root = Path(__file__).resolve().parent.parent
    return project_root / "data" / "boxTrigger.json"


def load_existing(path: Path) -> dict:
    if not path.exists():
        return {}
    try:
        with path.open("r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def write_trigger(path: Path, payload: dict) -> None:
    tmp = path.with_suffix(".tmp")
    with tmp.open("w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)
        f.write("\n")
    tmp.replace(path)


def create_payload(prev: dict, size: int) -> dict:
    seq = int(prev.get("seq", 0)) + 1
    x = random.randint(0, MAP_WIDTH - 1)
    y = random.randint(0, MAP_HEIGHT - 1)
    now = datetime.now(timezone.utc).isoformat()
    return {"seq": seq, "x": x, "y": y, "size": size, "updated_at": now}


def drop_once(path: Path, size: int) -> dict:
    previous = load_existing(path)
    payload = create_payload(previous, size)
    write_trigger(path, payload)
    return payload


def run_manual(path: Path, size: int) -> None:
    print("Manual mode. Press Enter to drop a random box, q then Enter to quit.")
    while True:
        user_input = input("> ").strip().lower()
        if user_input in {"q", "quit", "exit"}:
            print("Exiting.")
            return
        payload = drop_once(path, size)
        print(
            f"Dropped box seq={payload['seq']} x={payload['x']} y={payload['y']} "
            f"size={payload['size']}"
        )


def run_interval(path: Path, size: int, seconds: float) -> None:
    print(f"Timer mode. Dropping a box every {seconds} seconds. Ctrl+C to stop.")
    while True:
        payload = drop_once(path, size)
        print(
            f"Dropped box seq={payload['seq']} x={payload['x']} y={payload['y']} "
            f"size={payload['size']}"
        )
        time.sleep(seconds)


def main() -> None:
    parser = argparse.ArgumentParser(description="Trigger random box spawns for Z-Botics.")
    parser.add_argument(
        "--interval",
        type=float,
        default=None,
        help="Seconds between drops. Omit for manual mode.",
    )
    parser.add_argument(
        "--size",
        type=int,
        default=DEFAULT_SIZE,
        help="Box size sent to the client (default: 100).",
    )
    args = parser.parse_args()

    path = trigger_file_path()
    path.parent.mkdir(parents=True, exist_ok=True)

    if args.interval is not None and args.interval <= 0:
        raise SystemExit("--interval must be > 0")

    if args.interval is None:
        run_manual(path, args.size)
    else:
        run_interval(path, args.size, args.interval)


if __name__ == "__main__":
    main()
