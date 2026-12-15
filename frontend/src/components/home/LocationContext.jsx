import React, { createContext, useContext, useState, useEffect, useMemo } from "react";

const LocationContext = createContext();

const LOCATION_STORAGE_KEY = "cityspace_location";
const DEFAULT_COORDINATES = { latitude: null, longitude: null };
const DEFAULT_LOCATION = "Chennai";

const parseFiniteCoordinate = (value) =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const normalizeStoredLocation = (rawValue) => {
  const fallback = {
    selectedLocation: DEFAULT_LOCATION,
    coordinates: DEFAULT_COORDINATES,
    detectedLocation: "",
  };

  if (!rawValue) return fallback;

  try {
    const parsed = JSON.parse(rawValue);
    if (!parsed || typeof parsed !== "object") return fallback;

    const selectedLocation =
      typeof parsed.selectedLocation === "string" ? parsed.selectedLocation : DEFAULT_LOCATION;
    const detectedLocation =
      typeof parsed.detectedLocation === "string" ? parsed.detectedLocation : "";
    const latitude = parseFiniteCoordinate(parsed.coordinates?.latitude);
    const longitude = parseFiniteCoordinate(parsed.coordinates?.longitude);
    const hasValidCoords = latitude !== null && longitude !== null;

    if (!selectedLocation.trim() && !detectedLocation.trim() && !hasValidCoords) {
      return fallback;
    }

    return {
  selectedLocation,
  coordinates: selectedLocation.trim()
    ? DEFAULT_COORDINATES
    : hasValidCoords
      ? { latitude, longitude }
      : DEFAULT_COORDINATES,
  detectedLocation: selectedLocation.trim() ? "" : detectedLocation,
};
  } catch {
    return fallback;
  }
};

const readStoredLocation = () => {
  if (typeof window === "undefined") {
    return {
      selectedLocation: DEFAULT_LOCATION,
      coordinates: DEFAULT_COORDINATES,
      detectedLocation: "",
    };
  }

  try {
    return normalizeStoredLocation(window.localStorage.getItem(LOCATION_STORAGE_KEY));
  } catch {
    return {
      selectedLocation: DEFAULT_LOCATION,
      coordinates: DEFAULT_COORDINATES,
      detectedLocation: "",
    };
  }
};

export const LocationProvider = ({ children }) => {
  const [selectedLocation, setSelectedLocation] = useState(
    () => readStoredLocation().selectedLocation
  );
  const [coordinates, setCoordinates] = useState(
    () => readStoredLocation().coordinates
  );
  const [detectedLocation, setDetectedLocation] = useState(
    () => readStoredLocation().detectedLocation
  );

  useEffect(() => {
    const hasLocationName =
      Boolean(selectedLocation && selectedLocation.trim()) ||
      Boolean(detectedLocation && detectedLocation.trim());

    if (!hasLocationName) return;

    const latitude = parseFiniteCoordinate(coordinates?.latitude);
    const longitude = parseFiniteCoordinate(coordinates?.longitude);
    const hasValidCoords = latitude !== null && longitude !== null;

    try {
      window.localStorage.setItem(
        LOCATION_STORAGE_KEY,
        JSON.stringify({
          selectedLocation,
          coordinates: hasValidCoords ? { latitude, longitude } : DEFAULT_COORDINATES,
          detectedLocation,
        })
      );
    } catch {
      // Ignore storage quota / privacy mode write errors.
    }
  }, [selectedLocation, coordinates, detectedLocation]);

  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key !== LOCATION_STORAGE_KEY) return;
      const next = normalizeStoredLocation(event.newValue);
      setSelectedLocation(next.selectedLocation);
      setCoordinates(next.coordinates);
      setDetectedLocation(next.detectedLocation);
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  const value = useMemo(
    () => ({
      selectedLocation,
      setSelectedLocation,
      coordinates,
      setCoordinates,
      detectedLocation,
      setDetectedLocation,
    }),
    [selectedLocation, coordinates, detectedLocation]
  );

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
};

export const useLocationContext = () => useContext(LocationContext);
