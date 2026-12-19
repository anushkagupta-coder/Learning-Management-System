package com.collegeconnect.notes;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.notes.StudyNoteService.NoteMetadataRequest;
import com.collegeconnect.notes.StudyNoteService.StudyNoteDto;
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
@RequestMapping("/api/admin/notes")
@PreAuthorize("hasRole('ADMIN')")
public class AdminStudyNoteController {

    private final StudyNoteService noteService;

    public AdminStudyNoteController(StudyNoteService noteService) {
        this.noteService = noteService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public StudyNoteDto create(
            @Valid @RequestPart("metadata") NoteMetadataRequest metadata,
            @RequestPart("file") MultipartFile file,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return noteService.createNote(metadata, file, admin);
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public StudyNoteDto update(
            @PathVariable Long id,
            @Valid @RequestPart("metadata") NoteMetadataRequest metadata,
            @RequestPart(value = "file", required = false) MultipartFile file,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return noteService.updateNote(id, metadata, file, admin);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails admin) {
        noteService.deleteNote(id, admin);
    }
}
