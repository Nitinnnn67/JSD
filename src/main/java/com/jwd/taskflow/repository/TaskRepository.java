package com.jwd.taskflow.repository;

import com.jwd.taskflow.entity.Task;
import com.jwd.taskflow.entity.TaskPriority;
import com.jwd.taskflow.entity.TaskStatus;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskRepository extends JpaRepository<Task, Long> {
    List<Task> findByProjectIdOrderByCreatedAtDesc(Long projectId);
    List<Task> findByProjectIdAndStatusOrderByCreatedAtDesc(Long projectId, TaskStatus status);
    List<Task> findByProjectIdAndPriorityOrderByCreatedAtDesc(Long projectId, TaskPriority priority);
    List<Task> findByProjectIdAndStatusAndPriorityOrderByCreatedAtDesc(Long projectId, TaskStatus status, TaskPriority priority);
    List<Task> findByAssigneeIdOrderByCreatedAtDesc(Long assigneeId);
    long countByProjectId(Long projectId);
}
