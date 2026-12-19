package com.collegeconnect.placements;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CareerPathRepository extends JpaRepository<CareerPath, Long> {
    List<CareerPath> findAllByOrderByIdAsc();
    List<CareerPath> findByPublishedTrueOrderByIdAsc();
}
