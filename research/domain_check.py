"""Preliminary domain availability check over RDAP (the registries' own lookup service).

    python3 domain_check.py            -> writes domains.json + domains.md next to this file

RDAP answers 200 when a domain is registered and 404 when the registry has no record of it.
A 404 means "not registered at the moment of the lookup", not "guaranteed available":
premium/reserved names and registrar holds still have to be confirmed at checkout.
Every result carries the UTC time of the lookup.
"""
from __future__ import annotations

import json
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone, timedelta
from pathlib import Path

HERE = Path(__file__).resolve().parent
BOOTSTRAP = "https://data.iana.org/rdap/dns.json"

NAMES = ["naavai", "yaali", "porul", "vaasal", "nool", "kodai", "tinai", "thari", "aram", "avai", "muthu"]
TLDS = ["com", "in", "shop", "store", "world", "global"]
# two fallback patterns on .com for every name
PATTERNS = ["{n}world", "the{n}"]


def servers() -> dict[str, str]:
    with urllib.request.urlopen(BOOTSTRAP, timeout=20) as r:
        data = json.load(r)
    out = {}
    for tlds, urls in data["services"]:
        for t in tlds:
            out[t] = urls[0]
    return out


def lookup(base: str, domain: str) -> tuple[str, int | None]:
    url = base.rstrip("/") + "/domain/" + domain
    req = urllib.request.Request(url, headers={"Accept": "application/rdap+json", "User-Agent": "rdap-check/1.0"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                return "registered", r.status
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return "not registered", 404
            if e.code == 429:
                time.sleep(3 + attempt * 3)
                continue
            return f"error {e.code}", e.code
        except Exception as e:  # noqa: BLE001
            err = type(e).__name__
            time.sleep(2)
    return f"error {err}", None


def main() -> None:
    srv = servers()
    rows = []
    for n in NAMES:
        targets = [f"{n}.{t}" for t in TLDS] + [p.format(n=n) + ".com" for p in PATTERNS]
        for d in targets:
            tld = d.rsplit(".", 1)[1]
            base = srv.get(tld)
            if not base:
                rows.append({"name": n, "domain": d, "status": "no RDAP server", "http": None,
                             "checked_utc": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")})
                continue
            status, code = lookup(base, d)
            now = datetime.now(timezone.utc)
            rows.append({"name": n, "domain": d, "status": status, "http": code,
                         "checked_utc": now.strftime("%Y-%m-%d %H:%M:%S"),
                         "checked_ist": (now + timedelta(hours=5, minutes=30)).strftime("%Y-%m-%d %H:%M:%S"),
                         "rdap": base})
            print(f"{d:28s} {status:16s} {now:%Y-%m-%d %H:%M:%S} UTC", flush=True)
            time.sleep(0.35)
    (HERE / "domains.json").write_text(json.dumps(rows, indent=2, ensure_ascii=False))
    lines = ["# Preliminary domain lookups (RDAP)", "",
             "Source: each registry's RDAP service, found through the IANA bootstrap file " + BOOTSTRAP + ".",
             "'not registered' = the registry had no record at the time shown; confirm price/premium status at checkout.", "",
             "| Domain | Result | Checked (UTC) | Checked (IST) |", "|---|---|---|---|"]
    for r in rows:
        lines.append(f"| {r['domain']} | {r['status']} | {r['checked_utc']} | {r.get('checked_ist', '')} |")
    (HERE / "domains.md").write_text("\n".join(lines) + "\n")


if __name__ == "__main__":
    main()
