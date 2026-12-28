package com.nutriharvest.service;

import com.nutriharvest.config.AppProperties;
import com.nutriharvest.exception.ApiException;
import com.nutriharvest.validation.SlugUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.Set;
import java.util.UUID;

/**
 * Pluggable media storage service supporting LOCAL disk (development/self-hosted),
 * with configuration-driven extension points for AWS S3 and Cloudinary.
 */
@Service
public class MediaStorageService {
    private static final Logger log = LoggerFactory.getLogger(MediaStorageService.class);
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp"
    );
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(".jpg", ".jpeg", ".png", ".webp");

    public record StoredMedia(String imageUrl, String storageProvider, String storageKey) {}

    private final AppProperties properties;

    public MediaStorageService(AppProperties properties) {
        this.properties = properties;
    }

    public StoredMedia storeImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "EMPTY_FILE", "Please select an image file to upload.");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_FILE_TYPE", "Only JPEG, PNG, and WebP images are supported.");
        }
        String original = SlugUtils.sanitizeFilename(file.getOriginalFilename());
        int dot = original.lastIndexOf('.');
        String ext = dot >= 0 ? original.substring(dot).toLowerCase() : ".jpg";
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_EXTENSION", "Unsupported file extension. Allowed: jpg, jpeg, png, webp.");
        }

        String provider = properties.getMedia().getProvider().toUpperCase();
        String key = UUID.randomUUID() + ext;

        return switch (provider) {
            case "S3" -> storeToS3Placeholder(key);
            case "CLOUDINARY" -> storeToCloudinaryPlaceholder(key);
            default -> storeLocally(file, key);
        };
    }

    private StoredMedia storeLocally(MultipartFile file, String key) {
        try {
            Path dir = Paths.get(properties.getMedia().getLocalUploadDir()).toAbsolutePath().normalize();
            Files.createDirectories(dir);
            Path target = dir.resolve(key).normalize();
            if (!target.startsWith(dir)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PATH", "Invalid upload path.");
            }
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            String base = properties.getMedia().getPublicBaseUrl().replaceAll("/+$", "");
            return new StoredMedia(base + "/" + key, "LOCAL", key);
        } catch (IOException ex) {
            log.error("Failed to store uploaded image", ex);
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "UPLOAD_FAILED", "Could not save uploaded image.");
        }
    }

    private StoredMedia storeToS3Placeholder(String key) {
        var s3 = properties.getMedia().getS3();
        if (s3.getBucket() == null || s3.getBucket().isBlank() || s3.getAccessKey().isBlank() || s3.getSecretKey().isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "S3_NOT_CONFIGURED",
                    "AWS S3 credentials are not configured. Set AWS_S3_BUCKET, AWS_ACCESS_KEY_ID, and AWS_SECRET_ACCESS_KEY or use MEDIA_STORAGE_PROVIDER=LOCAL.");
        }
        throw new ApiException(HttpStatus.NOT_IMPLEMENTED, "S3_ADAPTER_REQUIRED",
                "Add AWS SDK v2 S3Client bean to complete live S3 uploads for bucket " + s3.getBucket() + " (key: " + key + ").");
    }

    private StoredMedia storeToCloudinaryPlaceholder(String key) {
        var cld = properties.getMedia().getCloudinary();
        if (cld.getCloudName().isBlank() || cld.getApiKey().isBlank() || cld.getApiSecret().isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "CLOUDINARY_NOT_CONFIGURED",
                    "Cloudinary credentials are not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET or use MEDIA_STORAGE_PROVIDER=LOCAL.");
        }
        throw new ApiException(HttpStatus.NOT_IMPLEMENTED, "CLOUDINARY_ADAPTER_REQUIRED",
                "Add Cloudinary SDK uploader bean to complete live Cloudinary uploads (key: " + key + ").");
    }

    public Resource loadLocalFile(String filename) {
        String safe = SlugUtils.sanitizeFilename(filename);
        Path dir = Paths.get(properties.getMedia().getLocalUploadDir()).toAbsolutePath().normalize();
        Path file = dir.resolve(safe).normalize();
        if (!file.startsWith(dir) || !Files.exists(file)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "FILE_NOT_FOUND", "Media file not found.");
        }
        try {
            return new UrlResource(file.toUri());
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.NOT_FOUND, "FILE_NOT_FOUND", "Media file not readable.");
        }
    }

    public void deleteLocalIfApplicable(String storageProvider, String storageKey) {
        if ("LOCAL".equalsIgnoreCase(storageProvider) && storageKey != null && !storageKey.isBlank()) {
            try {
                Path dir = Paths.get(properties.getMedia().getLocalUploadDir()).toAbsolutePath().normalize();
                Path target = dir.resolve(SlugUtils.sanitizeFilename(storageKey)).normalize();
                if (target.startsWith(dir)) {
                    Files.deleteIfExists(target);
                }
            } catch (IOException ex) {
                log.warn("Could not delete local image file {}", storageKey, ex);
            }
        }
    }
}
