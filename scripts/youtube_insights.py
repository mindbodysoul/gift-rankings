#!/usr/bin/env python3
"""
Summarize cross-video consensus from data/youtube-research/<category>.json.

Tallies how many distinct videos (and channels) mention each product, and in
how many of those it was called out as a top-3/#1 pick specifically. This is
meant to surface real signal (products multiple independent creators keep
recommending) rather than trusting any single video.

Usage:
    python3 scripts/youtube_insights.py <category-slug>
"""
import json
import sys
from collections import defaultdict
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
STORE_DIR = REPO_ROOT / "data" / "youtube-research"


def main():
    if len(sys.argv) != 2:
        print("Usage: python3 scripts/youtube_insights.py <category-slug>", file=sys.stderr)
        sys.exit(1)

    category = sys.argv[1]
    path = STORE_DIR / f"{category}.json"
    entries = json.loads(path.read_text(encoding="utf-8"))

    analyzed = [e for e in entries if e.get("extractedRanking")]
    skipped = len(entries) - len(analyzed)

    mentions = defaultdict(lambda: {"videos": set(), "channels": set(), "top3": 0, "firsts": 0})

    for e in analyzed:
        channel = e.get("channel") or e.get("videoId")
        for item in e["extractedRanking"]:
            name = item["productName"]
            m = mentions[name]
            m["videos"].add(e["videoId"])
            m["channels"].add(channel)
            pos = item.get("position")
            if pos == 1:
                m["firsts"] += 1
            if pos is not None and pos <= 3:
                m["top3"] += 1

    rows = sorted(
        mentions.items(),
        key=lambda kv: (len(kv[1]["channels"]), kv[1]["firsts"], kv[1]["top3"]),
        reverse=True,
    )

    print(f"Category: {category}")
    print(f"Videos in store: {len(entries)} | with extracted rankings: {len(analyzed)} | not yet analyzed: {skipped}")
    print()
    print(f"{'Product':<40} {'Videos':<8} {'Channels':<10} {'#1 picks':<10} {'Top-3 picks'}")
    for name, m in rows:
        print(f"{name:<40} {len(m['videos']):<8} {len(m['channels']):<10} {m['firsts']:<10} {m['top3']}")

    if skipped:
        print(f"\nNote: {skipped} video(s) in the store have no extractedRanking yet — read their transcriptText and fill it in to include them.")


if __name__ == "__main__":
    main()
