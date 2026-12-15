
package app.Service.impl;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.dao.BannerDao;
import app.dto.BannerRequestDto;
import app.dto.BannerResponseDto;
import app.entity.Banner;
import app.Service.BannerService;

@Service
@Transactional
public class BannerServiceImpl implements BannerService {

    private final BannerDao bannerDao;

    public BannerServiceImpl(BannerDao bannerDao) {
        this.bannerDao = bannerDao;
    }

    // Get all banners
    @Override
    @Transactional(readOnly = true)
    public List<BannerResponseDto> getAll() {

        return bannerDao.getAll()
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    // Get banner by ID
    @Override
    @Transactional(readOnly = true)
    public BannerResponseDto getById(String id) {

        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("Banner ID is required");
        }

        Banner banner = bannerDao.getById(id);

        return banner != null
                ? convertToResponse(banner)
                : null;
    }

    // Create banner
    @Override
    public BannerResponseDto create(BannerRequestDto request) {

        validateBanner(request);

        Banner banner = new Banner();

        banner.setId(UUID.randomUUID().toString());
        banner.setTitle(request.getTitle().trim());
        banner.setDescription(request.getDescription());
        banner.setImageUrl(request.getImageUrl());
        banner.setLink(request.getLink());

        banner.setActive(
                request.getActive() != null
                        ? request.getActive()
                        : true
        );

        banner.setDisplayOrder(
                request.getDisplayOrder() != null
                        ? request.getDisplayOrder()
                        : 0
        );

        bannerDao.save(banner);

        Banner savedBanner = bannerDao.getById(banner.getId());

        return savedBanner != null
                ? convertToResponse(savedBanner)
                : null;
    }

    // Update banner
    @Override
    public BannerResponseDto update(
            String id, BannerRequestDto request) {

        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("Banner ID is required");
        }

        Banner existingBanner = bannerDao.getById(id);

        if (existingBanner == null) {
            return null;
        }

        validateBanner(request);

        existingBanner.setTitle(request.getTitle().trim());
        existingBanner.setDescription(request.getDescription());
        existingBanner.setImageUrl(request.getImageUrl());
        existingBanner.setLink(request.getLink());

        if (request.getActive() != null) {
            existingBanner.setActive(request.getActive());
        }

        if (request.getDisplayOrder() != null) {
            existingBanner.setDisplayOrder(request.getDisplayOrder());
        }

        bannerDao.update(existingBanner);

        Banner updatedBanner = bannerDao.getById(id);

        return updatedBanner != null
                ? convertToResponse(updatedBanner)
                : null;
    }

    // Delete banner
    @Override
    public boolean delete(String id) {

        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("Banner ID is required");
        }

        Banner existingBanner = bannerDao.getById(id);

        if (existingBanner == null) {
            return false;
        }

        return bannerDao.delete(id) > 0;
    }

    // Convert Entity to Response DTO
    private BannerResponseDto convertToResponse(Banner banner) {

        BannerResponseDto response = new BannerResponseDto();

        response.setId(banner.getId());
        response.setTitle(banner.getTitle());
        response.setDescription(banner.getDescription());
        response.setImageUrl(banner.getImageUrl());
        response.setLink(banner.getLink());
        response.setActive(banner.getActive());
        response.setDisplayOrder(banner.getDisplayOrder());

        return response;
    }

    // Validate banner request
    private void validateBanner(BannerRequestDto request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Banner request is required"
            );
        }

        if (request.getTitle() == null
                || request.getTitle().isBlank()) {
            throw new IllegalArgumentException(
                    "Banner title is required"
            );
        }

        if (request.getTitle().length() > 200) {
            throw new IllegalArgumentException(
                    "Banner title cannot exceed 200 characters"
            );
        }

        if (request.getDescription() != null
                && request.getDescription().length() > 2000) {
            throw new IllegalArgumentException(
                    "Description cannot exceed 2000 characters"
            );
        }

        if (request.getImageUrl() != null
                && request.getImageUrl().length() > 1000) {
            throw new IllegalArgumentException(
                    "Image URL cannot exceed 1000 characters"
            );
        }

        if (request.getLink() != null
                && request.getLink().length() > 1000) {
            throw new IllegalArgumentException(
                    "Link cannot exceed 1000 characters"
            );
        }

        if (request.getDisplayOrder() != null
                && request.getDisplayOrder() < 0) {
            throw new IllegalArgumentException(
                    "Display order cannot be negative"
            );
        }
    }
}
