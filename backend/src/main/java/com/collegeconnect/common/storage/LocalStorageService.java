package com.collegeconnect.common.storage;

import com.collegeconnect.common.exception.ApiException;
import com.collegeconnect.common.exception.ResourceNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

@Service
public class LocalStorageService implements StorageService {

    private static final byte[] PDF_MAGIC = "%PDF-".getBytes(StandardCharsets.US_ASCII);
    private final Path rootDir;

    public LocalStorageService(@Value("${app.storage.root-dir:./storage}") String rootDir) {
        this.rootDir = Paths.get(rootDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.rootDir);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not initialize storage directory", ex);
        }
    }

    @Override
    public StoredFile storePdf(MultipartFile file, String subDirectory) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Uploaded PDF file must not be empty");
        }
        String originalName = StringUtils.cleanPath(
                file.getOriginalFilename() != null ? file.getOriginalFilename() : "document.pdf");
        if (!originalName.toLowerCase().endsWith(".pdf")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only PDF files (.pdf) are allowed");
        }
        validatePdfMagicBytes(file);

        String safeSubDir = sanitizeSubDir(subDirectory);
        String storageKey = safeSubDir + "/" + UUID.randomUUID() + ".pdf";
        Path target = resolveSafe(storageKey);

        try {
            Files.createDirectories(target.getParent());
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
            }
            return new StoredFile(storageKey, originalName, file.getSize(), "application/pdf");
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store uploaded PDF");
        }
    }

    @Override
    public StoredFile storeImage(MultipartFile file, String subDirectory) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Uploaded image file must not be empty");
        }
        String originalName = StringUtils.cleanPath(
                file.getOriginalFilename() != null ? file.getOriginalFilename() : "image.png");
        String lower = originalName.toLowerCase();
        String ext;
        String contentType;
        if (lower.endsWith(".png")) {
            ext = ".png";
            contentType = "image/png";
        } else if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
            ext = ".jpg";
            contentType = "image/jpeg";
        } else if (lower.endsWith(".webp")) {
            ext = ".webp";
            contentType = "image/webp";
        } else {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only PNG, JPG, JPEG, or WEBP images are allowed");
        }
        validateImageMagicBytes(file, ext);

        String safeSubDir = sanitizeSubDir(subDirectory);
        String storageKey = safeSubDir + "/" + UUID.randomUUID() + ext;
        Path target = resolveSafe(storageKey);

        try {
            Files.createDirectories(target.getParent());
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
            }
            return new StoredFile(storageKey, originalName, file.getSize(), contentType);
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store uploaded image");
        }
    }

    @Override
    public StoredFile storeGeneratedPdf(byte[] pdfBytes, String subDirectory, String originalFilename) {
        String safeSubDir = sanitizeSubDir(subDirectory);
        String storageKey = safeSubDir + "/" + UUID.randomUUID() + ".pdf";
        Path target = resolveSafe(storageKey);
        try {
            Files.createDirectories(target.getParent());
            Files.write(target, pdfBytes);
            return new StoredFile(storageKey, originalFilename, pdfBytes.length, "application/pdf");
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to write generated PDF");
        }
    }

    @Override
    public Resource loadAsResource(String storageKey) {
        Path file = resolveSafe(storageKey);
        try {
            Resource resource = new UrlResource(file.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ResourceNotFoundException("Stored PDF file not found");
            }
            return resource;
        } catch (MalformedURLException ex) {
            throw new ResourceNotFoundException("Stored PDF file path is invalid");
        }
    }

    @Override
    public void deleteIfExists(String storageKey) {
        if (storageKey == null || storageKey.isBlank()) {
            return;
        }
        try {
            Files.deleteIfExists(resolveSafe(storageKey));
        } catch (IOException ignored) {
        }
    }

    private void validateImageMagicBytes(MultipartFile file, String ext) {
        byte[] header = new byte[12];
        try (InputStream in = file.getInputStream()) {
            int read = in.read(header);
            boolean valid = switch (ext) {
                case ".png" -> read >= 8
                        && (header[0] & 0xFF) == 0x89 && header[1] == 0x50
                        && header[2] == 0x4E && header[3] == 0x47;
                case ".jpg" -> read >= 3
                        && (header[0] & 0xFF) == 0xFF && (header[1] & 0xFF) == 0xD8
                        && (header[2] & 0xFF) == 0xFF;
                case ".webp" -> read >= 12
                        && header[0] == 'R' && header[1] == 'I' && header[2] == 'F' && header[3] == 'F'
                        && header[8] == 'W' && header[9] == 'E' && header[10] == 'B' && header[11] == 'P';
                default -> false;
            };
            if (!valid) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "File content does not match a valid PNG/JPEG/WEBP image");
            }
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unable to inspect uploaded image");
        }
    }

    private void validatePdfMagicBytes(MultipartFile file) {
        byte[] header = new byte[PDF_MAGIC.length];
        try (InputStream in = file.getInputStream()) {
            int read = in.read(header);
            if (read < PDF_MAGIC.length) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid PDF file header");
            }
            for (int i = 0; i < PDF_MAGIC.length; i++) {
                if (header[i] != PDF_MAGIC[i]) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "File content is not a valid PDF");
                }
            }
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unable to inspect uploaded file");
        }
    }

    private String sanitizeSubDir(String subDirectory) {
        String cleaned = subDirectory.replaceAll("[^a-zA-Z0-9/_-]", "").replaceAll("^/+", "");
        return cleaned.isBlank() ? "papers" : cleaned;
    }

    private Path resolveSafe(String storageKey) {
        Path resolved = rootDir.resolve(storageKey).normalize();
        if (!resolved.startsWith(rootDir)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid storage path");
        }
        return resolved;
    }
}
