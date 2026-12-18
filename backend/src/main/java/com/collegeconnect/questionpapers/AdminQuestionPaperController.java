package com.collegeconnect.questionpapers;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.questionpapers.QuestionPaperService.PaperMetadataRequest;
import com.collegeconnect.questionpapers.QuestionPaperService.QuestionPaperDto;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/admin/papers")
@PreAuthorize("hasRole('ADMIN')")
public class AdminQuestionPaperController {

    private final QuestionPaperService paperService;

    public AdminQuestionPaperController(QuestionPaperService paperService) {
        this.paperService = paperService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public QuestionPaperDto uploadPaper(
            @Valid @RequestPart("metadata") PaperMetadataRequest metadata,
            @RequestPart("file") MultipartFile file,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return paperService.uploadPaper(metadata, file, admin);
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public QuestionPaperDto updatePaper(
            @PathVariable Long id,
            @Valid @RequestPart("metadata") PaperMetadataRequest metadata,
            @RequestPart(value = "file", required = false) MultipartFile file,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return paperService.updatePaper(id, metadata, file, admin);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePaper(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails admin) {
        paperService.deletePaper(id, admin);
    }
}
