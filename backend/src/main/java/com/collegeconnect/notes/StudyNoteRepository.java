package com.collegeconnect.notes;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface StudyNoteRepository extends JpaRepository<StudyNote, Long> {

    @Query("""
            SELECT n FROM StudyNote n
            JOIN FETCH n.department d
            JOIN FETCH n.semester sem
            JOIN FETCH n.subject sub
            WHERE (:departmentId IS NULL OR d.id = :departmentId)
              AND (:semesterId IS NULL OR sem.id = :semesterId)
              AND (:subjectId IS NULL OR sub.id = :subjectId)
              AND (:search IS NULL OR LOWER(n.title) LIKE :search OR LOWER(n.topicName) LIKE :search OR LOWER(COALESCE(n.tags, '')) LIKE :search OR LOWER(sub.name) LIKE :search)
            ORDER BY n.createdAt DESC
            """)
    List<StudyNote> searchNotes(
            @Param("departmentId") Long departmentId,
            @Param("semesterId") Long semesterId,
            @Param("subjectId") Long subjectId,
            @Param("search") String search);
}
