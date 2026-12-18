package com.collegeconnect.questionpapers;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaperCategoryRepository extends JpaRepository<PaperCategory, Long> {
    Optional<PaperCategory> findByCodeIgnoreCase(String code);
}
