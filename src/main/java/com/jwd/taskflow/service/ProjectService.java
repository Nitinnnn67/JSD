package com.jwd.taskflow.service;

import com.jwd.taskflow.dto.ProjectRequest;
import com.jwd.taskflow.dto.ProjectResponse;
import com.jwd.taskflow.entity.Project;
import com.jwd.taskflow.entity.User;
import com.jwd.taskflow.exception.ForbiddenException;
import com.jwd.taskflow.exception.ResourceNotFoundException;
import com.jwd.taskflow.repository.ProjectRepository;
import com.jwd.taskflow.repository.TaskRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final TaskRepository taskRepository;
    private final AuthService authService;

    public ProjectService(ProjectRepository projectRepository, TaskRepository taskRepository, AuthService authService) {
        this.projectRepository = projectRepository;
        this.taskRepository = taskRepository;
        this.authService = authService;
    }

    @Transactional
    public ProjectResponse createProject(ProjectRequest request, String userEmail) {
        User owner = authService.getUserByEmail(userEmail);
        Project project = new Project(request.name().trim(), trimToNull(request.description()), owner);
        Project saved = projectRepository.save(project);
        return ProjectResponse.from(saved, 0L);
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> listUserProjects(String userEmail) {
        User owner = authService.getUserByEmail(userEmail);
        return projectRepository.findByOwnerIdOrderByCreatedAtDesc(owner.getId())
                .stream()
                .map(project -> ProjectResponse.from(project, taskRepository.countByProjectId(project.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public ProjectResponse getProject(Long projectId, String userEmail) {
        Project project = findOwnedProject(projectId, userEmail);
        return ProjectResponse.from(project, taskRepository.countByProjectId(project.getId()));
    }

    @Transactional
    public ProjectResponse updateProject(Long projectId, ProjectRequest request, String userEmail) {
        Project project = findOwnedProject(projectId, userEmail);
        project.setName(request.name().trim());
        project.setDescription(trimToNull(request.description()));
        Project saved = projectRepository.save(project);
        return ProjectResponse.from(saved, taskRepository.countByProjectId(saved.getId()));
    }

    @Transactional
    public void deleteProject(Long projectId, String userEmail) {
        Project project = findOwnedProject(projectId, userEmail);
        projectRepository.delete(project);
    }

    @Transactional(readOnly = true)
    public Project findOwnedProject(Long projectId, String userEmail) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + projectId));
        if (!project.getOwner().getEmail().equalsIgnoreCase(userEmail)) {
            throw new ForbiddenException("You do not have permission to access this project");
        }
        return project;
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
