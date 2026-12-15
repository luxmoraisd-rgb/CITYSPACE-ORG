package app.Service;

import java.util.List;

import app.dto.HomeBannerResponseDto;

public interface HomeBannerService {

    List<HomeBannerResponseDto> getAllBanners();

    HomeBannerResponseDto getBannerById(String id);
}