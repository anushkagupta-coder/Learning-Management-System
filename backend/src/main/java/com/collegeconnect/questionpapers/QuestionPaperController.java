package com.collegeconnect.questionpapers;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.gamification.GamificationService;
import com.collegeconnect.gamification.LearningActivityType;
import com.collegeconnect.questionpapers.QuestionPaperService.PaperCategoryDto;
import com.collegeconnect.questionpapers.QuestionPaperService.PdfPayload;
import com.collegeconnect.questionpapers.QuestionPaperService.QuestionPaperDto;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/papers")
public class QuestionPaperController {

    private final QuestionPaperService paperService;
    private final GamificationService gamificationService;

    public QuestionPaperController(QuestionPaperService paperService, GamificationService gamificationService) {
        this.paperService = paperService;
        this.gamificationService = gamificationService;
    }

    @GetMapping("/categories")
    public List<PaperCategoryDto> listCategories() {
        return paperService.listCategories();
    }

    @GetMapping
    public Page<QuestionPaperDto> searchPapers(
            @AuthenticationPrincipal CustomUserDetails user,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Long semesterId,
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) Long academicYearId,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(defaultValue = "false") boolean bookmarkedOnly,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(defaultValue = "newest") String sort) {
        return paperService.searchPapers(
                user.getId(), q, departmentId, semesterId, subjectId, academicYearId, categoryId, bookmarkedOnly, page, size, sort);
    }

    @GetMapping("/{id}")
    public QuestionPaperDto getPaper(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails user) {
        return paperService.getPaper(id, user.getId());
    }

    @GetMapping("/{id}/preview")
    public ResponseEntity<Resource> previewPaper(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails user) {
        PdfPayload payload = paperService.loadForPreview(id);
        gamificationService.recordSystemActivityIfStudent(
                user.getId(), LearningActivityType.PAPER_PREVIEWED, "Previewed " + payload.filename(), "paper:" + id);
        return buildPdfResponse(payload, false);
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> downloadPaper(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails user) {
        PdfPayload payload = paperService.loadForDownload(id);
        gamificationService.recordSystemActivityIfStudent(
                user.getId(), LearningActivityType.PAPER_DOWNLOADED, "Downloaded " + payload.filename(), "paper:" + id);
        return buildPdfResponse(payload, true);
    }

    @PostMapping("/{id}/bookmark")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void bookmarkPaper(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails user) {
        paperService.addBookmark(id, user.getId());
    }

    @DeleteMapping("/{id}/bookmark")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unbookmarkPaper(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails user) {
        paperService.removeBookmark(id, user.getId());
    }

    private ResponseEntity<Resource> buildPdfResponse(PdfPayload payload, boolean attachment) {
        ContentDisposition disposition = (attachment
                ? ContentDisposition.attachment()
                : ContentDisposition.inline())
                .filename(payload.filename(), StandardCharsets.UTF_8)
                .build();

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .contentType(MediaType.APPLICATION_PDF)
                .contentLength(payload.sizeBytes())
                .body(payload.resource());
    }
}
