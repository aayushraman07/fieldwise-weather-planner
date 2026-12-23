#!/usr/bin/env python3
"""Download and convert a daily Chennai weather sample from Open-Meteo."""

from __future__ import annotations

import argparse
import csv
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUTPUT = ROOT / "data" / "chennai_2025.csv"
ENDPOINT = "https://archive-api.open-meteo.com/v1/archive"
VARIABLES = (
    "temperature_2m_max",
    "temperature_2m_min",
    "precipitation_sum",
    "et0_fao_evapotranspiration",
)
FIELDS = (
    "date",
    "temperature_max_c",
    "temperature_min_c",
    "precipitation_mm",
    "et0_mm",
)


def download(year: int) -> dict:
    params = urlencode(
        {
            "latitude": 13.0827,
            "longitude": 80.2707,
            "start_date": f"{year}-01-01",
            "end_date": f"{year}-12-31",
            "daily": ",".join(VARIABLES),
            "timezone": "Asia/Kolkata",
        }
    )
    request = Request(
        f"{ENDPOINT}?{params}",
        headers={"User-Agent": "FieldwiseWeatherPlanner/1.0 (open-source sample refresh)"},
    )
    with urlopen(request, timeout=45) as response:
        payload = json.load(response)
    if "error" in payload:
        raise RuntimeError(payload.get("reason", "Open-Meteo returned an error."))
    daily = payload.get("daily", {})
    columns = [daily.get("time", [])] + [daily.get(name, []) for name in VARIABLES]
    if not columns[0] or any(len(column) != len(columns[0]) for column in columns):
        raise RuntimeError("The API returned missing or misaligned daily arrays.")
    return payload


def write_csv(payload: dict, destination: Path) -> int:
    daily = payload["daily"]
    destination.parent.mkdir(parents=True, exist_ok=True)
    with destination.open("w", newline="", encoding="utf-8") as stream:
        writer = csv.writer(stream, lineterminator="\n")
        writer.writerow(FIELDS)
        count = len(daily["time"])
        for index in range(count):
            writer.writerow(
                [
                    daily["time"][index],
                    daily["temperature_2m_max"][index],
                    daily["temperature_2m_min"][index],
                    daily["precipitation_sum"][index],
                    daily["et0_fao_evapotranspiration"][index],
                ]
            )
    return count


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--year", type=int, default=2025, help="calendar year to download (default: 2025)")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT, help="output CSV path")
    args = parser.parse_args()
    if not 1940 <= args.year <= 2100:
        parser.error("--year must be between 1940 and 2100")
    try:
        payload = download(args.year)
        count = write_csv(payload, args.output)
    except Exception as error:  # Report network and API errors without a traceback by default.
        parser.exit(1, f"Could not download the sample: {error}\n")
    print(f"Wrote {count} daily rows to {args.output}")
    print(
        "Open-Meteo grid point: "
        f"{payload.get('latitude')}, {payload.get('longitude')} "
        f"({payload.get('timezone')})"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
