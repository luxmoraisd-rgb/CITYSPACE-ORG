package app.dao;

import java.util.List;

import app.dto.SportsCategoryRequestDto;
import app.dto.SportsCategoryResponseDto;

public interface SportsCategoryDao {

    List<SportsCategoryResponseDto> getAllCategories();

    SportsCategoryResponseDto getCategoryById(String id);

    SportsCategoryResponseDto createCategory(
            String id, SportsCategoryRequestDto request);

    SportsCategoryResponseDto updateCategory(
            String id, SportsCategoryRequestDto request);

    void deleteCategory(String id);
}