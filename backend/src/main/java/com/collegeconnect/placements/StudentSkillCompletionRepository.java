package com.collegeconnect.placements;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface StudentSkillCompletionRepository extends JpaRepository<StudentSkillCompletion, Long> {

    @Query("SELECT c FROM StudentSkillCompletion c JOIN FETCH c.skill s WHERE c.student.id = :studentId AND s.level.careerPath.id = :pathId")
    List<StudentSkillCompletion> findByStudentIdAndCareerPathId(
            @Param("studentId") Long studentId,
            @Param("pathId") Long pathId);

    @Query("SELECT c FROM StudentSkillCompletion c JOIN FETCH c.skill s WHERE c.student.id = :studentId")
    List<StudentSkillCompletion> findAllByStudentId(@Param("studentId") Long studentId);

    Optional<StudentSkillCompletion> findByStudentIdAndSkillId(Long studentId, Long skillId);
    void deleteBySkillId(Long skillId);
    void deleteBySkillIdIn(Collection<Long> skillIds);
}
