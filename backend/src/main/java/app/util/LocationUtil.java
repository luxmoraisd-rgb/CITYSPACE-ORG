package app.util;

import java.util.List;
import java.util.Locale;
import java.util.Map;

public class LocationUtil {

    private static final Map<String, List<String>> CITY_LOCALITY_ALIASES = Map.ofEntries(
            Map.entry("chennai", List.of(
                    "chennai", "madras", "adyar", "t. nagar", "t nagar", "anna nagar",
                    "alwarpet", "nungambakkam", "besant nagar", "mylapore", "velachery",
                    "guindy", "omr", "ecr", "kilpauk", "tambaram", "porur", "koyambedu",
                    "thiruvanmiyur", "egmore", "triplicane", "royapettah", "kodambakkam")),
            Map.entry("mumbai", List.of(
                    "mumbai", "bombay", "bandra", "andheri", "colaba", "juhu", "dadar",
                    "powai", "worli", "lower parel", "navi mumbai", "thane", "kurla",
                    "borivali", "goregaon", "malad")),
            Map.entry("bengaluru", List.of(
                    "bengaluru", "bangalore", "koramangala", "indiranagar", "whitefield",
                    "hsr", "hsr layout", "jayanagar", "mg road", "electronic city",
                    "marathahalli", "bellandur", "jp nagar", "hebbal")),
            Map.entry("delhi", List.of(
                    "delhi", "new delhi", "ncr", "connaught place", "hauz khas",
                    "saket", "dwarka", "rohini", "noida", "gurugram", "gurgaon",
                    "vasant kunj", "karol bagh")),
            Map.entry("hyderabad", List.of(
                    "hyderabad", "secunderabad", "hitec city", "gachibowli", "jubilee hills",
                    "banjara hills", "madhapur", "kondapur", "kukatpally")),
            Map.entry("kolkata", List.of(
                    "kolkata", "calcutta", "park street", "salt lake", "new town",
                    "howrah", "ballygunge", "alipore")),
            Map.entry("pune", List.of(
                    "pune", "koregaon park", "kothrud", "viman nagar", "baner",
                    "hinjewadi", "wakad", "shivajinagar", "hadapsar")),
            Map.entry("tiruchirappalli", List.of("tiruchirappalli", "trichy")),
            Map.entry("coimbatore", List.of("coimbatore")),
            Map.entry("madurai", List.of("madurai")),
            Map.entry("salem", List.of("salem")),
            Map.entry("kochi", List.of("kochi", "cochin", "ernakulam")),
            Map.entry("jaipur", List.of("jaipur")),
            Map.entry("ahmedabad", List.of("ahmedabad")),
            Map.entry("surat", List.of("surat")),
            Map.entry("lucknow", List.of("lucknow")),
            Map.entry("chandigarh", List.of("chandigarh")),
            Map.entry("goa", List.of("goa", "panaji", "margao", "calangute", "baga")),
            Map.entry("varanasi", List.of("varanasi")),
            Map.entry("amritsar", List.of("amritsar"))
    );

    public static boolean isSpecificLocationFilter(String location) {
        if (location == null || location.isBlank()) {
            return false;
        }
        String trimmed = location.trim();
        return !trimmed.equalsIgnoreCase("All")
                && !trimmed.equalsIgnoreCase("All Cities")
                && !trimmed.equalsIgnoreCase("Current location");
    }

    public static String normalizeLocationText(String raw) {
        if (raw == null) {
            return "";
        }
        return raw.trim().toLowerCase(Locale.ROOT).replace("bangalore", "bengaluru");
    }

    private static boolean containsToken(String text, String token) {
        if (text.isEmpty() || token.isEmpty()) {
            return false;
        }
        int fromIndex = 0;
        while (fromIndex <= text.length() - token.length()) {
            int idx = text.indexOf(token, fromIndex);
            if (idx < 0) {
                return false;
            }
            boolean startBoundary = idx == 0 || !Character.isLetterOrDigit(text.charAt(idx - 1));
            int endIdx = idx + token.length();
            boolean endBoundary = endIdx == text.length() || !Character.isLetterOrDigit(text.charAt(endIdx));
            if (startBoundary && endBoundary) {
                return true;
            }
            fromIndex = idx + 1;
        }
        return false;
    }

    public static String resolveCityKey(String normalizedLocation) {
        if (normalizedLocation == null || normalizedLocation.isBlank()) {
            return "";
        }
        for (Map.Entry<String, List<String>> entry : CITY_LOCALITY_ALIASES.entrySet()) {
            for (String alias : entry.getValue()) {
                if (containsToken(normalizedLocation, alias)) {
                    return entry.getKey();
                }
            }
        }
        return "";
    }

    public static boolean matchesCityLocation(String targetLocation, String queryLocation) {
        if (targetLocation == null || targetLocation.isBlank()) {
            return false;
        }
        if (!isSpecificLocationFilter(queryLocation)) {
            return true;
        }
        String normalizedTarget = normalizeLocationText(targetLocation);
        String normalizedQuery = normalizeLocationText(queryLocation);

        String targetCity = resolveCityKey(normalizedTarget);
        String queryCity = resolveCityKey(normalizedQuery);
        if (!targetCity.isBlank() && !queryCity.isBlank()) {
            return targetCity.equals(queryCity);
        }

        return containsToken(normalizedTarget, normalizedQuery)
                || containsToken(normalizedQuery, normalizedTarget);
    }

    public static String getLocality(String fullAddress) {

        if (fullAddress == null || fullAddress.isBlank()) {
            return fullAddress;
        }

        String[] parts = fullAddress.split(",");

        if (parts.length < 3) {
            return fullAddress.trim();
        }

        String venue = parts[0].trim();
        String locality = parts[2].trim().replaceAll("\\s*-?\\s*\\d{6}\\s*$", "");

        return venue + ", " + locality;
    }
}

