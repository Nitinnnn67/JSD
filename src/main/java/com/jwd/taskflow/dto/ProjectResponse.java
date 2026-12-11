package com.jwd.taskflow.dto;

import com.jwd.taskflow.entity.Project;
import java.time.LocalDateTime;

public record ProjectResponse(
        Long id,
        String name,
        String description,
        Long ownerId,
        String ownerName,
        long taskCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static ProjectResponse from(Project project, long taskCount) {
        return new ProjectResponse(
                project.getId(),
                project.getName(),
                project.getDescription(),
                project.getOwner().getId(),
                project.getOwner().getName(),
                taskCount,
                project.getCreatedAt(),
                project.getUpdatedAt()
        );
    }
}
