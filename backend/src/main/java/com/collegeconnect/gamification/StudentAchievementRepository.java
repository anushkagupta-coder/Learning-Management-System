package com.collegeconnect.gamification;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface StudentAchievementRepository extends JpaRepository<StudentAchievement, Long> {
    @Query("""
            SELECT sa FROM StudentAchievement sa
            JOIN FETCH sa.achievement
            WHERE sa.student.id = :studentId
            ORDER BY sa.unlockedAt DESC
            """)
    List<StudentAchievement> findDetailedByStudentId(@Param("studentId") Long studentId);

    boolean existsByStudentIdAndAchievementId(Long studentId, Long achievementId);

    void deleteByAchievementId(Long achievementId);
}
