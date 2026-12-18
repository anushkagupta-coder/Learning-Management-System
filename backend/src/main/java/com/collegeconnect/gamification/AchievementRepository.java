package com.collegeconnect.gamification;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AchievementRepository extends JpaRepository<Achievement, Long> {
    Optional<Achievement> findByCodeIgnoreCase(String code);
    List<Achievement> findByActiveTrueOrderByThresholdValueAsc();
    List<Achievement> findAllByOrderByIdAsc();
}
