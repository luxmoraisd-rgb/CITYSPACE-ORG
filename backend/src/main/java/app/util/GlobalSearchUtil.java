package app.util;

public class GlobalSearchUtil {

    // Maximum allowed search keyword length
    private static final int MAX_KEYWORD_LENGTH = 50;

    // Default maximum results per page
    private static final int MAX_PAGE_SIZE = 10;


    // ==========================================
    // 1. Validate Search Keyword
    // ==========================================

    public static String validateKeyword(String keyword) {

        // Check null or empty keyword
        if (keyword == null || keyword.trim().isEmpty()) {
            throw new IllegalArgumentException(
                    "Search keyword cannot be empty");
        }

        keyword = keyword.trim();

        // Check maximum keyword length
        if (keyword.length() > MAX_KEYWORD_LENGTH) {
            throw new IllegalArgumentException(
                    "Search keyword cannot exceed 50 characters");
        }

        // Ensure keyword contains at least one letter or digit
        if (!keyword.matches(".*[a-zA-Z0-9].*")) {
            throw new IllegalArgumentException(
                    "Please enter a valid search keyword");
        }

        // Convert keyword to lowercase
        return keyword.toLowerCase();
    }


    // ==========================================
    // 2. Validate Pagination
    // ==========================================

    public static void validatePagination(int page, int size) {

        // Page number must not be negative
        if (page < 0) {
            throw new IllegalArgumentException(
                    "Page number cannot be negative");
        }

        // Page size must be between 1 and 10
        if (size <= 0 || size > MAX_PAGE_SIZE) {
            throw new IllegalArgumentException(
                    "Page size must be between 1 and 10");
        }
    }


    // ==========================================
    // 3. Generate Prefix Search Pattern
    // ==========================================

    public static String getPrefixPattern(String keyword) {

        // Validate and normalize keyword
        String validatedKeyword = validateKeyword(keyword);

        // Generate SQL LIKE prefix pattern
        return validatedKeyword + "%";
    }


    // ==========================================
    // 4. Calculate Pagination Offset
    // ==========================================

    public static int calculateOffset(int page, int size) {

        // Validate pagination before calculation
        validatePagination(page, size);

        // Calculate database offset safely
        try {
            return Math.multiplyExact(page, size);
        } catch (ArithmeticException e) {
            throw new IllegalArgumentException(
                    "Pagination offset is too large");
        }
    }


    // ==========================================
    // 5. Calculate Total Pages
    // ==========================================

    public static int calculateTotalPages(
            long totalElements,
            int size) {

        // Validate pagination values
        if (totalElements < 0 || size <= 0) {
            throw new IllegalArgumentException(
                    "Invalid pagination values");
        }

        if (totalElements == 0) {
            return 0;
        }

        // Calculate total pages
        return (int) ((totalElements + size - 1) / size);
    }

}