package com.collegeconnect.questionpapers;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PaperBookmarkRepository extends JpaRepository<PaperBookmark, Long> {
    Optional<PaperBookmark> findByStudentIdAndQuestionPaperId(Long studentId, Long questionPaperId);

    boolean existsByStudentIdAndQuestionPaperId(Long studentId, Long questionPaperId);

    @Query("SELECT pb.questionPaper.id FROM PaperBookmark pb WHERE pb.student.id = :studentId")
    List<Long> findBookmarkedPaperIdsByStudentId(@Param("studentId") Long studentId);

    void deleteByStudentIdAndQuestionPaperId(Long studentId, Long questionPaperId);

    void deleteByQuestionPaperId(Long questionPaperId);
}
