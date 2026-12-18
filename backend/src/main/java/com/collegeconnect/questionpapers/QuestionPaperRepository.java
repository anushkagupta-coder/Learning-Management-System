package com.collegeconnect.questionpapers;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface QuestionPaperRepository
        extends JpaRepository<QuestionPaper, Long>, JpaSpecificationExecutor<QuestionPaper> {

    @Query("""
            SELECT qp FROM QuestionPaper qp
            JOIN FETCH qp.department
            JOIN FETCH qp.semester
            JOIN FETCH qp.subject
            JOIN FETCH qp.academicYear
            JOIN FETCH qp.category
            WHERE qp.id = :id
            """)
    Optional<QuestionPaper> findDetailedById(@Param("id") Long id);

    @Modifying
    @Query("UPDATE QuestionPaper qp SET qp.downloadCount = qp.downloadCount + 1 WHERE qp.id = :id")
    void incrementDownloadCount(@Param("id") Long id);
}
