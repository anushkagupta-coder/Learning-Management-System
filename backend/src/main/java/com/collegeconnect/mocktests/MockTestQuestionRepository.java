package com.collegeconnect.mocktests;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MockTestQuestionRepository extends JpaRepository<MockTestQuestion, Long> {
    List<MockTestQuestion> findByMockTestIdOrderByQuestionOrderAscIdAsc(Long mockTestId);
}
