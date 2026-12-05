# Weather App

Search any city, or use your location, to view current conditions and a 7-day forecast. Temperature can be shown in Celsius or Fahrenheit.

**Live demo:** [https://imtiazmahmud3438-ops.github.io/weather-app/](https://imtiazmahmud3438-ops.github.io/weather-app/)

![Screenshot of the weather app showing the forecast for Dhaka](screenshot.png)

## Features

- City search with live location suggestions
- Current weather: temperature, condition, "feels like", humidity, wind, pressure, visibility, UV index, and cloud cover
- 7-day forecast with daily high/low temperatures and chance of rain
- °C / °F toggle (wind and visibility units follow the selected system)
- "Use my location" button via the browser Geolocation API
- Dark and light themes, remembered in `localStorage`
- Weather data from [Open-Meteo](https://open-meteo.com/), including its geocoding API — no API key required
- Optional `?q=City` URL parameter (for example `?q=Dhaka`) to load a city on start

## Tech

- HTML5
- CSS3
- JavaScript
- [Open-Meteo Forecast API](https://open-meteo.com/)
- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api)

## How to run

Open `index.html` in a browser, or serve the folder locally:

```bash
python3 -m http.server 8080
```

Then visit [http://127.0.0.1:8080](http://127.0.0.1:8080). An internet connection is required to load weather data.

## License

Released under the [MIT License](LICENSE).
