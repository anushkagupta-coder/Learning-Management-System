package com.collegeconnect.notes;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.notes.StudyNoteService.AiJobDto;
import com.collegeconnect.notes.StudyNoteService.BookmarkFolderRequest;
import com.collegeconnect.notes.StudyNoteService.CreateAiJobRequest;
import com.collegeconnect.notes.StudyNoteService.PdfPayload;
import com.collegeconnect.notes.StudyNoteService.StudyNoteDto;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.core.io.Resource;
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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notes")
public class StudyNoteController {

    private final StudyNoteService noteService;

    public StudyNoteController(StudyNoteService noteService) {
        this.noteService = noteService;
    }

    @GetMapping
    public List<StudyNoteDto> listNotes(
            @AuthenticationPrincipal CustomUserDetails user,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Long semesterId,
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "false") boolean bookmarkedOnly,
            @RequestParam(required = false) String folderName) {
        return noteService.listNotes(user.getId(), departmentId, semesterId, subjectId, q, bookmarkedOnly, folderName);
    }

    @GetMapping("/folders")
    public List<String> listFolders(@AuthenticationPrincipal CustomUserDetails user) {
        return noteService.listBookmarkFolders(user.getId());
    }

    @GetMapping("/{id}/preview")
    public ResponseEntity<Resource> previewNote(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        PdfPayload pdf = noteService.loadNotePdf(id, false, user.getId());
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(pdf.filename()).build().toString())
                .body(pdf.resource());
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> downloadNote(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        PdfPayload pdf = noteService.loadNotePdf(id, true, user.getId());
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(pdf.filename()).build().toString())
                .body(pdf.resource());
    }

    @PutMapping("/{id}/bookmark")
    public StudyNoteDto saveBookmark(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id,
            @Valid @RequestBody(required = false) BookmarkFolderRequest request) {
        return noteService.saveBookmark(user.getId(), id, request != null ? request.folderName() : null);
    }

    @DeleteMapping("/{id}/bookmark")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeBookmark(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        noteService.removeBookmark(user.getId(), id);
    }

    @PostMapping("/{id}/ai-jobs")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public AiJobDto enqueueAiJob(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id,
            @Valid @RequestBody CreateAiJobRequest request) {
        return noteService.enqueueAiJob(user.getId(), id, request);
    }

    @GetMapping("/{id}/ai-jobs")
    public List<AiJobDto> listAiJobs(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        return noteService.listMyAiJobsForNote(user.getId(), id);
    }

    @GetMapping("/ai-jobs/{jobId}")
    public AiJobDto getAiJob(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long jobId) {
        return noteService.getMyAiJob(user.getId(), jobId);
    }

    @PostMapping("/ai-jobs/{jobId}/complete-quiz")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void completeAiQuiz(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long jobId) {
        noteService.recordQuizCompletion(user.getId(), jobId);
    }
}
