package com.collegeconnect.gamification;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StudentXpRepository extends JpaRepository<StudentXp, Long> {
    Optional<StudentXp> findByStudentId(Long studentId);
}
