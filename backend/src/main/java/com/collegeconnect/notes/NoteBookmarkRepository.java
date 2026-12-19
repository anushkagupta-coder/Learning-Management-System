package com.collegeconnect.notes;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NoteBookmarkRepository extends JpaRepository<NoteBookmark, Long> {
    List<NoteBookmark> findByStudentId(Long studentId);
    Optional<NoteBookmark> findByStudentIdAndNoteId(Long studentId, Long noteId);
    void deleteByStudentIdAndNoteId(Long studentId, Long noteId);
    void deleteByNoteId(Long noteId);
}
