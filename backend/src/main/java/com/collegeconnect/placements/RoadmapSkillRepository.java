package com.collegeconnect.placements;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoadmapSkillRepository extends JpaRepository<RoadmapSkill, Long> {
    List<RoadmapSkill> findByLevelIdOrderBySkillOrderAscIdAsc(Long levelId);
}
