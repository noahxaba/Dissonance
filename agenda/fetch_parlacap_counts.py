"""Count parliament speeches per country, half-year and CAP topic.

Source: ParlaCAP speeches (ParlaMint corpora labelled with Comparative Agendas
Project major topics), as mirrored on Hugging Face:
    https://huggingface.co/datasets/Isabell1209/ParlaCAP.data.parquet
1,859,625 speeches, 28 parliaments, 1996 to March 2024. Columns used:
country, date, CAP_category, party_status (Coalition / Opposition).

This is an UNOFFICIAL mirror of a subset of ParlaCAP (the official release on
CLARIN.SI has about 8 million speeches). Germany is not in it.

We never download the 17 MB file: we ask the Hugging Face dataset server to
count matching rows (`/filter` endpoint, `length=0`). One HTTP call per cell.

Usage:
    python agenda/fetch_parlacap_counts.py            # writes data/raw/parlacap/*.csv
Network access to datasets-server.huggingface.co is required.
"""
import csv
import json
import os
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

DATASET = "Isabell1209/ParlaCAP.data.parquet"
API = "https://datasets-server.huggingface.co/filter"
CAP_TOPICS = [
    "Macroeconomics", "Civil Rights", "Health", "Agriculture", "Labor", "Education",
    "Environment", "Energy", "Immigration", "Transportation", "Law and Crime",
    "Social Welfare", "Housing", "Domestic Commerce", "Defense", "Technology",
    "Foreign Trade", "International Affairs", "Government Operations",
    "Public Lands", "Culture",
]
# ParlaCAP country codes (GB = UK parliament). YouGov tracker countries only.
COUNTRIES = {"GB": range(2010, 2024), "FR": range(2010, 2024), "IT": range(2010, 2024),
             "ES": range(2016, 2024), "DK": range(2016, 2024)}
OUT = os.path.join(os.path.dirname(__file__), "data", "raw", "parlacap")


def count(where: str) -> int:
    q = urllib.parse.urlencode({"dataset": DATASET, "config": "default", "split": "train",
                                "length": 0, "where": where})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(f"{API}?{q}", timeout=60) as r:
                return json.load(r)["num_rows_total"]
        except Exception:  # rate limit or network hiccup
            time.sleep(2.5 * (attempt + 1))
    raise RuntimeError(where)


def half_bounds(y: int, h: int):
    return (f"{y}-01-01", f"{y}-07-01") if h == 1 else (f"{y}-07-01", f"{y + 1}-01-01")


def main():
    os.makedirs(OUT, exist_ok=True)
    jobs = []
    for c, years in COUNTRIES.items():
        for y in years:
            for h in (1, 2):
                a, b = half_bounds(y, h)
                for t in CAP_TOPICS:
                    w = f"\"country\"='{c}' AND \"CAP_category\"='{t}' AND \"date\">='{a}' AND \"date\"<'{b}'"
                    jobs.append(((c, f"{y}H{h}", t), w))
    with ThreadPoolExecutor(6) as ex:
        res = list(ex.map(lambda j: (j[0], count(j[1])), jobs))
    with open(os.path.join(OUT, "speeches_by_topic_halfyear.csv"), "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["country", "half", "cap_topic", "n_speeches"])
        for (c, p, t), n in res:
            w.writerow([c, p, t, n])


if __name__ == "__main__":
    main()
