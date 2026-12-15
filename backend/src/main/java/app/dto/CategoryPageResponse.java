package app.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

import lombok.Data;

@Data
@JsonInclude(JsonInclude.Include.NON_NULL)
public class CategoryPageResponse {
	private List<String> banners;
	private List<CategoryResponse> categories;
	private List<CategoryItemResponse> items;

	public CategoryPageResponse(
	        List<String> banners,
	        List<CategoryResponse> categories,
	        List<CategoryItemResponse> items) {

	    this.banners = banners;
	    this.categories = categories;
	    this.items = items;
	}

    public CategoryPageResponse(List<CategoryItemResponse> items) {
        this.items = items;
        this.categories = List.of();
    }

    // Getters and setters
}