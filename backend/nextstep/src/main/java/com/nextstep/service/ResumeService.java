package com.nextstep.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.tika.Tika;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class ResumeService {

    private final Tika tika = new Tika();

    @Value("${app.upload.dir}")
    private String uploadDir;

    public String saveResumeFile(MultipartFile file, Long userId) {
        try {
            // Validate file
            validateResumeFile(file);

            // Create upload directory if it doesn't exist
            Path uploadPath = Paths.get(uploadDir);
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            // Generate unique filename
            String originalFilename = file.getOriginalFilename();
            String extension = originalFilename.substring(originalFilename.lastIndexOf("."));
            String filename = userId + "_" + UUID.randomUUID().toString() + extension;

            Path filePath = uploadPath.resolve(filename);

            // Save file
            Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

            log.info("Resume file saved: {}", filename);
            return filename;
        } catch (IOException e) {
            log.error("Error saving resume file", e);
            throw new RuntimeException("Failed to save resume file: " + e.getMessage());
        }
    }

    public String extractTextFromResume(String filename) {
        try {
            Path filePath = Paths.get(uploadDir, filename);
            File file = filePath.toFile();

            String text = tika.parseToString(file);
            log.info("Successfully extracted text from resume");
            return text;
        } catch (Exception e) {
            log.error("Error extracting text from resume", e);
            throw new RuntimeException("Failed to extract text from resume: " + e.getMessage());
        }
    }

    private void validateResumeFile(MultipartFile file) {
        // Check if file is empty
        if (file.isEmpty()) {
            throw new RuntimeException("Please select a file to upload");
        }

        // Check file size (5MB limit)
        if (file.getSize() > 5 * 1024 * 1024) {
            throw new RuntimeException("File size exceeds 5MB limit");
        }

        // Check file type
        String contentType = file.getContentType();
        String filename = file.getOriginalFilename();

        if (filename == null) {
            throw new RuntimeException("Invalid file");
        }

        boolean isPdf = contentType != null && contentType.equals("application/pdf");
        boolean isDocx = contentType != null && (
                contentType.equals("application/vnd.openxmlformats-officedocument.wordprocessingml.document") ||
                        contentType.equals("application/msword")
        );
        boolean hasValidExtension = filename.toLowerCase().endsWith(".pdf") ||
                filename.toLowerCase().endsWith(".docx") ||
                filename.toLowerCase().endsWith(".doc");

        if (!isPdf && !isDocx && !hasValidExtension) {
            throw new RuntimeException("Only PDF and DOCX files are allowed");
        }
    }
}