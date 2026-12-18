package com.collegeconnect.academics;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SemesterRepository extends JpaRepository<Semester, Long> {
    Optional<Semester> findByNumber(Integer number);
    List<Semester> findAllByOrderByNumberAsc();
}
