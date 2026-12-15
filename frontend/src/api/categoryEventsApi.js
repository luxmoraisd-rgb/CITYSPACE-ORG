import axiosInstance from "./axios.js";
import { isEventOnly } from "./eventsApi.js";
import {
  formatIsoOrDisplayDate,
  formatTimeSlot,
  isPresentOrFutureDateStr,
} from "../utils/eventSchedule";
import { extractCityName, matchesCityLocation } from "../utils/location";

export const fetchCategoryEvents = async (
  keywords = [],
  defaultCategory = "Events",
  fallbackImage = "",
  targetLocation = ""
) => {
  try {
    const res = await axiosInstance.get("/events");
    const rawList = Array.isArray(res.data) ? res.data : [];
    const list = rawList.filter((item) => {
      return isEventOnly(item) && isPresentOrFutureDateStr(item.eventDate || item.date);
    });
    if (list.length === 0) return [];

    let cityCandidate = targetLocation;
    if (!cityCandidate && typeof window !== "undefined") {
      try {
        const stored = JSON.parse(window.localStorage.getItem("cityspace_location") || "{}");
        cityCandidate = stored.selectedLocation || stored.detectedLocation || "";
      } catch {}
    }
    const cleanCity = extractCityName(cityCandidate, "Chennai");

    const lowerKeywords = keywords.map((k) => k.toLowerCase().trim()).filter(Boolean);

    let filtered = lowerKeywords.length === 0
      ? list
      : list.filter((item) => {
          const cat = String(item.categoryName || "").toLowerCase();
          const name = String(item.eventName || "").toLowerCase();
          const desc = String(item.eventDescription || "").toLowerCase();
          return lowerKeywords.some((k) => cat.includes(k) || name.includes(k) || desc.includes(k));
        });

    if (cleanCity && cleanCity.toLowerCase() !== "all" && cleanCity.toLowerCase() !== "all cities") {
      filtered = filtered.filter((item) =>
        matchesCityLocation(item.eventLocation || item.location, cleanCity)
      );
    }

    return filtered.map((e) => {
      const id = e.eventId || e.id;
      const title = e.eventName || e.title || "";
      const rawPrice = e.eventPrice ?? e.price;
      const priceString = String(rawPrice ?? "").trim();
      const priceValue = /\d/.test(priceString)
        ? Number(priceString.replace(/[^\d.]/g, ""))
        : undefined;
      const timeDisplay = e.eventTime ? formatTimeSlot(e.eventTime) : "";
      const dateDisplay = formatIsoOrDisplayDate(e.eventDate || e.date);

      if (!id || !title) return null;

      return {
        id,
        eventId: id,
        title,
        category: e.categoryName || defaultCategory,
        location: e.eventLocation || e.location || "",
        venue: e.eventLocation || e.location || "",
        date: timeDisplay ? `${dateDisplay}, ${timeDisplay}` : dateDisplay,
        eventDate: e.eventDate || e.date || "",
        time: timeDisplay,
        image: e.eventImage || e.image || "",
        price:
          rawPrice == null || String(rawPrice).trim() === ""
            ? ""
            : Number.isFinite(priceValue)
              ? `₹${priceValue} onwards`
              : String(rawPrice),
        priceValue: Number.isFinite(priceValue) ? priceValue : undefined,
        rating: e.rating != null ? String(e.rating) : "0.0",
        type: defaultCategory,
        language: e.language || "",
        distanceKm: e.distanceKm,
        description: e.eventDescription || "",
        artistName: e.artistName,
        artistBio: e.artistBio,
        artistImage: e.artistImage,
        artistHighlights: e.artistHighlights,
        vipMultiplier: e.vipMultiplier,
        premiumMultiplier: e.premiumMultiplier,
      };
    }).filter(Boolean);

  } catch (err) {
    console.warn(`Failed to fetch backend events for category ${defaultCategory}:`, err);
    return [];
  }
};

export default fetchCategoryEvents;
