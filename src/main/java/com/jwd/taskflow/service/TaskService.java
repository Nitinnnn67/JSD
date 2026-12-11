package com.jwd.taskflow.service;

import com.jwd.taskflow.dto.TaskRequest;
import com.jwd.taskflow.dto.TaskResponse;
import com.jwd.taskflow.dto.TaskStatusUpdateRequest;
import com.jwd.taskflow.entity.Project;
import com.jwd.taskflow.entity.Task;
import com.jwd.taskflow.entity.TaskPriority;
import com.jwd.taskflow.entity.TaskStatus;
import com.jwd.taskflow.entity.User;
import com.jwd.taskflow.exception.ForbiddenException;
import com.jwd.taskflow.exception.ResourceNotFoundException;
import com.jwd.taskflow.repository.TaskRepository;
import com.jwd.taskflow.repository.UserRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final ProjectService projectService;
    private final AuthService authService;

    public TaskService(
            TaskRepository taskRepository,
            UserRepository userRepository,
            ProjectService projectService,
            AuthService authService
    ) {
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.projectService = projectService;
        this.authService = authService;
    }

    @Transactional
    public TaskResponse createTask(Long projectId, TaskRequest request, String userEmail) {
        Project project = projectService.findOwnedProject(projectId, userEmail);
        User assignee = resolveAssignee(request.assigneeId());

        Task task = new Task(
                request.title().trim(),
                trimToNull(request.description()),
                request.status() != null ? request.status() : TaskStatus.TODO,
                request.priority() != null ? request.priority() : TaskPriority.MEDIUM,
                request.dueDate(),
                project,
                assignee
        );
        return TaskResponse.from(taskRepository.save(task));
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> listProjectTasks(Long projectId, TaskStatus status, TaskPriority priority, String userEmail) {
        projectService.findOwnedProject(projectId, userEmail);
        List<Task> tasks;
        if (status != null && priority != null) {
            tasks = taskRepository.findByProjectIdAndStatusAndPriorityOrderByCreatedAtDesc(projectId, status, priority);
        } else if (status != null) {
            tasks = taskRepository.findByProjectIdAndStatusOrderByCreatedAtDesc(projectId, status);
        } else if (priority != null) {
            tasks = taskRepository.findByProjectIdAndPriorityOrderByCreatedAtDesc(projectId, priority);
        } else {
            tasks = taskRepository.findByProjectIdOrderByCreatedAtDesc(projectId);
        }
        return tasks.stream().map(TaskResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> listAssignedTasks(String userEmail) {
        User currentUser = authService.getUserByEmail(userEmail);
        return taskRepository.findByAssigneeIdOrderByCreatedAtDesc(currentUser.getId())
                .stream()
                .map(TaskResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public TaskResponse getTask(Long taskId, String userEmail) {
        return TaskResponse.from(findAccessibleTask(taskId, userEmail));
    }

    @Transactional
    public TaskResponse updateTask(Long taskId, TaskRequest request, String userEmail) {
        Task task = findAccessibleTask(taskId, userEmail);
        task.setTitle(request.title().trim());
        task.setDescription(trimToNull(request.description()));
        if (request.status() != null) {
            task.setStatus(request.status());
        }
        if (request.priority() != null) {
            task.setPriority(request.priority());
        }
        task.setDueDate(request.dueDate());
        task.setAssignee(resolveAssignee(request.assigneeId()));
        return TaskResponse.from(taskRepository.save(task));
    }

    @Transactional
    public TaskResponse updateTaskStatus(Long taskId, TaskStatusUpdateRequest request, String userEmail) {
        Task task = findAccessibleTask(taskId, userEmail);
        task.setStatus(request.status());
        return TaskResponse.from(taskRepository.save(task));
    }

    @Transactional
    public void deleteTask(Long taskId, String userEmail) {
        Task task = findAccessibleTask(taskId, userEmail);
        taskRepository.delete(task);
    }

    private Task findAccessibleTask(Long taskId, String userEmail) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found with id: " + taskId));
        boolean isOwner = task.getProject().getOwner().getEmail().equalsIgnoreCase(userEmail);
        boolean isAssignee = task.getAssignee() != null && task.getAssignee().getEmail().equalsIgnoreCase(userEmail);
        if (!isOwner && !isAssignee) {
            throw new ForbiddenException("You do not have permission to access this task");
        }
        return task;
    }

    private User resolveAssignee(Long assigneeId) {
        if (assigneeId == null) {
            return null;
        }
        return userRepository.findById(assigneeId)
                .orElseThrow(() -> new ResourceNotFoundException("Assignee user not found with id: " + assigneeId));
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
