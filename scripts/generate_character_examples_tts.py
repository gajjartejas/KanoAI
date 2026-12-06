#!/usr/bin/env python3
"""Generate missing Character Info examples with the shared Gujarati TTS pipeline."""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory

from generate_app_audio import CANONICAL_AUDIO_DIR, KANO_APP_ROOT, process_audio_task


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--force", action="store_true", help="Replace previously generated examples.")
    parser.add_argument("--workers", type=int, default=6)
    args = parser.parse_args()

    source = KANO_APP_ROOT / "app/assets/lang/sections/characterExamples.json"
    groups = json.loads(source.read_text(encoding="utf-8"))
    examples = [example for group in groups.values() for example in group]
    assets_root = KANO_APP_ROOT / "assets"
    api_key = os.environ.get("GOOGLE_TTS_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    pending = [
        example for example in examples
        if args.force or not (assets_root / example["audio_ios"]).is_file()
        or (assets_root / example["audio_ios"]).stat().st_size <= 500
    ]

    def generate(example: dict) -> tuple[str, bool, str]:
        # Generate into a temporary file so an interrupted run leaves existing audio intact.
        dest = assets_root / example["audio_ios"]
        dest.parent.mkdir(parents=True, exist_ok=True)
        name = dest.name
        with TemporaryDirectory(dir=dest.parent) as temporary:
            output = Path(temporary) / name
            result = process_audio_task((example["audio_ios"], example["text"], output), api_key)
            if result[1]:
                output.replace(dest)
            return result

    failures = []
    with ThreadPoolExecutor(max_workers=args.workers) as executor:
        jobs = [executor.submit(generate, example) for example in pending]
        for index, job in enumerate(as_completed(jobs), start=1):
            label, ok, message = job.result()
            if not ok:
                failures.append(label)
                print(f"{label}: {message}", flush=True)
            if index % 25 == 0 or index == len(jobs):
                print(f"Processed {index}/{len(jobs)} examples", flush=True)
    print(f"{len(examples) - len(failures)}/{len(examples)} examples available.", flush=True)
    if failures:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
