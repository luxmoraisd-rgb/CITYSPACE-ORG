
package app.Service;

import app.dto.response.GlobalSearchResponse;

public interface SearchExperienceService {

    // ==========================================
    // GLOBAL SEARCH
    // ==========================================

    GlobalSearchResponse globalSearch(
            String keyword,
            int page,
            int size);

}
