package com.jwd.taskflow.controller;

import com.jwd.taskflow.dto.TaskRequest;
import com.jwd.taskflow.dto.TaskResponse;
import com.jwd.taskflow.dto.TaskStatusUpdateRequest;
import com.jwd.taskflow.entity.TaskPriority;
import com.jwd.taskflow.entity.TaskStatus;
import com.jwd.taskflow.service.TaskService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@Tag(name = "Tasks", description = "Create, filter, update, assign, and track tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @PostMapping("/projects/{projectId}/tasks")
    @Operation(summary = "Create a new task inside a project")
    public ResponseEntity<TaskResponse> createTask(
            @PathVariable Long projectId,
            @Valid @RequestBody TaskRequest request,
            Authentication authentication
    ) {
        TaskResponse created = taskService.createTask(projectId, request, authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/projects/{projectId}/tasks")
    @Operation(summary = "List tasks in a project with optional status and priority filters")
    public ResponseEntity<List<TaskResponse>> listProjectTasks(
            @PathVariable Long projectId,
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) TaskPriority priority,
            Authentication authentication
    ) {
        return ResponseEntity.ok(taskService.listProjectTasks(projectId, status, priority, authentication.getName()));
    }

    @GetMapping("/tasks/assigned")
    @Operation(summary = "List tasks assigned to the current user")
    public ResponseEntity<List<TaskResponse>> listAssignedTasks(Authentication authentication) {
        return ResponseEntity.ok(taskService.listAssignedTasks(authentication.getName()));
    }

    @GetMapping("/tasks/{taskId}")
    @Operation(summary = "Get details of a specific task")
    public ResponseEntity<TaskResponse> getTask(
            @PathVariable Long taskId,
            Authentication authentication
    ) {
        return ResponseEntity.ok(taskService.getTask(taskId, authentication.getName()));
    }

    @PutMapping("/tasks/{taskId}")
    @Operation(summary = "Update a task")
    public ResponseEntity<TaskResponse> updateTask(
            @PathVariable Long taskId,
            @Valid @RequestBody TaskRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(taskService.updateTask(taskId, request, authentication.getName()));
    }

    @PatchMapping("/tasks/{taskId}/status")
    @Operation(summary = "Update only the status of a task")
    public ResponseEntity<TaskResponse> updateTaskStatus(
            @PathVariable Long taskId,
            @Valid @RequestBody TaskStatusUpdateRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(taskService.updateTaskStatus(taskId, request, authentication.getName()));
    }

    @DeleteMapping("/tasks/{taskId}")
    @Operation(summary = "Delete a task")
    public ResponseEntity<Void> deleteTask(
            @PathVariable Long taskId,
            Authentication authentication
    ) {
        taskService.deleteTask(taskId, authentication.getName());
        return ResponseEntity.noContent().build();
    }
}
