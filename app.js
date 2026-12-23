const API = 'https://api.open-meteo.com/v1/forecast';
const GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const CITIES = {
  Chennai: { latitude: 13.0827, longitude: 80.2707, country: 'India' },
  Coimbatore: { latitude: 11.0168, longitude: 76.9558, country: 'India' },
  Madurai: { latitude: 9.9252, longitude: 78.1198, country: 'India' },
  Bengaluru: { latitude: 12.9716, longitude: 77.5946, country: 'India' },
  Hyderabad: { latitude: 17.385, longitude: 78.4867, country: 'India' },
};
const WEATHER = {
  0: ['Clear sky', '☀'], 1: ['Mostly clear', '◒'], 2: ['Partly cloudy', '◒'], 3: ['Overcast', '☁'],
  45: ['Fog', '≋'], 48: ['Freezing fog', '≋'], 51: ['Light drizzle', '☂'], 53: ['Drizzle', '☂'], 55: ['Heavy drizzle', '☂'],
  56: ['Freezing drizzle', '☂'], 57: ['Heavy freezing drizzle', '☂'], 61: ['Light rain', '☂'], 63: ['Rain', '☂'], 65: ['Heavy rain', '☂'],
  66: ['Freezing rain', '☂'], 67: ['Heavy freezing rain', '☂'], 71: ['Light snow', '❄'], 73: ['Snow', '❄'], 75: ['Heavy snow', '❄'],
  77: ['Snow grains', '❄'], 80: ['Rain showers', '☂'], 81: ['Rain showers', '☂'], 82: ['Heavy showers', '☂'],
  85: ['Snow showers', '❄'], 86: ['Heavy snow showers', '❄'], 95: ['Thunderstorm', '⚡'], 96: ['Thunderstorm · hail', '⚡'], 99: ['Thunderstorm · hail', '⚡'],
};
let activeLocation = { name: 'Chennai', ...CITIES.Chennai };
let latestForecast = null;
let toastTimer;

const $ = (selector) => document.querySelector(selector);
const round = (value) => Number.isFinite(value) ? Math.round(value) : '—';
const weatherFor = (code) => WEATHER[code] || ['Mixed conditions', '◒'];
const dateLabel = (date, options) => new Intl.DateTimeFormat('en-IN', options).format(new Date(`${date}T12:00:00`));

function notify(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function formatLocalTime(iso, timezone) {
  try { return new Intl.DateTimeFormat('en-IN', { timeZone: timezone, hour: 'numeric', minute: '2-digit' }).format(new Date()); }
  catch { return new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); }
}

async function loadForecast(location) {
  activeLocation = location;
  $('#location-name').textContent = `${location.name}${location.country ? `, ${location.country}` : ''}`;
  $('#live-label').textContent = 'Updating…';
  $('#forecast-chart').innerHTML = '<div class="chart-loading">Gathering the latest outlook…</div>';
  try {
    const params = new URLSearchParams({
      latitude: location.latitude, longitude: location.longitude, timezone: 'auto', forecast_days: '7',
      current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,precipitation,weather_code,is_day',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,et0_fao_evapotranspiration,sunrise,sunset',
    });
    const response = await fetch(`${API}?${params}`);
    if (!response.ok) throw new Error(`Forecast service returned ${response.status}`);
    const data = await response.json();
    if (!data.current || !data.daily?.time?.length) throw new Error('The forecast response was incomplete.');
    latestForecast = data;
    renderForecast(data);
    $('#live-label').textContent = 'Live forecast';
  } catch (error) {
    $('#live-label').textContent = 'Forecast unavailable';
    $('#forecast-chart').innerHTML = '<div class="chart-loading">The forecast is temporarily unavailable. Check your connection and try another location.</div>';
    $('#day-strip').innerHTML = '';
    notify('Could not load the forecast. Please try again.');
    console.error('Fieldwise forecast error:', error);
  }
}

function renderForecast(data) {
  const current = data.current;
  const daily = data.daily;
  const [condition, icon] = weatherFor(current.weather_code);
  $('#current-icon').textContent = icon;
  $('#current-temp').textContent = round(current.temperature_2m);
  $('#current-condition').textContent = condition;
  $('#current-feels').textContent = `${round(current.apparent_temperature)}°`;
  $('#current-humidity').textContent = `${round(current.relative_humidity_2m)}%`;
  $('#current-wind').textContent = `${round(current.wind_speed_10m)} km/h`;
  $('#local-time').textContent = formatLocalTime(current.time, data.timezone);

  const rain = daily.precipitation_sum.map((v) => Number(v) || 0);
  const et0 = daily.et0_fao_evapotranspiration.map((v) => Number(v) || 0);
  const maxTemp = daily.temperature_2m_max.map((v) => Number(v));
  const rainTotal = rain.reduce((sum, value) => sum + value, 0);
  const demandTotal = et0.reduce((sum, value) => sum + value, 0);
  const hotDays = maxTemp.filter((value) => value >= 35).length;
  $('#rain-total').textContent = rainTotal < 10 ? rainTotal.toFixed(1) : round(rainTotal);
  $('#demand-total').textContent = demandTotal.toFixed(1);
  $('#heat-days').textContent = hotDays;
  $('#rain-note').textContent = rainTotal < 1 ? 'Little to no rain is forecast this week.' : `${rain.filter((v) => v >= 1).length} day${rain.filter((v) => v >= 1).length === 1 ? '' : 's'} with measurable rain expected.`;
  $('#heat-track-fill').style.width = `${(hotDays / 7) * 100}%`;
  const maxRain = Math.max(1, ...rain);
  $('#rain-bars').innerHTML = rain.map((value, index) => `<span title="${dateLabel(daily.time[index], { weekday: 'short' })}: ${value.toFixed(1)} mm" style="height:${Math.max(3, value / maxRain * 22)}px"></span>`).join('');
  renderForecastChart(daily);
  renderDayStrip(daily);
  renderFieldNote(daily, rain, hotDays);
}

function renderForecastChart(daily) {
  const rain = daily.precipitation_sum.map((v) => Number(v) || 0);
  const et0 = daily.et0_fao_evapotranspiration.map((v) => Number(v) || 0);
  const high = Math.max(10, ...rain, ...et0) * 1.15;
  const width = 840; const height = 155; const top = 12; const bottom = 23;
  const xStep = width / daily.time.length;
  const y = (value) => height - bottom - (value / high) * (height - top - bottom);
  const points = et0.map((value, i) => `${((i + .5) * xStep).toFixed(1)},${y(value).toFixed(1)}`).join(' ');
  const bars = rain.map((value, i) => {
    const barHeight = Math.max(value > 0 ? 2 : 0, (value / high) * (height - top - bottom));
    const x = i * xStep + xStep * .34;
    return `<rect x="${x.toFixed(1)}" y="${(height - bottom - barHeight).toFixed(1)}" width="${(xStep * .32).toFixed(1)}" height="${barHeight.toFixed(1)}" rx="3" fill="#86a8ab" opacity=".78"><title>${dateLabel(daily.time[i], { weekday: 'long' })}: ${value.toFixed(1)} mm rain</title></rect>`;
  }).join('');
  const circles = et0.map((value, i) => `<circle cx="${((i + .5) * xStep).toFixed(1)}" cy="${y(value).toFixed(1)}" r="3.2" fill="#d9a756" stroke="#fffef9" stroke-width="1.5"><title>${dateLabel(daily.time[i], { weekday: 'long' })}: ${value.toFixed(1)} mm reference ET₀</title></circle>`).join('');
  const grid = [0, .5, 1].map((part) => { const py = top + (height - top - bottom) * part; return `<line x1="0" y1="${py}" x2="${width}" y2="${py}" stroke="#e9ede5" stroke-width="1" stroke-dasharray="2 5"/>`; }).join('');
  $('#forecast-chart').innerHTML = `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">${grid}${bars}<polyline points="${points}" fill="none" stroke="#d9a756" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${circles}<line x1="0" y1="${height - bottom}" x2="${width}" y2="${height - bottom}" stroke="#dfe5dc"/>${daily.time.map((date, i) => `<text x="${((i + .5) * xStep).toFixed(1)}" y="${height - 5}" text-anchor="middle" fill="#929b91" font-size="9">${dateLabel(date, { weekday: 'short' })}</text>`).join('')}</svg>`;
}

function renderDayStrip(daily) {
  $('#day-strip').innerHTML = daily.time.map((date, i) => {
    const [condition, icon] = weatherFor(daily.weather_code[i]);
    return `<div class="day-item" title="${condition}; rain probability ${daily.precipitation_probability_max[i] ?? 'not available'}%"><div class="day-name">${i === 0 ? 'Today' : dateLabel(date, { weekday: 'short' })}</div><div class="day-symbol" aria-hidden="true">${icon}</div><div class="day-temp">${round(daily.temperature_2m_max[i])}° <span style="color:#a2aaa1">${round(daily.temperature_2m_min[i])}°</span></div><div class="day-rain">${Number(daily.precipitation_sum[i]).toFixed(1)} mm rain</div></div>`;
  }).join('');
}

function renderFieldNote(daily, rain, hotDays) {
  let note;
  const heavy = rain.findIndex((value) => value >= 20);
  const dryRun = rain.slice(0, 5).every((value) => value < 1);
  if (heavy >= 0) note = `A wetter day is in the outlook for ${dateLabel(daily.time[heavy], { weekday: 'long' })} (${rain[heavy].toFixed(1)} mm forecast). Recheck local conditions as it gets closer.`;
  else if (hotDays >= 3) note = `${hotDays} afternoons may reach 35°C or more. Consider checking local heat guidance before scheduling strenuous outdoor work.`;
  else if (dryRun) note = 'The first few days look relatively dry in this model. Compare the outlook with what you observe on the ground.';
  else note = 'A mixed week is in view. Keep an eye on daily updates before choosing a field window.';
  $('#note-copy').textContent = note;
}

function renderSeasonalChart(rows) {
  const monthly = Array.from({ length: 12 }, () => ({ rain: 0, et0: 0, n: 0 }));
  rows.forEach((row) => {
    const month = Number(row.date.slice(5, 7)) - 1;
    monthly[month].rain += Number(row.precipitation_mm) || 0;
    monthly[month].et0 += Number(row.et0_mm) || 0;
    monthly[month].n += 1;
  });
  const max = Math.max(...monthly.flatMap((m) => [m.rain, m.et0])) * 1.12 || 1;
  const width = 840; const height = 207; const top = 12; const bottom = 25;
  const step = width / 12; const plotHeight = height - top - bottom;
  const barWidth = 14;
  const bars = monthly.map((m, i) => {
    const bh = (m.rain / max) * plotHeight;
    const x = i * step + step * .5 - barWidth - 2;
    return `<rect x="${x.toFixed(1)}" y="${(height - bottom - bh).toFixed(1)}" width="${barWidth}" height="${bh.toFixed(1)}" rx="3" fill="#86a8ab" opacity=".85"><title>${new Date(2025, i, 1).toLocaleString('en', { month: 'long' })}: ${m.rain.toFixed(1)} mm rain</title></rect>`;
  }).join('');
  const points = monthly.map((m, i) => `${(i * step + step * .5 + 8).toFixed(1)},${(height - bottom - (m.et0 / max) * plotHeight).toFixed(1)}`).join(' ');
  const dots = monthly.map((m, i) => `<circle cx="${(i * step + step * .5 + 8).toFixed(1)}" cy="${(height - bottom - (m.et0 / max) * plotHeight).toFixed(1)}" r="3" fill="#d9a756" stroke="#fffef9" stroke-width="1"><title>${new Date(2025, i, 1).toLocaleString('en', { month: 'long' })}: ${m.et0.toFixed(1)} mm reference ET₀</title></circle>`).join('');
  const labels = monthly.map((_, i) => `<text x="${(i * step + step * .5).toFixed(1)}" y="${height - 5}" text-anchor="middle" fill="#949c93" font-size="9">${new Date(2025, i, 1).toLocaleString('en', { month: 'short' })}</text>`).join('');
  $('#seasonal-chart').innerHTML = `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="${height - bottom}" x2="${width}" y2="${height - bottom}" stroke="#dfe5dc"/>${bars}<polyline points="${points}" fill="none" stroke="#d9a756" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${dots}${labels}</svg>`;
}

async function loadHistoricalSample() {
  try {
    const response = await fetch('data/chennai_2025.csv');
    if (!response.ok) throw new Error(`Sample CSV returned ${response.status}`);
    const content = await response.text();
    const lines = content.trim().split(/\r?\n/);
    const header = lines.shift().split(',');
    const rows = lines.map((line) => Object.fromEntries(line.split(',').map((value, index) => [header[index], value])));
    if (rows.length < 300 || !header.includes('et0_mm')) throw new Error('Historical sample failed its basic shape check.');
    renderSeasonalChart(rows);
  } catch (error) {
    $('#seasonal-chart').innerHTML = '<div class="chart-loading">Historical data is unavailable. You can still use the live planner above.</div>';
    console.error('Fieldwise sample data error:', error);
  }
}

async function searchPlace() {
  const input = $('#place-search');
  const query = input.value.trim();
  if (!query) return;
  const button = $('#search-button');
  button.disabled = true;
  button.textContent = '…';
  try {
    const params = new URLSearchParams({ name: query, count: '1', language: 'en', format: 'json' });
    const response = await fetch(`${GEO}?${params}`);
    if (!response.ok) throw new Error('Place search unavailable.');
    const data = await response.json();
    const place = data.results?.[0];
    if (!place) { notify('No matching place found. Try a nearby town or city.'); return; }
    document.querySelectorAll('.city-tab').forEach((tab) => { tab.classList.remove('active'); tab.setAttribute('aria-pressed', 'false'); });
    await loadForecast({ name: place.name, country: place.country, latitude: place.latitude, longitude: place.longitude });
    input.value = '';
  } catch (error) {
    notify(error.message || 'Place search did not work.');
  } finally {
    button.disabled = false;
    button.textContent = '↗';
  }
}

document.querySelectorAll('.city-tab').forEach((tab) => tab.addEventListener('click', () => {
  document.querySelectorAll('.city-tab').forEach((item) => { item.classList.remove('active'); item.setAttribute('aria-pressed', 'false'); });
  tab.classList.add('active');
  tab.setAttribute('aria-pressed', 'true');
  const city = tab.dataset.city;
  loadForecast({ name: city, ...CITIES[city] });
}));
$('#search-button').addEventListener('click', searchPlace);
$('#place-search').addEventListener('keydown', (event) => { if (event.key === 'Enter') searchPlace(); });
loadForecast(activeLocation);
loadHistoricalSample();
