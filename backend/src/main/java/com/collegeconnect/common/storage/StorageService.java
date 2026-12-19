package com.collegeconnect.common.storage;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

public interface StorageService {

    record StoredFile(String storageKey, String originalFilename, long sizeBytes, String contentType) {}

    StoredFile storePdf(MultipartFile file, String subDirectory);

    StoredFile storeImage(MultipartFile file, String subDirectory);

    StoredFile storeGeneratedPdf(byte[] pdfBytes, String subDirectory, String originalFilename);

    Resource loadAsResource(String storageKey);

    void deleteIfExists(String storageKey);
}
