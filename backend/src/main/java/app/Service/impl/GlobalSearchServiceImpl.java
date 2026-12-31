package app.service.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import app.dao.GlobalSearchDao;
import app.dto.response.GlobalSearchResponse;
import app.dto.response.SearchItemResponse;
import app.service.SearchExperienceService;
import app.util.GlobalSearchUtil;

@Service
public class GlobalSearchServiceImpl
        implements SearchExperienceService {

    @Autowired
    private GlobalSearchDao searchExperienceDao;

    @Override
    public GlobalSearchResponse globalSearch(
            String keyword,
            int page,
            int size) {

        keyword = GlobalSearchUtil.validateKeyword(keyword);

        GlobalSearchUtil.validatePagination(page, size);

        String searchPattern = keyword + "%";

        int offset = GlobalSearchUtil.calculateOffset(
                page,
                size
        );

        List<SearchItemResponse> results =
                searchExperienceDao.globalSearch(
                        searchPattern,
                        size,
                        offset
                );

        Long totalElements =
                searchExperienceDao.countGlobalSearchResults(
                        searchPattern
                );

        int totalPages =
                GlobalSearchUtil.calculateTotalPages(
                        totalElements,
                        size
                );

        GlobalSearchResponse response =
                new GlobalSearchResponse();

        response.setKeyword(keyword);

        response.setMessage(
                totalElements > 0
                        ? "Results found successfully"
                        : "No results found"
        );

        response.setPage(page);
        response.setSize(size);
        response.setTotalElements(totalElements);
        response.setTotalPages(totalPages);
        response.setHasNext((long) page + 1 < totalPages);
        response.setResults(results);

        return response;
    }
}