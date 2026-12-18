package com.collegeconnect.gamification;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StudentStreakRepository extends JpaRepository<StudentStreak, Long> {
    Optional<StudentStreak> findByStudentId(Long studentId);
}
