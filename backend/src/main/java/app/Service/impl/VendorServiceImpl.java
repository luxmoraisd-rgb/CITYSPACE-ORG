package app.service.impl;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;


import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.dao.VendorDao;

import app.dto.ProductRequest;
import app.dto.ProductUpdateRequest;
import app.dto.ProductVariantRequest;
import app.dto.StoreDescriptionResponse;
import app.dto.StoreDescriptionUpdateRequest;
import app.dto.StoreLogoResponse;
import app.dto.StoreLogoUpdateRequest;
import app.dto.StoreNameResponse;
import app.dto.StoreNameUpdateRequest;

import app.entity.StoreDetails;
import app.entity.StoreProduct;
import app.exception.ResourceNotFoundException;
import app.service.VendorService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class VendorServiceImpl implements VendorService {

    private final VendorDao vendorDao;

    private static final BigDecimal MAX_PERCENTAGE =
            new BigDecimal("100");

    private static final BigDecimal MAX_RATING =
            new BigDecimal("5");

    // ==========================================
    // GET STORE DETAILS
    // ==========================================

    @Override
    public StoreDetails getStoreDetails(String storeId) {

        validateRequired(storeId, "Store ID");

        StoreDetails storeDetails =
                vendorDao.getStoreDetails(storeId);

        if (storeDetails == null) {

            throw new ResourceNotFoundException(
                    "Store not found: " + storeId
            );
        }

        return storeDetails;
    }

    // ==========================================
    // GET STORE NAME
    // ==========================================

    @Override
    public StoreNameResponse getStoreName(String storeId) {

        StoreDetails storeDetails =
                getStoreDetails(storeId);

        StoreNameResponse response =
                new StoreNameResponse();

        response.setStoreName(
                storeDetails.getStoreName());

        response.setStoreUrl(
                storeDetails.getStoreUrl());

        return response;
    }

    // ==========================================
    // UPDATE STORE NAME
    // ==========================================

    @Override
    @Transactional
    public StoreNameResponse updateStoreName(
            String storeId,
            StoreNameUpdateRequest request) {

        getStoreDetails(storeId);

        validateRequest(request);

        validateRequired(
                request.getStoreName(),
                "Store name"
        );

        int updated = vendorDao.updateStoreName(
                storeId,
                request.getStoreName(),
                request.getStoreUrl(),
                storeId
        );

        verifyUpdatedRows(updated, "Store");

        return getStoreName(storeId);
    }

    // ==========================================
    // GET STORE LOGO
    // ==========================================

    @Override
    public StoreLogoResponse getStoreLogo(
            String storeId) {

        StoreDetails storeDetails =
                getStoreDetails(storeId);

        StoreLogoResponse response =
                new StoreLogoResponse();

        response.setStoreLogo(
                storeDetails.getStoreLogo());

        return response;
    }

    // ==========================================
    // UPDATE STORE LOGO
    // ==========================================

    @Override
    @Transactional
    public StoreLogoResponse updateStoreLogo(
            String storeId,
            StoreLogoUpdateRequest request) {

        getStoreDetails(storeId);

        validateRequest(request);

        int updated = vendorDao.updateStoreLogo(
                storeId,
                request.getStoreLogo(),
                storeId
        );

        verifyUpdatedRows(updated, "Store");

        return getStoreLogo(storeId);
    }

    // ==========================================
    // GET STORE DESCRIPTION
    // ==========================================

    @Override
    public StoreDescriptionResponse getStoreDescription(
            String storeId) {

        validateRequired(storeId, "Store ID");

        StoreDetails storeDetails =
                vendorDao.getStoreDescription(storeId);

        if (storeDetails == null) {

            throw new ResourceNotFoundException(
                    "Store not found: " + storeId
            );
        }

        StoreDescriptionResponse response =
                new StoreDescriptionResponse();

        response.setShortDescription(
                storeDetails.getShortDescription());

        response.setAboutStore(
                storeDetails.getAboutStore());

        response.setStoreKeywords(
                storeDetails.getStoreKeywords());

        return response;
    }

    // ==========================================
    // UPDATE STORE DESCRIPTION
    // ==========================================

    @Override
    @Transactional
    public StoreDescriptionResponse updateStoreDescription(
            String storeId,
            StoreDescriptionUpdateRequest request) {

        getStoreDetails(storeId);

        validateRequest(request);

        int updated = vendorDao.updateStoreDescription(
                storeId,
                request.getShortDescription(),
                request.getAboutStore(),
                request.getStoreKeywords(),
                storeId
        );

        verifyUpdatedRows(updated, "Store");

        return getStoreDescription(storeId);
    }

    // ==========================================
    // ADD PRODUCT
    // ==========================================

    @Override
    @Transactional
    public StoreProduct addProduct(
            ProductRequest productRequest) {

        validateProductRequest(productRequest);

        // VALIDATE PRODUCT VARIANTS

        if (productRequest.getVariants() != null) {

            for (ProductVariantRequest variant
                    : productRequest.getVariants()) {

                validateProductVariant(variant);
            }
        }

        // CONVERT REQUEST TO ENTITY

        StoreProduct product = new StoreProduct();

        BeanUtils.copyProperties(
                productRequest,
                product
        );

        product.setCreatedAt(
                LocalDateTime.now()
        );

        // SAVE MAIN PRODUCT

        int productResult =
                vendorDao.addProduct(product);

        if (productResult != 1) {

            throw new IllegalStateException(
                    "Failed to create product"
            );
        }

        // SAVE PRODUCT VARIANTS

        if (productRequest.getVariants() != null) {

            for (ProductVariantRequest variant
                    : productRequest.getVariants()) {

                vendorDao.addProductVariant(
                        productRequest.getProductId(),
                        variant.getVariantId(),
                        variant.getSize(),
                        variant.getColor(),
                        variant.getVariantSku(),
                        variant.getVariantPrice(),
                        variant.getVariantStock(),
                        productRequest.getCreatedBy()
                );
            }
        }

        // FETCH CREATED PRODUCT

        return requireProduct(
                productRequest.getProductId()
        );
    }

    // ==========================================
    // UPDATE PRODUCT
    // ==========================================

    @Override
    @Transactional
    public StoreProduct updateProduct(
            String productId,
            ProductUpdateRequest request) {

        validateRequired(productId, "Product ID");

        validateProductUpdateRequest(request);

        StoreProduct existingProduct =
                requireProduct(productId);

        // VALIDATE EFFECTIVE PRICES

        BigDecimal productPrice =
                request.getProductPrice() != null
                        ? request.getProductPrice()
                        : existingProduct.getProductPrice();

        BigDecimal originalPrice =
                request.getOriginalPrice() != null
                        ? request.getOriginalPrice()
                        : existingProduct.getOriginalPrice();

        validatePrices(
                productPrice,
                originalPrice
        );

        // UPDATE PRODUCT

        int updated = vendorDao.updateProduct(
                productId,
                request,
                request.getVendorId()
        );

        verifyUpdatedRows(updated, "Product");

        return requireProduct(productId);
    }

    // ==========================================
    // GET ALL VENDORS
    // ==========================================

    
    // ==========================================
    // PRODUCT REQUEST VALIDATION
    // ==========================================

    private void validateProductRequest(
            ProductRequest request) {

        validateRequest(request);

        validateRequired(
                request.getProductId(),
                "Product ID"
        );

        validateRequired(
                request.getVendorId(),
                "Vendor ID"
        );

        validateRequired(
                request.getSubcategoryId(),
                "Subcategory ID"
        );

        validateRequired(
                request.getProductName(),
                "Product name"
        );

        validateRequired(
                request.getSku(),
                "SKU"
        );

        validatePrices(
                request.getProductPrice(),
                request.getOriginalPrice()
        );

        if (request.getDiscountPercentage() == null) {

            throw new IllegalArgumentException(
                    "Discount percentage is required"
            );
        }

        validateDiscount(
                request.getDiscountPercentage()
        );

        if (request.getAvailableQuantity() == null
                || request.getAvailableQuantity() < 0) {

            throw new IllegalArgumentException(
                    "Available quantity must be zero or greater"
            );
        }

        // RATING VALIDATION

        if (request.getRating() != null
                && (request.getRating().signum() < 0
                || request.getRating()
                        .compareTo(MAX_RATING) > 0)) {

            throw new IllegalArgumentException(
                    "Rating must be between 0 and 5"
            );
        }

        // REVIEW COUNT VALIDATION

        if (request.getReviewCount() != null
                && request.getReviewCount() < 0) {

            throw new IllegalArgumentException(
                    "Review count cannot be negative"
            );
        }

        validateRequired(
                request.getStockStatus(),
                "Stock status"
        );

        validateRequired(
                request.getStatus(),
                "Product status"
        );

        validateRequired(
                request.getCreatedBy(),
                "Created by"
        );
    }

    // ==========================================
    // PRODUCT VARIANT VALIDATION
    // ==========================================

    private void validateProductVariant(
            ProductVariantRequest variant) {

        if (variant == null) {

            throw new IllegalArgumentException(
                    "Variant cannot be null"
            );
        }

        validateRequired(
                variant.getVariantId(),
                "Variant ID"
        );

        validateRequired(
                variant.getSize(),
                "Variant size"
        );

        validateRequired(
                variant.getColor(),
                "Variant color"
        );

        validateRequired(
                variant.getVariantSku(),
                "Variant SKU"
        );

        validatePositivePrice(
                variant.getVariantPrice(),
                "Variant price"
        );

        if (variant.getVariantStock() == null
                || variant.getVariantStock() < 0) {

            throw new IllegalArgumentException(
                    "Variant stock must be zero or greater"
            );
        }
    }

    // ==========================================
    // PRODUCT UPDATE VALIDATION
    // ==========================================

    private void validateProductUpdateRequest(
            ProductUpdateRequest request) {

        validateRequest(request);

        validateRequired(
                request.getVendorId(),
                "Vendor ID"
        );

        if (request.getProductPrice() != null) {

            validatePositivePrice(
                    request.getProductPrice(),
                    "Product price"
            );
        }

        if (request.getOriginalPrice() != null) {

            validatePositivePrice(
                    request.getOriginalPrice(),
                    "Original price"
            );
        }

        if (request.getDiscountPercentage() != null) {

            validateDiscount(
                    request.getDiscountPercentage()
            );
        }

        if (request.getAvailableQuantity() != null
                && request.getAvailableQuantity() < 0) {

            throw new IllegalArgumentException(
                    "Available quantity cannot be negative"
            );
        }
    }

    // ==========================================
    // COMMON PRICE VALIDATION
    // ==========================================

    private void validatePrices(
            BigDecimal productPrice,
            BigDecimal originalPrice) {

        validatePositivePrice(
                productPrice,
                "Product price"
        );

        validatePositivePrice(
                originalPrice,
                "Original price"
        );

        if (productPrice.compareTo(originalPrice) > 0) {

            throw new IllegalArgumentException(
                    "Product price cannot be greater than original price"
            );
        }
    }

    // ==========================================
    // POSITIVE PRICE VALIDATION
    // ==========================================

    private void validatePositivePrice(
            BigDecimal price,
            String fieldName) {

        if (price == null || price.signum() <= 0) {

            throw new IllegalArgumentException(
                    fieldName + " must be greater than zero"
            );
        }
    }

    // ==========================================
    // DISCOUNT VALIDATION
    // ==========================================

    private void validateDiscount(BigDecimal discount) {

        if (discount.signum() < 0
                || discount.compareTo(MAX_PERCENTAGE) > 0) {

            throw new IllegalArgumentException(
                    "Discount percentage must be between 0 and 100"
            );
        }
    }

    // ==========================================
    // REQUIRE EXISTING PRODUCT
    // ==========================================

    private StoreProduct requireProduct(
            String productId) {

        StoreProduct product =
                vendorDao.getProductById(productId);

        if (product == null) {

            throw new ResourceNotFoundException(
                    "Product not found: " + productId
            );
        }

        return product;
    }

    // ==========================================
    // REQUIRED STRING VALIDATION
    // ==========================================

    private void validateRequired(
            String value,
            String fieldName) {

        if (value == null || value.isBlank()) {

            throw new IllegalArgumentException(
                    fieldName + " is required"
            );
        }
    }

    // ==========================================
    // REQUEST VALIDATION
    // ==========================================

    private void validateRequest(Object request) {

        if (request == null) {

            throw new IllegalArgumentException(
                    "Request details are required"
            );
        }
    }

    // ==========================================
    // VERIFY UPDATED ROWS
    // ==========================================

    private void verifyUpdatedRows(
            int rows,
            String resourceName) {

        if (rows == 0) {

            throw new ResourceNotFoundException(
                    resourceName + " not found"
            );
        }

        if (rows != 1) {

            throw new IllegalStateException(
                    "Unexpected number of updated rows: " + rows
            );
        }
    }

    @Override
    public Map<String, Object> getVendorBookings(String vendorId) {
        validateRequired(vendorId, "Vendor ID");
        String cleanVendorId = vendorId.trim();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("vendorId", cleanVendorId);
        result.put("bookings", vendorDao.getEventAndActivityBookingsByVendor(cleanVendorId));
        result.put("playBookings", vendorDao.getPlayBookingsByVendor(cleanVendorId));
        result.put("storeOrders", vendorDao.getStoreOrdersByVendor(cleanVendorId));
        return result;
    }
}