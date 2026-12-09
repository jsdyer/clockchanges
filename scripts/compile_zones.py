"""Compile a reviewed IANA release. Reads TZif transition instants directly."""

import hashlib, json, subprocess, tarfile, tempfile, sys, zipfile, io
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo, _common

ROOT = Path(__file__).resolve().parents[1]
FILES = "africa antarctica asia australasia europe northamerica southamerica etcetera backward".split()


def epoch(y):
    return int(datetime(y, 1, 1, tzinfo=timezone.utc).timestamp())


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def write(name, d):
    (ROOT / "web" / name).write_text(
        json.dumps(d, ensure_ascii=False, separators=(",", ":")) + "\n"
    )


def compile_db(archive, places):
    start, end = epoch(1900), epoch(2051)
    with tempfile.TemporaryDirectory() as work:
        folder = Path(work)
        dest = folder / "out"
        with tarfile.open(archive) as f:
            for name in FILES + ["version"]:
                (folder / name).write_bytes(f.extractfile(name).read())
        version = (folder / "version").read_text().strip()
        subprocess.run(
            ["zic", "-b", "fat", "-r", f"@{start}/@{end}", "-d", str(dest), *FILES],
            cwd=folder,
            check=True,
        )
        zones = {}
        aliases = {}
        seen = {}
        for p in sorted(dest.rglob("*")):
            if not p.is_file():
                continue
            name = p.relative_to(dest).as_posix()
            ident = sha(p)
            if ident in seen:
                aliases[name] = seen[ident]
                continue
            seen[ident] = name
            with p.open("rb") as f:
                times = _common.load_data(f)[1]
            with p.open("rb") as f:
                zone = ZoneInfo.from_file(f)
            rows = []
            for t in [start] + [t for t in times if start < t < end]:
                dt = datetime.fromtimestamp(t, zone)
                v = [int(dt.utcoffset().total_seconds()), dt.tzname()]
                if not rows or rows[-1][1:] != v:
                    rows.append([t, *v])
            zones[name] = rows

        def get(name):
            return zones[aliases.get(name, name)]

        assert any(
            datetime.fromtimestamp(t, timezone.utc).strftime("%Y%m%d%H%M")
            == "198810300131"
            for t, *_ in get("America/St_Johns")
        )
        assert get("America/New_York")[-1][0] > epoch(2050)
        towns = []
        with zipfile.ZipFile(places) as z:
            for line in io.TextIOWrapper(z.open("cities500.txt"), encoding="utf8"):
                r = line.rstrip("\n").split("\t")
                zone = r[17]
                if zone not in aliases and zone not in zones:
                    continue
                if r[8] != "CA" and int(r[14]) < 100000 and r[7] != "PPLC":
                    continue
                towns.append([r[1], r[8], zone])
        write(
            "zones.json",
            dict(
                version=version,
                sha256=sha(archive),
                placesHash=sha(places),
                start=start,
                end=end,
                zones=zones,
                aliases=aliases,
                towns=towns,
            ),
        )
        print(version, len(zones) + len(aliases), len(towns))


if __name__ == "__main__":
    compile_db(*map(Path, sys.argv[1:]))
