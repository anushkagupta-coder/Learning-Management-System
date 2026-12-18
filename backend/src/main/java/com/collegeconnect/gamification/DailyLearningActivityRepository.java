package com.collegeconnect.gamification;

import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DailyLearningActivityRepository extends JpaRepository<DailyLearningActivity, Long> {

    boolean existsByStudentIdAndActivityDateAndActivityTypeAndReferenceId(
            Long studentId, LocalDate activityDate, LearningActivityType activityType, String referenceId);

    List<DailyLearningActivity> findByStudentIdAndActivityDateBetweenOrderByActivityDateDescCreatedAtDesc(
            Long studentId, LocalDate from, LocalDate to);

    List<DailyLearningActivity> findTop20ByStudentIdOrderByActivityDateDescCreatedAtDesc(Long studentId);

    long countByStudentIdAndActivityType(Long studentId, LearningActivityType activityType);

    @Query("""
            SELECT a.activityDate, COUNT(a), COALESCE(SUM(a.xpEarned), 0)
            FROM DailyLearningActivity a
            WHERE a.student.id = :studentId
              AND a.activityDate BETWEEN :from AND :to
            GROUP BY a.activityDate
            ORDER BY a.activityDate ASC
            """)
    List<Object[]> summarizeDailyTotals(
            @Param("studentId") Long studentId,
            @Param("from") LocalDate from,
            @Param("to") LocalDate to);
}
