
package app.Service;

import java.util.List;

import app.dto.BannerRequestDto;
import app.dto.BannerResponseDto;

public interface BannerService {

    List<BannerResponseDto> getAll();

    BannerResponseDto getById(String id);

    BannerResponseDto create(BannerRequestDto request);

    BannerResponseDto update(String id, BannerRequestDto request);

    boolean delete(String id);
}
