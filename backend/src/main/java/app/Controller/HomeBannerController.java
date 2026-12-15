package app.Controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import app.dto.HomeBannerResponseDto;
import app.Service.HomeBannerService;

@RestController
@RequestMapping("/api/home/banners")
@CrossOrigin(origins = "http://localhost:5173")
public class HomeBannerController {

    private final HomeBannerService homeBannerService;

    public HomeBannerController(HomeBannerService homeBannerService) {
        this.homeBannerService = homeBannerService;
    }

    // Get all home banners
    @GetMapping
    public ResponseEntity<List<HomeBannerResponseDto>> getAllBanners() {

        return ResponseEntity.ok(
                homeBannerService.getAllBanners()
        );
    }

    // Get banner by ID
    @GetMapping("/{id}")
    public ResponseEntity<HomeBannerResponseDto> getBannerById(
            @PathVariable String id) {

        return ResponseEntity.ok(
                homeBannerService.getBannerById(id)
        );
    }
}