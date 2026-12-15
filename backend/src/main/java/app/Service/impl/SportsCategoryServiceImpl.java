package app.Service.impl;

import java.util.List;

import org.springframework.stereotype.Service;

import app.dao.SportsCategoryDao;
import app.dto.SportsCategoryRequestDto;
import app.dto.SportsCategoryResponseDto;
import app.Service.SportsCategoryService;

@Service
public class SportsCategoryServiceImpl implements SportsCategoryService {

    private final SportsCategoryDao sportsCategoryDao;

    public SportsCategoryServiceImpl(SportsCategoryDao sportsCategoryDao) {
        this.sportsCategoryDao = sportsCategoryDao;
    }

    @Override
    public List<SportsCategoryResponseDto> getAllCategories() {
        return sportsCategoryDao.getAllCategories();
    }

    @Override
    public SportsCategoryResponseDto getCategoryById(String id) {
        return sportsCategoryDao.getCategoryById(id);
    }

    @Override
    public SportsCategoryResponseDto createCategory(
            String id, SportsCategoryRequestDto request) {
        return sportsCategoryDao.createCategory(id, request);
    }

    @Override
    public SportsCategoryResponseDto updateCategory(
            String id, SportsCategoryRequestDto request) {
        return sportsCategoryDao.updateCategory(id, request);
    }

    @Override
    public void deleteCategory(String id) {
        sportsCategoryDao.deleteCategory(id);
    }
}