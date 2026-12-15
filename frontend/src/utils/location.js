const locationApiUrl = import.meta.env.VITE_LOCATION_API_URL || "/api/location";

function extractLocationName(payload) {
    if (!payload) return null;

    if (typeof payload === "string") return payload;

    if (Array.isArray(payload)) {
        return payload.map(extractLocationName).find(Boolean) ?? null;
    }

    if (typeof payload === "object") {
        const address = payload.address;

        if (address && typeof address === "object") {
            const area =
                address.suburb ||
                address.neighbourhood ||
                address.quarter ||
                address.residential ||
                address.hamlet;

            const city =
                address.city ||
                address.town ||
                address.municipality ||
                address.village;

            if (area && city && area.toLowerCase() !== city.toLowerCase()) {
                return `${area}, ${city}`;
            }

            return city || area || payload.display_name || null;
        }

        return payload.locationName ||
            payload.name ||
            payload.location ||
            payload.venue ||
            payload.city ||
            payload.display_name ||
            null;
    }

    return null;
}

function getCoordinates() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported"));
      return;
    }

    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 300000,
    });
  });
}

export async function getCurrentLocationName(fallback) {
  if (fallback && typeof fallback === "string" && fallback.trim() !== "" && fallback !== "Gurugram") {
    return fallback;
  }
  try {
    const position = await getCoordinates();
    const { latitude, longitude } = position.coords;
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
    );

    if (!response.ok) throw new Error(`Reverse geocoding failed with ${response.status}`);

    const locationName = extractLocationName(await response.json());
    if (locationName) return locationName;
  } catch {
    try {
      const response = await fetch(locationApiUrl);
      if (response.ok) {
        const locationName = extractLocationName(await response.json());
        if (locationName) return locationName;
      }
    } catch {
      // Use the booking location when GPS and API lookup are unavailable.
    }
  }

  return fallback;
}

export const KNOWN_CITIES = [
  "Mumbai", "Delhi", "Bengaluru", "Bangalore", "Hyderabad",
  "Ahmedabad", "Chennai", "Kolkata", "Pune", "Jaipur",
  "Surat", "Lucknow", "Kochi", "Chandigarh", "Goa",
  "Varanasi", "Amritsar", "Coimbatore", "Madurai",
  "Tiruchirappalli", "Trichy", "Salem"
];

export function extractCityName(rawLocation, defaultCity = "Chennai") {
  if (!rawLocation || typeof rawLocation !== "string") return defaultCity;
  const str = rawLocation.trim();
  if (!str) return defaultCity;
  const lower = str.toLowerCase();
  if (lower === "all" || lower === "all cities") {
    return "";
  }
  if (lower === "current location") {
    return defaultCity;
  }

  for (const city of KNOWN_CITIES) {
    if (containsLocationToken(lower, city.toLowerCase())) {
      return city.toLowerCase() === "bangalore" ? "Bengaluru" : city;
    }
  }

  const firstPart = str.split(",")[0].trim();
  return firstPart || defaultCity;
}

function containsLocationToken(text, token) {
  if (!text || !token) return false;
  let fromIndex = 0;
  while (fromIndex <= text.length - token.length) {
    const idx = text.indexOf(token, fromIndex);
    if (idx < 0) return false;
    const beforeOk = idx === 0 || !/[a-z0-9]/i.test(text[idx - 1]);
    const endIdx = idx + token.length;
    const afterOk = endIdx === text.length || !/[a-z0-9]/i.test(text[endIdx]);
    if (beforeOk && afterOk) return true;
    fromIndex = idx + 1;
  }
  return false;
}

const CITY_LOCALITIES = {
  chennai: [
    "chennai", "madras", "adyar", "t. nagar", "t nagar", "anna nagar",
    "alwarpet", "nungambakkam", "besant nagar", "mylapore", "velachery",
    "guindy", "omr", "ecr", "kilpauk", "tambaram", "porur", "koyambedu",
    "thiruvanmiyur", "egmore", "triplicane", "royapettah", "kodambakkam"
  ],
  mumbai: [
    "mumbai", "bombay", "bandra", "andheri", "colaba", "juhu", "dadar",
    "powai", "worli", "lower parel", "navi mumbai", "thane", "kurla",
    "borivali", "goregaon", "malad"
  ],
  bengaluru: [
    "bengaluru", "bangalore", "koramangala", "indiranagar", "whitefield",
    "hsr", "hsr layout", "jayanagar", "mg road", "electronic city",
    "marathahalli", "bellandur", "jp nagar", "hebbal"
  ],
  delhi: [
    "delhi", "new delhi", "ncr", "connaught place", "hauz khas",
    "saket", "dwarka", "rohini", "noida", "gurugram", "gurgaon",
    "vasant kunj", "karol bagh"
  ],
  hyderabad: [
    "hyderabad", "secunderabad", "hitec city", "gachibowli", "jubilee hills",
    "banjara hills", "madhapur", "kondapur", "kukatpally"
  ],
  kolkata: [
    "kolkata", "calcutta", "park street", "salt lake", "new town",
    "howrah", "ballygunge", "alipore"
  ],
  pune: [
    "pune", "koregaon park", "kothrud", "viman nagar", "baner",
    "hinjewadi", "wakad", "shivajinagar", "hadapsar"
  ],
  tiruchirappalli: ["tiruchirappalli", "trichy"],
  trichy: ["tiruchirappalli", "trichy"],
};

export function matchesCityLocation(targetLocation, cityQuery) {
  if (!cityQuery || !cityQuery.trim()) return true;
  if (!targetLocation) return false;
  const cleanCity = extractCityName(cityQuery, "").toLowerCase();
  if (!cleanCity || cleanCity === "all" || cleanCity === "all cities") return true;

  const target = String(targetLocation).toLowerCase();

  // Normalized key (e.g. bangalore -> bengaluru)
  const cityKey = cleanCity === "bangalore" ? "bengaluru" : cleanCity;

  // Check known locality keywords for this city
  const localities = CITY_LOCALITIES[cityKey];
  if (Array.isArray(localities)) {
    return localities.some((loc) => containsLocationToken(target, loc));
  }

  return containsLocationToken(target, cleanCity);
}

export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const nLat1 = Number(lat1);
  const nLon1 = Number(lon1);
  const nLat2 = Number(lat2);
  const nLon2 = Number(lon2);
  if (
    !Number.isFinite(nLat1) ||
    !Number.isFinite(nLon1) ||
    !Number.isFinite(nLat2) ||
    !Number.isFinite(nLon2)
  ) {
    return Number.POSITIVE_INFINITY;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(nLat2 - nLat1);
  const dLon = toRad(nLon2 - nLon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(nLat1)) *
      Math.cos(toRad(nLat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}
