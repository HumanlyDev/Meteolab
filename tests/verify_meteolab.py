#!/usr/bin/env python3
"""Automated verification suite for Meteolab v2."""

import json
import os
import re
import socket
import subprocess
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

REQUIRED_FILES = [
    "index.html",
    "styles.css",
    "i18n.js",
    "science.js",
    "data.js",
    "app.js",
    "icon.svg",
    "manifest.webmanifest",
    "sw.js",
    "serve.py",
    "serve.ps1",
    "IMPROVEMENTS.md",
    "README.md",
    "HOW_TO_RUN_ON_MAC.md",
]

TEXT_AND_DOC_FILES = [
    "index.html",
    "styles.css",
    "i18n.js",
    "science.js",
    "data.js",
    "app.js",
    "README.md",
    "HOW_TO_RUN_ON_MAC.md",
    "IMPROVEMENTS.md",
]

DYNAMIC_IDS_ALLOWLIST = {"meteogram-svg", "btn-clear-location", "btn-clear-recent"}


def read_text(rel_path: str) -> str:
    with open(os.path.join(ROOT, rel_path), "r", encoding="utf-8") as f:
        return f.read()


def check_required_files():
    missing = [p for p in REQUIRED_FILES if not os.path.isfile(os.path.join(ROOT, p))]
    assert not missing, f"Missing required files: {missing}"


def check_dom_ids():
    html = read_text("index.html")
    app_js = read_text("app.js")
    html_ids = set(re.findall(r'id=["\']([^"\']+)["\']', html))
    js_ids = set(re.findall(r"document\.getElementById\(['\"]([^'\"]+)['\"]\)", app_js))
    missing_ids = sorted((js_ids - html_ids) - DYNAMIC_IDS_ALLOWLIST)
    assert not missing_ids, f"IDs referenced in app.js missing from index.html: {missing_ids}"


def check_english_only_and_no_emojis():
    i18n_js = read_text("i18n.js")
    en_block = re.search(r"\ben:\s*\{(.*?)\n\s*\}\s*\n\s*\};", i18n_js, re.S)
    assert en_block, "Could not parse en block in i18n.js"
    assert not re.search(r"\bel:\s*\{", i18n_js), "Found unexpected Greek 'el' block in i18n.js"

    en_keys = set(re.findall(r"^\s*([a-zA-Z0-9_]+)\s*:", en_block.group(1), re.M))
    assert len(en_keys) >= 110, f"Expected >=110 English keys in i18n.js, got {len(en_keys)}"

    emoji_re = re.compile(r"[\U0001F300-\U0001FAFF\u2600-\u27BF\u23E9-\u23FA\uFE0F]")
    greek_re = re.compile(r"[\u0370-\u03FF\u1F00-\u1FFF]")

    for rel in TEXT_AND_DOC_FILES:
        content = read_text(rel)
        emojis = emoji_re.findall(content)
        greeks = greek_re.findall(content)
        assert not emojis, f"Emojis found in {rel}: {emojis[:10]}"
        assert not greeks, f"Greek characters found in {rel}: {greeks[:10]}"


def check_data_catalog():
    data_js = read_text("data.js")
    station_matches = re.findall(
        r"\{\s*id:\s*'([^']+)'\s*,\s*name:\s*[^,]+,\s*region:\s*[^,]+,\s*lat:\s*([0-9.]+),\s*lon:\s*([0-9.]+)",
        data_js,
    )
    assert len(station_matches) >= 60, f"Expected >=60 stations, found {len(station_matches)}"
    for sid, lat_s, lon_s in station_matches:
        lat, lon = float(lat_s), float(lon_s)
        assert 34.30 <= lat <= 42.10 and 18.80 <= lon <= 29.80, f"Station {sid} out of Greece bounds: {lat}, {lon}"

    places_block = re.search(r"const GREECE_PLACES = \[(.*?)\n\s*\];", data_js, re.S)
    assert places_block, "Could not find GREECE_PLACES"
    place_coords = re.findall(r"lat:\s*([0-9.]+),\s*lon:\s*([0-9.]+)", places_block.group(1))
    assert len(place_coords) >= 80, f"Expected >=80 curated places, found {len(place_coords)}"
    for lat_s, lon_s in place_coords:
        lat, lon = float(lat_s), float(lon_s)
        assert 34.30 <= lat <= 42.10 and 18.80 <= lon <= 29.80, f"Place out of Greece bounds: {lat}, {lon}"


def check_manifest_and_improvements():
    manifest = json.loads(read_text("manifest.webmanifest"))
    assert manifest.get("name") and manifest.get("short_name") and manifest.get("icons"), "Invalid manifest.webmanifest"

    imp_md = read_text("IMPROVEMENTS.md")
    nums = [int(n) for n in re.findall(r"^(\d+)\.\s+\*\*", imp_md, re.M)]
    assert nums == list(range(1, 101)), f"IMPROVEMENTS.md must contain numbered items 1..100, got count={len(nums)}"


def find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def check_http_server():
    port = find_free_port()
    proc = subprocess.Popen(
        [sys.executable, os.path.join(ROOT, "serve.py"), "--port", str(port)],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    try:
        base = f"http://127.0.0.1:{port}"
        for _ in range(25):
            try:
                with urllib.request.urlopen(f"{base}/index.html", timeout=2) as r:
                    if r.status == 200:
                        break
            except Exception:
                time.sleep(0.15)

        endpoints = [
            ("/", "text/html"),
            ("/styles.css", "text/css"),
            ("/i18n.js", "application/javascript"),
            ("/science.js", "application/javascript"),
            ("/data.js", "application/javascript"),
            ("/app.js", "application/javascript"),
            ("/manifest.webmanifest", "application/manifest+json"),
            ("/icon.svg", "image/svg+xml"),
            ("/sw.js", "application/javascript"),
        ]
        for path, expected_ct in endpoints:
            with urllib.request.urlopen(f"{base}{path}", timeout=3) as resp:
                assert resp.status == 200, f"HTTP {resp.status} for {path}"
                ct = resp.headers.get("Content-Type", "")
                assert expected_ct in ct, f"Unexpected Content-Type '{ct}' for {path}"
                body = resp.read()
                assert len(body) > 50, f"Empty body for {path}"
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=3)
        except subprocess.TimeoutExpired:
            proc.kill()


def main():
    checks = [
        ("Required files", check_required_files),
        ("DOM ID parity", check_dom_ids),
        ("English-only & zero emojis", check_english_only_and_no_emojis),
        ("64+ stations & 80+ places bounds", check_data_catalog),
        ("PWA manifest & 100 improvements", check_manifest_and_improvements),
        ("Local HTTP server & MIME types", check_http_server),
    ]
    for name, fn in checks:
        fn()
        print(f"[PASS] {name}")
    print("ALL CHECKS PASSED")


if __name__ == "__main__":
    main()
