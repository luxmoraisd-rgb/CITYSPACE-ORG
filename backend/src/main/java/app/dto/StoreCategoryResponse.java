package app.dto;

import lombok.Data;

@Data
public class StoreCategoryResponse {

    private String categoryId;
    private String categoryName;
    private String image;
    private String location;
}