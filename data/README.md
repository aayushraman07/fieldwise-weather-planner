# Historical sample data

`chennai_2025.csv` was downloaded from the Open-Meteo Historical Weather API on 23 December 2026.

- Location requested: Chennai, India (`13.0827, 80.2707`)
- Returned grid point: `13.110721, 80.2459`, elevation 12 m
- Period: 1 January–31 December 2025 (365 daily records)
- Time zone: `Asia/Kolkata`
- Archive endpoint: <https://archive-api.open-meteo.com/v1/archive?latitude=13.0827&longitude=80.2707&start_date=2025-01-01&end_date=2025-12-31&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration&timezone=Asia%2FKolkata>
- Source documentation: <https://open-meteo.com/en/docs/historical-weather-api>
- Data license: [CC BY 4.0](https://open-meteo.com/en/license)

The downloaded JSON daily arrays were converted to a CSV with the fields below. Values were not otherwise changed.

| Column | Unit | Description |
| --- | --- | --- |
| `date` | ISO date | Local date in Asia/Kolkata. |
| `temperature_max_c` | °C | Daily maximum 2 m temperature. |
| `temperature_min_c` | °C | Daily minimum 2 m temperature. |
| `precipitation_mm` | mm | Daily precipitation sum. |
| `et0_mm` | mm | Daily FAO reference evapotranspiration. |

This is a single-year sample at a model grid point. It is not a station record, climatological normal, or crop-level estimate. Use `python scripts/download_sample.py --year 2025` to reproduce or choose a different year.
