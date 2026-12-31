package app.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import app.dto.BannerRequestDto;
import app.dto.BannerResponseDto;
import app.service.BannerService;


@RestController
@RequestMapping("/api/banners")
@CrossOrigin(origins = "http://localhost:5173")
public class BannerController {

    private final BannerService bannerService;

    public BannerController(BannerService bannerService) {
        this.bannerService = bannerService;
    }

    
    @GetMapping
    public ResponseEntity<List<BannerResponseDto>> getAll() {

        return ResponseEntity.ok(bannerService.getAll());
    }

   
    @GetMapping("/{id}")
    public ResponseEntity<BannerResponseDto> getById(
            @PathVariable String id) {

        BannerResponseDto banner = bannerService.getById(id);

        if (banner == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(banner);
    }

   
    @PostMapping
    public ResponseEntity<?> create(
            @Valid @RequestBody BannerRequestDto request) {

        try {

            BannerResponseDto savedBanner = bannerService.create(request);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(savedBanner);

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

   
    @PutMapping("/{id}")
    public ResponseEntity<?> update(
            @PathVariable String id,
            @Valid @RequestBody BannerRequestDto request) {

        try {

            BannerResponseDto updatedBanner =
                    bannerService.update(id, request);

            if (updatedBanner == null) {
                return ResponseEntity.notFound().build();
            }

            return ResponseEntity.ok(updatedBanner);

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    
    @DeleteMapping("/{id}")
    public ResponseEntity<String> delete(@PathVariable String id) {

        try {

            boolean deleted = bannerService.delete(id);

            if (!deleted) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("Banner not found");
            }

            return ResponseEntity.ok("Banner deleted successfully");

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}