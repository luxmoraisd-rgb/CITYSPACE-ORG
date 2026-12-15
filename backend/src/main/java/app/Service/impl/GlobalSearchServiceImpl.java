package app.Service.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import app.dao.GlobalSearchDao;
import app.dto.response.GlobalSearchResponse;
import app.dto.response.SearchItemResponse;
import app.Service.SearchExperienceService;
import util.GlobalSearchUtil;

@Service
public class GlobalSearchServiceImpl implements SearchExperienceService {

        @Autowired
        private GlobalSearchDao searchExperienceDao;

        @Override
        public GlobalSearchResponse globalSearch(
                        String keyword,
                        int page,
                        int size) {

                // 1. Validate keyword
                keyword = GlobalSearchUtil.validateKeyword(keyword);

                // 2. Validate pagination
                GlobalSearchUtil.validatePagination(page, size);

                // 3. Generate partial search pattern
                String searchPattern = "%" + keyword.trim().toLowerCase() + "%";

                // 4. Calculate pagination offset
                int offset = GlobalSearchUtil.calculateOffset(page, size);

                // 5. Fetch paginated search results
                List<SearchItemResponse> results = searchExperienceDao.globalSearch(
                                searchPattern,
                                size,
                                offset);

                // 6. Fetch total matching records
                Long totalElements = searchExperienceDao.countGlobalSearchResults(searchPattern);

                // 7. Calculate total pages
                int totalPages = GlobalSearchUtil.calculateTotalPages(
                                totalElements,
                                size);

                // 8. Construct response
                GlobalSearchResponse response = new GlobalSearchResponse();

                response.setKeyword(keyword);

                response.setMessage(
                                totalElements > 0
                                                ? "Results found successfully"
                                                : "No results found");

                response.setPage(page);
                response.setSize(size);
                response.setTotalElements(totalElements);
                response.setTotalPages(totalPages);
                response.setHasNext(page + 1 < totalPages);
                response.setResults(results);

                return response;
        }
}