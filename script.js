(function () {
  const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
  const REVERSE_URL = "https://geocoding-api.open-meteo.com/v1/reverse";
  const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

  const input = document.getElementById("city-input");
  const form = document.querySelector(".search-form");
  const suggestionsEl = document.getElementById("suggestions");
  const statusEl = document.getElementById("status");
  const currentEl = document.getElementById("current");
  const forecastWrap = document.getElementById("forecast-wrap");
  const forecastEl = document.getElementById("forecast");
  const geoBtn = document.getElementById("geo-btn");
  const unitButtons = document.querySelectorAll(".unit-toggle button");
  const themeToggle = document.querySelector(".theme-toggle");

  let unit = localStorage.getItem("weather-unit") || "celsius";
  let lastPlace = null;
  let lastWeather = null;
  let debounceId = 0;

  const WMO = {
    0: { label: "Clear sky", iconDay: "☀️", iconNight: "🌙", group: "clear" },
    1: { label: "Mainly clear", iconDay: "🌤️", iconNight: "🌙", group: "clear" },
    2: { label: "Partly cloudy", iconDay: "⛅", iconNight: "☁️", group: "cloudy" },
    3: { label: "Overcast", iconDay: "☁️", iconNight: "☁️", group: "cloudy" },
    45: { label: "Fog", iconDay: "🌫️", iconNight: "🌫️", group: "cloudy" },
    48: { label: "Depositing rime fog", iconDay: "🌫️", iconNight: "🌫️", group: "cloudy" },
    51: { label: "Light drizzle", iconDay: "🌦️", iconNight: "🌦️", group: "rain" },
    53: { label: "Moderate drizzle", iconDay: "🌦️", iconNight: "🌦️", group: "rain" },
    55: { label: "Dense drizzle", iconDay: "🌧️", iconNight: "🌧️", group: "rain" },
    56: { label: "Light freezing drizzle", iconDay: "🌧️", iconNight: "🌧️", group: "rain" },
    57: { label: "Dense freezing drizzle", iconDay: "🌧️", iconNight: "🌧️", group: "rain" },
    61: { label: "Slight rain", iconDay: "🌧️", iconNight: "🌧️", group: "rain" },
    63: { label: "Moderate rain", iconDay: "🌧️", iconNight: "🌧️", group: "rain" },
    65: { label: "Heavy rain", iconDay: "🌧️", iconNight: "🌧️", group: "rain" },
    66: { label: "Light freezing rain", iconDay: "🌧️", iconNight: "🌧️", group: "rain" },
    67: { label: "Heavy freezing rain", iconDay: "🌧️", iconNight: "🌧️", group: "rain" },
    71: { label: "Slight snow", iconDay: "🌨️", iconNight: "🌨️", group: "snow" },
    73: { label: "Moderate snow", iconDay: "🌨️", iconNight: "🌨️", group: "snow" },
    75: { label: "Heavy snow", iconDay: "❄️", iconNight: "❄️", group: "snow" },
    77: { label: "Snow grains", iconDay: "🌨️", iconNight: "🌨️", group: "snow" },
    80: { label: "Slight rain showers", iconDay: "🌦️", iconNight: "🌧️", group: "rain" },
    81: { label: "Moderate rain showers", iconDay: "🌧️", iconNight: "🌧️", group: "rain" },
    82: { label: "Violent rain showers", iconDay: "🌧️", iconNight: "🌧️", group: "rain" },
    85: { label: "Slight snow showers", iconDay: "🌨️", iconNight: "🌨️", group: "snow" },
    86: { label: "Heavy snow showers", iconDay: "❄️", iconNight: "❄️", group: "snow" },
    95: { label: "Thunderstorm", iconDay: "⛈️", iconNight: "⛈️", group: "storm" },
    96: { label: "Thunderstorm with slight hail", iconDay: "⛈️", iconNight: "⛈️", group: "storm" },
    99: { label: "Thunderstorm with heavy hail", iconDay: "⛈️", iconNight: "⛈️", group: "storm" }
  };

  function infoFor(code, isDay) {
    const entry = WMO[code] || { label: "Unknown conditions", iconDay: "🌡️", iconNight: "🌡️", group: "cloudy" };
    return {
      label: entry.label,
      icon: isDay ? entry.iconDay : entry.iconNight,
      group: entry.group + (entry.group === "clear" ? (isDay ? "-day" : "-night") : "")
    };
  }

  function toF(c) {
    return (c * 9) / 5 + 32;
  }

  function formatTemp(c) {
    if (c === null || c === undefined || Number.isNaN(c)) return "—";
    const value = unit === "fahrenheit" ? toF(c) : c;
    return Math.round(value) + "°";
  }

  function formatWind(kmh) {
    if (kmh === null || kmh === undefined) return "—";
    if (unit === "fahrenheit") return Math.round(kmh * 0.621371) + " mph";
    return Math.round(kmh) + " km/h";
  }

  function windDir(deg) {
    const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    return dirs[Math.round(deg / 45) % 8];
  }

  function formatVisibility(meters) {
    if (meters === null || meters === undefined) return "—";
    if (unit === "fahrenheit") {
      const miles = meters / 1609.34;
      return (miles >= 10 ? Math.round(miles) : miles.toFixed(1)) + " mi";
    }
    const km = meters / 1000;
    return (km >= 10 ? Math.round(km) : km.toFixed(1)) + " km";
  }


  function formatWallClock(iso) {
    const parts = String(iso).split("T");
    const datePart = parts[0];
    const timePart = (parts[1] || "00:00").slice(0, 5);
    const weekday = weekdayName(datePart);
    const bits = timePart.split(":");
    const hour = Number(bits[0]);
    const minute = bits[1] || "00";
    const ampm = hour >= 12 ? "PM" : "AM";
    const hour12 = ((hour + 11) % 12) + 1;
    return weekday + " " + hour12 + ":" + minute + " " + ampm;
  }

  function weekdayName(datePart) {
    const date = new Date(datePart + "T00:00:00Z");
    return date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
  }

  function setStatus(message, isError) {
    statusEl.textContent = message || "";
    statusEl.classList.toggle("error", Boolean(isError));
  }

  function placeLabel(place) {
    return [place.name, place.admin1, place.country].filter(Boolean).join(", ");
  }

  async function searchPlaces(name) {
    const url = GEO_URL + "?name=" + encodeURIComponent(name) + "&count=6&language=en&format=json";
    const res = await fetch(url);
    if (!res.ok) throw new Error("Could not search locations.");
    const data = await res.json();
    return data.results || [];
  }

  async function reverseGeocode(lat, lon) {
    try {
      const url = REVERSE_URL + "?latitude=" + lat + "&longitude=" + lon + "&language=en&format=json";
      const res = await fetch(url);
      if (!res.ok) return null;
      const data = await res.json();
      const first = (data.results && data.results[0]) || data;
      if (first && first.name) return first;
    } catch (err) {
      return null;
    }
    return null;
  }

  async function fetchWeather(lat, lon) {
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      current: [
        "temperature_2m",
        "relative_humidity_2m",
        "apparent_temperature",
        "weather_code",
        "wind_speed_10m",
        "wind_direction_10m",
        "pressure_msl",
        "visibility",
        "is_day",
        "uv_index",
        "precipitation",
        "cloud_cover"
      ].join(","),
      daily: [
        "weather_code",
        "temperature_2m_max",
        "temperature_2m_min",
        "precipitation_probability_max",
        "sunrise",
        "sunset",
        "uv_index_max"
      ].join(","),
      timezone: "auto",
      forecast_days: "7"
    });
    const res = await fetch(FORECAST_URL + "?" + params.toString());
    if (!res.ok) throw new Error("Could not load the forecast.");
    return res.json();
  }

  function render(place, weather) {
    lastPlace = place;
    lastWeather = weather;
    const current = weather.current;
    const isDay = current.is_day === 1;
    const info = infoFor(current.weather_code, isDay);

    document.body.setAttribute("data-condition", info.group);
    document.getElementById("place").textContent = placeLabel(place);
    document.getElementById("local-time").textContent =
      formatWallClock(current.time) + " · " + weather.timezone.replace(/_/g, " ");
    document.getElementById("temp").textContent = formatTemp(current.temperature_2m);
    document.getElementById("condition").textContent = info.label;
    document.getElementById("feels").textContent = "Feels like " + formatTemp(current.apparent_temperature);
    document.getElementById("hero-icon").textContent = info.icon;

    const metrics = [
      ["Humidity", Math.round(current.relative_humidity_2m) + "%"],
      ["Wind", formatWind(current.wind_speed_10m) + " " + windDir(current.wind_direction_10m)],
      ["Pressure", Math.round(current.pressure_msl) + " hPa"],
      ["Visibility", formatVisibility(current.visibility)],
      ["UV index", current.uv_index == null ? "—" : String(Math.round(current.uv_index))],
      ["Cloud cover", current.cloud_cover == null ? "—" : Math.round(current.cloud_cover) + "%"]
    ];
    document.getElementById("metrics").innerHTML = metrics
      .map(function (item) {
        return "<li><span class=\"label\">" + item[0] + "</span><span class=\"value\">" + item[1] + "</span></li>";
      })
      .join("");

    const days = weather.daily.time.map(function (date, i) {
      const dayInfo = infoFor(weather.daily.weather_code[i], true);
      const name = weekdayName(date);
      const pop = weather.daily.precipitation_probability_max[i];
      return (
        "<article class=\"day-card\">" +
        "<div class=\"name\">" + name + "</div>" +
        "<div class=\"icon\" aria-hidden=\"true\">" + dayInfo.icon + "</div>" +
        "<div class=\"temps\"><span class=\"max\">" + formatTemp(weather.daily.temperature_2m_max[i]) + "</span> <span class=\"min\">" + formatTemp(weather.daily.temperature_2m_min[i]) + "</span></div>" +
        "<div class=\"pop\">" + (pop == null ? "" : pop + "% rain") + "</div>" +
        "</article>"
      );
    });
    forecastEl.innerHTML = days.join("");

    currentEl.hidden = false;
    forecastWrap.hidden = false;
  }

  async function loadPlace(place) {
    setStatus("Loading weather for " + place.name + "…");
    suggestionsEl.hidden = true;
    input.value = placeLabel(place);
    const weather = await fetchWeather(place.latitude, place.longitude);
    render(place, weather);
    setStatus("");
  }

  function showSuggestions(places) {
    if (!places.length) {
      suggestionsEl.hidden = true;
      suggestionsEl.innerHTML = "";
      return;
    }
    suggestionsEl.innerHTML = places
      .map(function (place, index) {
        return "<li><button type=\"button\" data-index=\"" + index + "\">" + placeLabel(place) + "</button></li>";
      })
      .join("");
    suggestionsEl.hidden = false;
    suggestionsEl.querySelectorAll("button").forEach(function (button, index) {
      button.addEventListener("click", function () {
        loadPlace(places[index]).catch(function (err) {
          setStatus(err.message || "Something went wrong.", true);
        });
      });
    });
  }

  input.addEventListener("input", function () {
    const query = input.value.trim();
    clearTimeout(debounceId);
    if (query.length < 2) {
      suggestionsEl.hidden = true;
      return;
    }
    debounceId = setTimeout(function () {
      searchPlaces(query)
        .then(showSuggestions)
        .catch(function () {
          suggestionsEl.hidden = true;
        });
    }, 250);
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const query = input.value.trim();
    if (!query) return;
    setStatus("Searching…");
    searchPlaces(query)
      .then(function (places) {
        if (!places.length) {
          setStatus("No matching city found. Try a different name.", true);
          showSuggestions([]);
          return;
        }
        return loadPlace(places[0]);
      })
      .catch(function (err) {
        setStatus(err.message || "Search failed.", true);
      });
  });

  document.addEventListener("click", function (event) {
    if (!form.contains(event.target)) suggestionsEl.hidden = true;
  });

  geoBtn.addEventListener("click", function () {
    if (!navigator.geolocation) {
      setStatus("Geolocation is not supported in this browser.", true);
      return;
    }
    setStatus("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      function (position) {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        reverseGeocode(lat, lon)
          .then(function (place) {
            return loadPlace(
              place || {
                name: "Current location",
                latitude: lat,
                longitude: lon,
                country: "",
                admin1: ""
              }
            );
          })
          .catch(function (err) {
            setStatus(err.message || "Could not load weather for your location.", true);
          });
      },
      function () {
        setStatus("Location permission was denied or unavailable.", true);
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  });

  unitButtons.forEach(function (button) {
    button.classList.toggle("is-active", button.dataset.unit === unit);
    button.setAttribute("aria-pressed", button.dataset.unit === unit ? "true" : "false");
    button.addEventListener("click", function () {
      unit = button.dataset.unit;
      localStorage.setItem("weather-unit", unit);
      unitButtons.forEach(function (other) {
        other.classList.toggle("is-active", other.dataset.unit === unit);
        other.setAttribute("aria-pressed", other.dataset.unit === unit ? "true" : "false");
      });
      if (lastPlace && lastWeather) render(lastPlace, lastWeather);
    });
  });

  const root = document.documentElement;
  const storedTheme = localStorage.getItem("theme");
  const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
  root.setAttribute("data-theme", storedTheme || (prefersLight ? "light" : "dark"));
  document.body.setAttribute("data-theme", root.getAttribute("data-theme"));
  themeToggle.addEventListener("click", function () {
    const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    root.setAttribute("data-theme", next);
    document.body.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
  });

  const params = new URLSearchParams(window.location.search);
  const preset = params.get("q");
  if (preset) {
    input.value = preset;
    searchPlaces(preset)
      .then(function (places) {
        if (!places.length) {
          setStatus("No matching city found for “" + preset + "”.", true);
          return;
        }
        return loadPlace(places[0]);
      })
      .catch(function (err) {
        setStatus(err.message || "Could not load the requested city.", true);
      });
  } else {
    setStatus("Search for a city or use your location to get started.");
  }
})();
