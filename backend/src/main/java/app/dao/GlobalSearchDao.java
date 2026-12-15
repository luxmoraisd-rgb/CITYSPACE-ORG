
package app.dao;

import java.util.List;

import app.dto.response.SearchItemResponse;

public interface GlobalSearchDao {

        // ==========================================
        // GLOBAL SEARCH
        // ==========================================

        // Fetch paginated search results
        List<SearchItemResponse> globalSearch(
                        String searchPattern,
                        int size,
                        int offset);

        // ==========================================
        // GLOBAL SEARCH COUNT
        // ==========================================

        // Fetch total matching search records
        Long countGlobalSearchResults(
                        String searchPattern);

}
