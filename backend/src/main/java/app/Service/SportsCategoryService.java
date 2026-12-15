package app.Service;

import java.util.List;

import app.dto.SportsCategoryResponseDto;

public interface SportsCategoryService {

    List<SportsCategoryResponseDto> getAllCategories();

    SportsCategoryResponseDto getCategoryById(String id);

    SportsCategoryResponseDto createCategory(
            String id, app.dto.SportsCategoryRequestDto request);

    SportsCategoryResponseDto updateCategory(
            String id, app.dto.SportsCategoryRequestDto request);

    void deleteCategory(String id);
}