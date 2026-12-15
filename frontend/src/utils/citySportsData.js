import { filterFutureEvents, formatIsoOrDisplayDate } from "./eventSchedule";
import { extractCityName, matchesCityLocation } from "./location";

export function localizeVenues(venues = [], city = "Chennai") {
  if (!Array.isArray(venues)) return [];
  const currentCity = extractCityName(city, "Chennai");

  // Filter venues belonging strictly to the selected city
  const cityFiltered = venues.filter((v) => {
    const loc = `${v.location || ''} ${v.address || ''} ${v.venue || ''} ${v.name || ''}`;
    return matchesCityLocation(loc, currentCity);
  });

  return cityFiltered.map((v) => ({
    ...v,
    city: currentCity,
    address: v.address || v.location || currentCity,
  }));
}

export function localizeSportingEvents(events = [], city = "Chennai") {
  if (!Array.isArray(events)) return [];
  const currentCity = extractCityName(city, "Chennai");

  const futureList = filterFutureEvents(events);
  const cityFiltered = futureList.filter((e) => {
    const loc = `${e.location || ''} ${e.city || ''} ${e.title || ''} ${e.eventName || ''}`;
    return matchesCityLocation(loc, currentCity);
  });

  return cityFiltered.map((e) => ({
    ...e,
    city: currentCity,
    date: e.date ? formatIsoOrDisplayDate(e.date) : e.date,
  }));
}

export function getCityFilterAreas(city = "Chennai") {
  const currentCity = (city || "Chennai").trim();

  if (currentCity.toLowerCase() === "chennai") {
    return [
      { id: "", label: "All Chennai Areas" },
      { id: "Nungambakkam", label: "Nungambakkam" },
      { id: "Anna Nagar", label: "Anna Nagar" },
      { id: "Adyar", label: "Adyar" },
      { id: "Besant Nagar", label: "Besant Nagar" },
      { id: "Velachery", label: "Velachery" },
      { id: "T. Nagar", label: "T. Nagar" },
      { id: "Alwarpet", label: "Alwarpet" },
      { id: "OMR", label: "OMR (Perungudi / Thoraipakkam)" },
      { id: "ECR", label: "ECR (Palavakkam / Neelankarai)" },
      { id: "Kilpauk", label: "Kilpauk" },
      { id: "Porur", label: "Porur" },
      { id: "Tambaram", label: "Tambaram" },
      { id: "Guindy", label: "Guindy" },
      { id: "Mylapore", label: "Mylapore" },
      { id: "Santhome", label: "Santhome" },
      { id: "Chetpet", label: "Chetpet" },
    ];
  }

  if (currentCity.toLowerCase() === "bengaluru" || currentCity.toLowerCase() === "bangalore") {
    return [
      { id: "", label: "All Bengaluru Areas" },
      { id: "Indiranagar", label: "Indiranagar" },
      { id: "Koramangala", label: "Koramangala" },
      { id: "HSR Layout", label: "HSR Layout" },
      { id: "Whitefield", label: "Whitefield" },
      { id: "Jayanagar", label: "Jayanagar" },
      { id: "Malleshwaram", label: "Malleshwaram" },
      { id: "Hebbal", label: "Hebbal" },
      { id: "Electronic City", label: "Electronic City" },
    ];
  }

  if (currentCity.toLowerCase() === "mumbai") {
    return [
      { id: "", label: "All Mumbai Areas" },
      { id: "Bandra", label: "Bandra" },
      { id: "Andheri", label: "Andheri" },
      { id: "Juhu", label: "Juhu" },
      { id: "Colaba", label: "Colaba" },
      { id: "Powai", label: "Powai" },
      { id: "Worli", label: "Worli" },
      { id: "Dadar", label: "Dadar" },
      { id: "Borivali", label: "Borivali" },
    ];
  }

  if (currentCity.toLowerCase() === "hyderabad") {
    return [
      { id: "", label: "All Hyderabad Areas" },
      { id: "Gachibowli", label: "Gachibowli" },
      { id: "HITEC City", label: "HITEC City" },
      { id: "Jubilee Hills", label: "Jubilee Hills" },
      { id: "Banjara Hills", label: "Banjara Hills" },
      { id: "Madhapur", label: "Madhapur" },
      { id: "Kondapur", label: "Kondapur" },
      { id: "Secunderabad", label: "Secunderabad" },
    ];
  }

  return [
    { id: "", label: `All ${currentCity} Areas` },
    { id: "Central", label: "Central" },
    { id: "North", label: "North" },
    { id: "South", label: "South" },
    { id: "East", label: "East" },
    { id: "West", label: "West" },
  ];
}

