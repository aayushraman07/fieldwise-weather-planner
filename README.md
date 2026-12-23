<div align="center">

# Fieldwise 🌿

### Weather for the work ahead.

An open, lightweight field planner that turns a seven-day forecast into a few signals you can use before heading outdoors.

[![Live demo](https://img.shields.io/badge/Live%20demo-Open%20Fieldwise-255c44?style=for-the-badge)](https://aayushraman07.github.io/fieldwise-weather-planner/)
[![License: MIT](https://img.shields.io/badge/License-MIT-718b69?style=flat-square)](LICENSE)
[![Data: CC BY 4.0](https://img.shields.io/badge/weather%20data-CC%20BY%204.0-7194a5?style=flat-square)](https://open-meteo.com/en/license)
[![No build step](https://img.shields.io/badge/stack-vanilla%20JS%20%2B%20SVG-e6a54c?style=flat-square)](#run-it-locally)

<br />

![Illustrative Fieldwise interface preview](docs/preview.svg)

</div>

## Why Fieldwise

Forecasts are easier to act on when the useful parts are together. Fieldwise puts rain, heat and reference evapotranspiration into a simple seven-day view for growers and other people planning work outdoors. It is designed to be quick to read, usable on a phone, and transparent about where its signals come from.

The dashboard is a planning aid. It does not estimate farm-level conditions, prescribe irrigation, or replace official weather and heat alerts.

## What it does

- Shows current conditions and a seven-day forecast for five South Indian cities, with a place search for other locations.
- Summarizes forecast rainfall, reference ET₀, and the number of afternoons forecast to reach 35°C.
- Plots rainfall and reference evapotranspiration together so wet and higher-demand periods are easy to spot.
- Includes a downloaded, 365-day Chennai sample for 2025 and groups it by month to show its seasonal shape.
- Runs as a static site. No API key, account, build chain, or server is needed.
- Uses responsive layouts, semantic controls, keyboard place search, chart labels, and reduced-motion preferences.

## Try the live demo

**[Open Fieldwise](https://aayushraman07.github.io/fieldwise-weather-planner/)**

The browser requests live forecast data from Open-Meteo. The historical chart reads the checked-in CSV, so it remains available as a small local data example. If the live service is unavailable, the forecast area reports that clearly; it does not substitute stale values.

For a first deployment, open the repository's **Settings → Pages** and select **GitHub Actions** as the publishing source. The included workflow then deploys each push to `main`; GitHub can take a few minutes to publish the first run.

## Run it locally

The project uses browser-native HTML, CSS, JavaScript, Fetch, and SVG. Serve the folder over HTTP so the browser can load the CSV:

```bash
git clone https://github.com/aayushraman07/fieldwise-weather-planner.git
cd fieldwise-weather-planner
python -m http.server 8000
```

Open <http://localhost:8000>.

## Data and method

### Live forecast

The app requests current conditions and seven daily values from the [Open-Meteo Forecast API](https://open-meteo.com/en/docs). Forecasts are model output. They can change as new runs arrive and are not ground observations.

### Historical sample

[`data/chennai_2025.csv`](data/chennai_2025.csv) contains 365 daily values for Chennai. It was downloaded from the [Open-Meteo Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api) on 23 December 2026 for 1 January through 31 December 2025, using the returned grid point at 13.110721° N, 80.2459° E. The returned coordinates and local timezone are recorded in [`data/README.md`](data/README.md). Raw JSON arrays were converted to CSV; values were not otherwise changed. The chart sums daily precipitation and daily ET₀ by calendar month.

Run the standard-library downloader to fetch a different year or refresh the sample:

```bash
python scripts/download_sample.py --year 2025
```

### Signals in the interface

| Signal | Calculation | How to read it |
| --- | --- | --- |
| Rain this week | Sum of the seven daily forecast precipitation totals | A forecast total, not a local rain-gauge reading. |
| Reference ET₀ | Sum of daily FAO reference evapotranspiration estimates | Atmospheric demand over a reference surface; not crop water use or an irrigation amount. |
| Hot afternoons | Count of daily forecast maximum temperatures at or above 35°C | A simple project threshold, not an official heat warning or safety determination. |
| Seasonal chart | Sum of daily Chennai sample values by month in 2025 | One historical year for context, not a climate normal or anomaly. |

ET₀ is included as a way to discuss atmospheric demand alongside rain. Real crop water needs depend on crop type and growth stage, soil, irrigation, local microclimate, and observed field conditions. Use local agronomic advice for irrigation decisions, and official alerts for weather safety.

## Project structure

```text
├── index.html                 # Accessible dashboard shell
├── styles.css                 # Responsive visual system
├── app.js                     # Forecast fetch, calculations, and SVG charts
├── data/
│   ├── chennai_2025.csv       # Downloaded historical sample
│   └── README.md              # Provenance and field definitions
├── scripts/download_sample.py # Recreate the CSV with Python's standard library
└── .github/workflows/         # GitHub Pages deployment
```

## Contributing

Ideas and focused improvements are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md), explain the user problem an issue addresses, and keep metric labels and limitations explicit when changing the calculations.

## Attribution and license

Weather data are provided by [Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://open-meteo.com/en/license). Fieldwise gives credit here and in the app and identifies that the historical JSON was converted to CSV. Open-Meteo does not endorse this project. API availability and data accuracy are not guaranteed.

The Fieldwise source code is released under the [MIT License](LICENSE). The weather data keep their source license.

---

Built by [Ayush Ashutosh Raman](https://github.com/aayushraman07) · [Report a bug](https://github.com/aayushraman07/fieldwise-weather-planner/issues/new?template=bug_report.yml)
