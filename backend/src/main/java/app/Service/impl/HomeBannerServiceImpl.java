package app.Service.impl;

import java.util.Collections;
import java.util.List;

import org.springframework.stereotype.Service;

import app.dto.HomeBannerResponseDto;
import app.Service.HomeBannerService;

@Service
public class HomeBannerServiceImpl implements HomeBannerService {

    @Override
    public List<HomeBannerResponseDto> getAllBanners() {
        return Collections.emptyList();
    }

    @Override
    public HomeBannerResponseDto getBannerById(String id) {

        return Collections.<HomeBannerResponseDto>emptyList().stream()
                .filter(banner -> banner.getId().equalsIgnoreCase(id))
                .findFirst()
                .orElseThrow(() ->
                        new RuntimeException(
                                "Banner not found with ID: " + id
                        )
                );
    }
}