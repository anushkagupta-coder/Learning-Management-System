package com.collegeconnect.placements;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoadmapLevelRepository extends JpaRepository<RoadmapLevel, Long> {
    List<RoadmapLevel> findByCareerPathIdOrderByLevelOrderAscIdAsc(Long careerPathId);
}
