
/* ==========================================
   HAZARDPULSE
   STAGE 5 - LIVE API INTEGRATION
========================================== */


/* 1. API CONFIGURATION */

const WEATHER_API =
    "https://api.open-meteo.com/v1/forecast";

const GEOCODING_API =
    "https://geocoding-api.open-meteo.com/v1/search";

const EARTHQUAKE_API =
    "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson";


/* 2. APPLICATION STATE */

let earthquakeData = [];
let selectedLocation = {
    name: "Barhi",
    country: "India",
    latitude: 23.90,
    longitude: 80.05
};


/* 3. HELPER FUNCTIONS */

function setMessage(elementId, message) {

    document.getElementById(elementId).textContent = message;

}

function formatNumber(value, digits = 1) {

    return Number(value).toFixed(digits);

}

function updateClock() {

    const now = new Date();

    document.getElementById("live-clock").textContent =
        now.toLocaleString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });

}

updateClock();

setInterval(updateClock, 1000);


/* 4. WEATHER CONDITION INTERPRETATION */

function getWeatherDescription(code) {

    const weatherCodes = {
        0: ["Clear Sky", "☀️"],
        1: ["Mainly Clear", "🌤️"],
        2: ["Partly Cloudy", "⛅"],
        3: ["Overcast", "☁️"],
        45: ["Foggy", "🌫️"],
        48: ["Depositing Rime Fog", "🌫️"],
        51: ["Light Drizzle", "🌦️"],
        53: ["Moderate Drizzle", "🌦️"],
        55: ["Dense Drizzle", "🌧️"],
        56: ["Freezing Drizzle", "🌧️"],
        57: ["Dense Freezing Drizzle", "🌧️"],
        61: ["Slight Rain", "🌧️"],
        63: ["Moderate Rain", "🌧️"],
        65: ["Heavy Rain", "🌧️"],
        66: ["Freezing Rain", "🌧️"],
        67: ["Heavy Freezing Rain", "🌧️"],
        71: ["Slight Snowfall", "🌨️"],
        73: ["Moderate Snowfall", "🌨️"],
        75: ["Heavy Snowfall", "❄️"],
        77: ["Snow Grains", "❄️"],
        80: ["Rain Showers", "🌦️"],
        81: ["Moderate Rain Showers", "🌧️"],
        82: ["Violent Rain Showers", "⛈️"],
        85: ["Snow Showers", "🌨️"],
        86: ["Heavy Snow Showers", "❄️"],
        95: ["Thunderstorm", "⛈️"],
        96: ["Thunderstorm with Hail", "⛈️"],
        99: ["Severe Thunderstorm with Hail", "⛈️"]
    };

    return weatherCodes[code] || ["Unknown Conditions", "🌤️"];

}


/* 5. FETCH WEATHER DATA */

async function loadWeather(latitude, longitude, locationName) {

    setMessage("weather-message", "Fetching live weather data...");

    const url = new URL(WEATHER_API);

    url.search = new URLSearchParams({
        latitude: latitude,
        longitude: longitude,
        current: [
            "temperature_2m",
            "relative_humidity_2m",
            "apparent_temperature",
            "precipitation",
            "weather_code",
            "wind_speed_10m"
        ].join(","),
        timezone: "auto"
    });

    try {

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Weather service returned an error.");
        }

        const data = await response.json();

        if (!data.current) {
            throw new Error("Weather data unavailable.");
        }

        const current = data.current;

        const description = getWeatherDescription(
            current.weather_code
        );

        document.getElementById("weather-icon").textContent =
            description[1];

        document.getElementById("weather-condition").textContent =
            description[0];

        document.getElementById("weather-location").textContent =
            locationName;

        document.getElementById("temperature").textContent =
            `${formatNumber(current.temperature_2m)}°C`;

        document.getElementById("humidity").textContent =
            `${current.relative_humidity_2m}%`;

        document.getElementById("wind-speed").textContent =
            `${formatNumber(current.wind_speed_10m)} km/h`;

        document.getElementById("precipitation").textContent =
            `${formatNumber(current.precipitation)} mm`;

        document.getElementById("weather-status").textContent =
            `${formatNumber(current.temperature_2m)}°C`;

        document.getElementById("region-count").textContent =
            locationName;

        setMessage(
            "weather-message",
            `Live weather retrieved successfully. Observation: ${current.time}`
        );

    } catch (error) {

        console.error("Weather API error:", error);

        setMessage(
            "weather-message",
            "Unable to retrieve weather. Check your internet connection and try again."
        );

    }

}


/* 6. SEARCH FOR A CITY */

async function searchCity() {

    const cityInput = document.getElementById("city-input");

    const city = cityInput.value.trim();

    if (!city) {

        setMessage("weather-message", "Please enter a city name.");

        return;

    }

    setMessage("weather-message", "Searching for location...");

    try {

        const url = new URL(GEOCODING_API);

        url.search = new URLSearchParams({
            name: city,
            count: "1",
            language: "en",
            format: "json"
        });

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Location search failed.");
        }

        const data = await response.json();

        if (!data.results || data.results.length === 0) {
            throw new Error("City not found.");
        }

        const result = data.results[0];

        selectedLocation = {
            name: result.name,
            country: result.country || "",
            latitude: result.latitude,
            longitude: result.longitude
        };

        const locationName = [
            selectedLocation.name,
            selectedLocation.country
        ].filter(Boolean).join(", ");

        await loadWeather(
            selectedLocation.latitude,
            selectedLocation.longitude,
            locationName
        );

    } catch (error) {

        console.error("Location search error:", error);

        setMessage(
            "weather-message",
            "Location not found. Try another city name."
        );

    }

}

document.getElementById("city-search-btn")
    .addEventListener("click", searchCity);

document.getElementById("city-input")
    .addEventListener("keydown", event => {

        if (event.key === "Enter") {
            searchCity();
        }

    });


/* 7. FETCH EARTHQUAKE DATA */

async function loadEarthquakes() {

    setMessage(
        "earthquake-message",
        "Fetching latest USGS earthquake records..."
    );

    try {

        const response = await fetch(EARTHQUAKE_API);

        if (!response.ok) {
            throw new Error("Earthquake service returned an error.");
        }

        const data = await response.json();

        if (!data.features) {
            throw new Error("Invalid earthquake data.");
        }

        earthquakeData = data.features.map(feature => {

            const properties = feature.properties;

            return {
                location: properties.place || "Unknown location",
                magnitude: properties.mag,
                depth: feature.geometry.coordinates[2],
                time: properties.time,
                url: properties.url
            };

        }).filter(event =>
            Number.isFinite(event.magnitude)
        );

        earthquakeData.sort((a, b) => b.time - a.time);

        displayEarthquakes(earthquakeData);

        displaySignificantEarthquakes();

        updateStatistics();

        setMessage(
            "earthquake-message",
            `Successfully retrieved ${earthquakeData.length} earthquake records from the past 24 hours.`
        );

    } catch (error) {

        console.error("Earthquake API error:", error);

        setMessage(
            "earthquake-message",
            "Unable to retrieve earthquake records. Please check your internet connection."
        );

    }

}


/* 8. DISPLAY EARTHQUAKE TABLE */

function displayEarthquakes(data) {

    const table = document.getElementById("earthquake-table");

    const emptyMessage = document.getElementById("no-earthquakes");

    table.innerHTML = "";

    if (data.length === 0) {

        emptyMessage.hidden = false;

        return;

    }

    emptyMessage.hidden = true;

    data.slice(0, 100).forEach(event => {

        const row = document.createElement("tr");

        const locationCell = document.createElement("td");
        locationCell.textContent = event.location;

        const magnitudeCell = document.createElement("td");
        magnitudeCell.className = "magnitude";
        magnitudeCell.textContent = event.magnitude.toFixed(1);

        const depthCell = document.createElement("td");
        depthCell.textContent =
            `${formatNumber(event.depth)} km`;

        const dateCell = document.createElement("td");
        dateCell.textContent =
            new Date(event.time).toLocaleString("en-IN");

        const detailsCell = document.createElement("td");

        const link = document.createElement("a");

        link.textContent = "View";
        link.href = event.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.className = "details-link";

        detailsCell.appendChild(link);

        row.append(
            locationCell,
            magnitudeCell,
            depthCell,
            dateCell,
            detailsCell
        );

        table.appendChild(row);

    });

}


/* 9. EARTHQUAKE SEARCH */

document.getElementById("earthquake-search")
    .addEventListener("input", function () {

        const query = this.value.toLowerCase();

        const filtered = earthquakeData.filter(event =>
            event.location.toLowerCase().includes(query)
        );

        displayEarthquakes(filtered);

    });


/* 10. SIGNIFICANT EARTHQUAKE OBSERVATIONS */

function displaySignificantEarthquakes() {

    const container = document.getElementById("alerts-container");

    container.innerHTML = "";

    const significant = earthquakeData.filter(event =>
        event.magnitude >= 4.5
    );

    if (significant.length === 0) {

        const message = document.createElement("p");

        message.className = "api-message";

        message.textContent =
            "No earthquakes of magnitude 4.5 or above were found in the current past-day feed.";

        container.appendChild(message);

        return;

    }

    significant.slice(0, 8).forEach(event => {

        const card = document.createElement("div");

        card.className = "alert-card";

        const heading = document.createElement("h3");

        heading.textContent =
            `Magnitude ${event.magnitude.toFixed(1)} Earthquake`;

        const location = document.createElement("p");

        location.textContent = event.location;

        const depth = document.createElement("p");

        depth.textContent =
            `Depth: ${formatNumber(event.depth)} km`;

        const date = document.createElement("p");

        date.textContent =
            new Date(event.time).toLocaleString("en-IN");

        const link = document.createElement("a");

        link.href = event.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "View official USGS record →";

        card.append(heading, location, depth, date, link);

        container.appendChild(card);

    });

}


/* 11. UPDATE DASHBOARD STATISTICS */

function updateStatistics() {

    const significantCount = earthquakeData.filter(event =>
        event.magnitude >= 4.5
    ).length;

    document.getElementById("active-alerts").textContent =
        significantCount.toString().padStart(2, "0");

    document.getElementById("earthquake-count").textContent =
        earthquakeData.length.toString();

}


/* 12. REFRESH ALL DATA */

async function refreshDashboard() {

    const button = document.getElementById("refresh-btn");

    button.disabled = true;

    button.textContent = "Refreshing...";

    const locationName = [
        selectedLocation.name,
        selectedLocation.country
    ].filter(Boolean).join(", ");

    await Promise.allSettled([

        loadWeather(
            selectedLocation.latitude,
            selectedLocation.longitude,
            locationName
        ),

        loadEarthquakes()

    ]);

    document.getElementById("last-updated").textContent =
        `Last checked: ${new Date().toLocaleString("en-IN")}`;

    button.disabled = false;

    button.textContent = "↻ Refresh";

}

document.getElementById("refresh-btn")
    .addEventListener("click", refreshDashboard);


/* 13. SIDEBAR NAVIGATION */

const navigationLinks = document.querySelectorAll(".nav-link");

navigationLinks.forEach(link => {

    link.addEventListener("click", function () {

        navigationLinks.forEach(item =>
            item.classList.remove("active")
        );

        this.classList.add("active");

        document.getElementById("sidebar")
            .classList.remove("open");

    });

});


/* 14. MOBILE MENU */

document.getElementById("menu-toggle")
    .addEventListener("click", function () {

        document.getElementById("sidebar")
            .classList.toggle("open");

    });


/* 15. AUTOMATIC DATA REFRESH */

async function initializeDashboard() {

    console.log("HAZARDPULSE initializing...");

    await refreshDashboard();

    console.log("HAZARDPULSE initialization complete.");

}

/* Start the dashboard */


async function initializeDashboard() {

    console.log("HAZARDPULSE initializing...");

    await Promise.allSettled([
        searchCity(),
        loadEarthquakes()
    ]);

    document.getElementById("last-updated").textContent =
        `Last checked: ${new Date().toLocaleString("en-IN")}`;

    console.log("HAZARDPULSE initialization complete.");

}

initializeDashboard();
/* =====================================
   HAZARDPULSE - STAGE 6
   INTERACTIVE DISASTER MAP
===================================== */

let hazardMap = null;
let earthquakeMarkers = null;

function initializeDisasterMap() {
    const mapElement = document.getElementById("disaster-map");

    if (!mapElement || typeof L === "undefined") {
        console.error("Map element or Leaflet library not found.");
        return;
    }

    // Prevent the map from initializing more than once.
    if (hazardMap) {
        hazardMap.invalidateSize();
        return;
    }

    // Start with a global view.
    hazardMap = L.map("disaster-map").setView([20, 0], 2);

    // OpenStreetMap background tiles.
   // Esri World Street Map - no API key required
L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    {
        attribution:
            'Tiles &copy; Esri &mdash; Sources: Esri, HERE, Garmin, OpenStreetMap contributors',
        maxZoom: 19
    }
).addTo(hazardMap);
    earthquakeMarkers = L.layerGroup().addTo(hazardMap);

    loadMapEarthquakes();

    // Fix map sizing after the dashboard has rendered.
    setTimeout(() => {
        hazardMap.invalidateSize();
    }, 300);
}

function getMagnitudeColor(magnitude) {
    if (magnitude >= 6) return "#ef4444";
    if (magnitude >= 5) return "#f97316";
    if (magnitude >= 4) return "#facc15";
    if (magnitude >= 2) return "#38bdf8";
    return "#22c55e";
}

function escapeMapText(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

async function loadMapEarthquakes() {
    const status = document.getElementById("map-status");

    if (!hazardMap || !earthquakeMarkers) return;

    try {
        if (status) {
            status.textContent = "Updating earthquake locations...";
        }

        const response = await fetch(
            "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson"
        );

        if (!response.ok) {
            throw new Error("Earthquake service returned an error.");
        }

        const data = await response.json();

        earthquakeMarkers.clearLayers();

        let plottedCount = 0;

        data.features.forEach(earthquake => {
            const coordinates = earthquake.geometry?.coordinates;
            const properties = earthquake.properties;

            if (!coordinates || !properties) return;

            const longitude = coordinates[0];
            const latitude = coordinates[1];
            const depth = coordinates[2];
            const magnitude = properties.mag;

            if (
                !Number.isFinite(latitude) ||
                !Number.isFinite(longitude) ||
                !Number.isFinite(magnitude)
            ) {
                return;
            }

            const color = getMagnitudeColor(magnitude);

            const marker = L.circleMarker(
                [latitude, longitude],
                {
                    radius: Math.max(4, Math.min(13, magnitude * 2)),
                    color: color,
                    fillColor: color,
                    fillOpacity: 0.75,
                    weight: 1.5
                }
            );

            const location = escapeMapText(
                properties.place || "Location unavailable"
            );

            const time = properties.time
                ? new Date(properties.time).toLocaleString()
                : "Time unavailable";

            const popupContent = `
                <div class="map-popup">
                    <div class="map-popup-title">
                        Earthquake: Magnitude ${magnitude.toFixed(1)}
                    </div>
                    <strong>Location:</strong> ${location}<br>
                    <strong>Depth:</strong> ${Number.isFinite(depth) ? depth.toFixed(1) + " km" : "Unavailable"}<br>
                    <strong>Time:</strong> ${escapeMapText(time)}<br>
                    <strong>Status:</strong> Recorded by USGS
                </div>
            `;

            marker.bindPopup(popupContent);
            marker.addTo(earthquakeMarkers);

            plottedCount++;
        });

        if (status) {
            status.textContent =
                `Live map updated: ${plottedCount} earthquake locations plotted. ` +
                `Source: USGS · Updated ${new Date().toLocaleTimeString()}`;
        }

    } catch (error) {
        console.error("Map earthquake loading error:", error);

        if (status) {
            status.textContent =
                "Unable to update map data. Please check your internet connection and try again.";
        }
    }
}

// Initialize the map after the page has loaded.
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeDisasterMap);
} else {
    initializeDisasterMap();
}

// Refresh map markers every 60 seconds.
setInterval(() => {
    if (hazardMap) {
        loadMapEarthquakes();
    }
}, 60000);