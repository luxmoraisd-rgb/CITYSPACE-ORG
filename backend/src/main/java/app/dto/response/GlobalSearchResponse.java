package app.dto.response;

import java.util.List;
import lombok.Data;

@Data
public class GlobalSearchResponse {

    private String keyword;
    private String message;

    private int page;
    private int size;

    private long totalElements;
    private int totalPages;

    private boolean hasNext;

    private List<SearchItemResponse> results;
}