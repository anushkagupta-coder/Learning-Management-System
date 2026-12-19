package com.collegeconnect.notes;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AiNoteJobRepository extends JpaRepository<AiNoteJob, Long> {
    List<AiNoteJob> findByNoteIdAndStudentIdOrderByCreatedAtDesc(Long noteId, Long studentId);
    void deleteByNoteId(Long noteId);
}
