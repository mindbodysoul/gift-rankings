#!/usr/bin/env python3
"""
Fetch recent YouTube ranking/review videos for a gift-ranking category and
accumulate their metadata + transcripts into data/youtube-research/<category>.json.

This script only COLLECTS raw data (metadata + transcript text). It never
invents a ranking: the `extractedRanking` field on each entry starts as null
and is meant to be filled in afterward by reading the transcript (by hand, or
by Claude) and recording what that specific video actually said.

Usage:
    python3 scripts/youtube_research.py <category-slug> "<search query>" [--max N] [--year YYYY]

Example:
    python3 scripts/youtube_research.py coffee-machines "best coffee machines 2026" --max 8
"""
import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
from datetime import date, datetime
from pathlib import Path

YT_DLP = os.path.expanduser("~/Library/Python/3.14/bin/yt-dlp")
REPO_ROOT = Path(__file__).resolve().parent.parent
STORE_DIR = REPO_ROOT / "data" / "youtube-research"

MIN_DURATION_SECONDS = 90  # skip Shorts


def run_search(query: str, max_results: int) -> list[dict]:
    cmd = [YT_DLP, f"ytsearch{max_results}:{query}", "--dump-json", "--no-download", "--no-warnings"]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
    results = []
    for line in proc.stdout.splitlines():
        line = line.strip()
        if not line.startswith("{"):
            continue
        try:
            results.append(json.loads(line))
        except json.JSONDecodeError:
            continue
    return results


def clean_vtt(path: Path) -> str:
    content = path.read_text(encoding="utf-8")
    blocks = content.split("\n\n")
    lines = []
    for block in blocks:
        for line in block.strip().split("\n"):
            if "-->" in line or line.strip() in ("", "WEBVTT") or line.startswith("Kind:") or line.startswith("Language:"):
                continue
            cleaned = re.sub(r"<[^>]+>", "", line).strip()
            if cleaned:
                lines.append(cleaned)
    deduped = []
    for l in lines:
        if not deduped or deduped[-1] != l:
            deduped.append(l)
    final = []
    for i, l in enumerate(deduped):
        if i + 1 < len(deduped) and deduped[i + 1].startswith(l):
            continue
        final.append(l)
    return " ".join(final)


def fetch_transcript(video_id: str) -> str | None:
    url = f"https://www.youtube.com/watch?v={video_id}"
    with tempfile.TemporaryDirectory() as tmp:
        out_base = os.path.join(tmp, "sub")
        cmd = [
            YT_DLP, url,
            "--write-auto-sub", "--sub-lang", "en", "--skip-download",
            "--sub-format", "vtt", "--no-warnings",
            "-o", out_base,
        ]
        subprocess.run(cmd, capture_output=True, text=True, timeout=120)
        vtt_path = Path(out_base + ".en.vtt")
        if vtt_path.exists():
            return clean_vtt(vtt_path)
    return None


def load_store(path: Path) -> list[dict]:
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    return []


def save_store(path: Path, entries: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(entries, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("category", help="category slug, e.g. coffee-machines")
    parser.add_argument("query", help="YouTube search query, e.g. 'best coffee machines 2026'")
    parser.add_argument("--max", type=int, default=8, help="max search results to consider (default 8)")
    parser.add_argument("--year", type=int, default=date.today().year, help="only keep videos uploaded in this year")
    args = parser.parse_args()

    store_path = STORE_DIR / f"{args.category}.json"
    entries = load_store(store_path)
    existing_ids = {e["videoId"] for e in entries}

    print(f"Searching YouTube for: {args.query!r} (max {args.max})", file=sys.stderr)
    results = run_search(args.query, args.max)
    print(f"Found {len(results)} results", file=sys.stderr)

    added = 0
    for r in results:
        video_id = r.get("id")
        if not video_id or video_id in existing_ids:
            continue
        upload_date = r.get("upload_date")  # YYYYMMDD
        if not upload_date or int(upload_date[:4]) != args.year:
            continue
        duration = r.get("duration") or 0
        if duration < MIN_DURATION_SECONDS:
            continue

        title = r.get("title", "")
        print(f"Fetching transcript for {video_id}: {title[:60]}", file=sys.stderr)
        transcript = fetch_transcript(video_id)

        published = f"{upload_date[:4]}-{upload_date[4:6]}-{upload_date[6:8]}"
        entry = {
            "videoId": video_id,
            "url": f"https://www.youtube.com/watch?v={video_id}",
            "title": title,
            "channel": r.get("channel") or r.get("uploader"),
            "publishedDate": published,
            "viewCount": r.get("view_count"),
            "durationSeconds": duration,
            "fetchedAt": date.today().isoformat(),
            "transcriptText": transcript,
            "extractedRanking": None,
            "notes": None,
        }
        entries.append(entry)
        existing_ids.add(video_id)
        added += 1

    save_store(store_path, entries)
    print(f"Added {added} new video(s). Store now has {len(entries)} total: {store_path}", file=sys.stderr)


if __name__ == "__main__":
    main()
