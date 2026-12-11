const state = {
    token: localStorage.getItem("taskflow_token") || "",
    user: null,
    projects: [],
    selectedProjectId: null,
    viewMode: "project", // "project" | "assigned"
    tasks: [],
    assignedTasks: [],
    authMode: "login",
    editingProjectId: null,
    editingTaskId: null
};

const els = {
    authView: document.getElementById("auth-view"),
    appView: document.getElementById("app-view"),
    authForm: document.getElementById("auth-form"),
    authError: document.getElementById("auth-error"),
    tabLogin: document.getElementById("tab-login"),
    tabRegister: document.getElementById("tab-register"),
    registerNameGroup: document.getElementById("register-name-group"),
    authName: document.getElementById("auth-name"),
    authEmail: document.getElementById("auth-email"),
    authPassword: document.getElementById("auth-password"),
    authSubmitBtn: document.getElementById("auth-submit-btn"),
    logoutBtn: document.getElementById("logout-btn"),
    userName: document.getElementById("user-name"),
    userAvatar: document.getElementById("user-avatar"),
    userIdBadge: document.getElementById("user-id-badge"),
    navAssignedBtn: document.getElementById("nav-assigned-btn"),
    assignedCountBadge: document.getElementById("assigned-count-badge"),
    projectsList: document.getElementById("projects-list"),
    statProjects: document.getElementById("stat-projects"),
    statTodo: document.getElementById("stat-todo"),
    statProgress: document.getElementById("stat-progress"),
    statDone: document.getElementById("stat-done"),
    emptyProjectState: document.getElementById("empty-project-state"),
    boardSection: document.getElementById("board-section"),
    boardTitle: document.getElementById("board-title"),
    boardDescription: document.getElementById("board-description"),
    editProjectBtn: document.getElementById("edit-project-btn"),
    deleteProjectBtn: document.getElementById("delete-project-btn"),
    newTaskBtn: document.getElementById("new-task-btn"),
    filterBar: document.getElementById("filter-bar"),
    filterStatus: document.getElementById("filter-status"),
    filterPriority: document.getElementById("filter-priority"),
    clearFiltersBtn: document.getElementById("clear-filters-btn"),
    tasksContainer: document.getElementById("tasks-container"),
    projectModal: document.getElementById("project-modal"),
    projectModalTitle: document.getElementById("project-modal-title"),
    projectModalError: document.getElementById("project-modal-error"),
    projectForm: document.getElementById("project-form"),
    projectNameInput: document.getElementById("project-name-input"),
    projectDescInput: document.getElementById("project-desc-input"),
    taskModal: document.getElementById("task-modal"),
    taskModalTitle: document.getElementById("task-modal-title"),
    taskModalError: document.getElementById("task-modal-error"),
    taskForm: document.getElementById("task-form"),
    taskTitleInput: document.getElementById("task-title-input"),
    taskDescInput: document.getElementById("task-desc-input"),
    taskStatusInput: document.getElementById("task-status-input"),
    taskPriorityInput: document.getElementById("task-priority-input"),
    taskDueInput: document.getElementById("task-due-input"),
    taskAssigneeInput: document.getElementById("task-assignee-input"),
    toastContainer: document.getElementById("toast-container")
};

async function apiFetch(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body && !headers["Content-Type"]) {
        headers["Content-Type"] = "application/json";
    }
    if (state.token) {
        headers["Authorization"] = `Bearer ${state.token}`;
    }

    const response = await fetch(path, { ...options, headers });
    if (response.status === 204) {
        return null;
    }

    const data = await response.json().catch(() => null);
    if (!response.ok) {
        if (response.status === 401 && state.token && !path.startsWith("/api/auth/login")) {
            logout(false);
        }
        let message = data?.message || `Request failed (${response.status})`;
        if (data?.validationErrors) {
            const firstError = Object.values(data.validationErrors)[0];
            if (firstError) {
                message = firstError;
            }
        }
        throw new Error(message);
    }
    return data;
}

function showToast(message, isError = false) {
    const toast = document.createElement("div");
    toast.className = `toast${isError ? " error" : ""}`;
    toast.textContent = message;
    els.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
}

function setAlert(el, message) {
    if (!message) {
        el.textContent = "";
        el.classList.add("hidden");
        return;
    }
    el.textContent = message;
    el.classList.remove("hidden");
}

function setAuthMode(mode) {
    state.authMode = mode;
    const isRegister = mode === "register";
    els.tabLogin.classList.toggle("active", !isRegister);
    els.tabRegister.classList.toggle("active", isRegister);
    els.registerNameGroup.classList.toggle("hidden", !isRegister);
    els.authSubmitBtn.textContent = isRegister ? "Create Account" : "Sign In";
    els.authPassword.setAttribute("autocomplete", isRegister ? "new-password" : "current-password");
    setAlert(els.authError, "");
}

function openModal(modalEl) {
    modalEl.classList.remove("hidden");
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add("hidden");
}

async function handleAuthSubmit(event) {
    event.preventDefault();
    setAlert(els.authError, "");

    const email = els.authEmail.value.trim();
    const password = els.authPassword.value;
    const name = els.authName.value.trim();

    try {
        const endpoint = state.authMode === "register" ? "/api/auth/register" : "/api/auth/login";
        const payload = state.authMode === "register" ? { name, email, password } : { email, password };
        const result = await apiFetch(endpoint, {
            method: "POST",
            body: JSON.stringify(payload)
        });

        state.token = result.token;
        state.user = result.user;
        localStorage.setItem("taskflow_token", result.token);
        els.authForm.reset();
        await enterDashboard();
        showToast(state.authMode === "register" ? "Account created!" : "Welcome back!");
    } catch (err) {
        setAlert(els.authError, err.message);
    }
}

function logout(notify = true) {
    state.token = "";
    state.user = null;
    state.projects = [];
    state.tasks = [];
    state.assignedTasks = [];
    state.selectedProjectId = null;
    localStorage.removeItem("taskflow_token");
    els.appView.classList.add("hidden");
    els.authView.classList.remove("hidden");
    if (notify) {
        showToast("Signed out");
    }
}

async function enterDashboard() {
    if (!state.user) {
        state.user = await apiFetch("/api/auth/me");
    }
    els.userName.textContent = state.user.name;
    els.userAvatar.textContent = state.user.name.charAt(0).toUpperCase();
    els.userIdBadge.textContent = `User ID #${state.user.id}`;

    els.authView.classList.add("hidden");
    els.appView.classList.remove("hidden");
    await refreshWorkspace();
}

async function refreshWorkspace() {
    const [projects, assigned] = await Promise.all([
        apiFetch("/api/projects"),
        apiFetch("/api/tasks/assigned")
    ]);
    state.projects = projects;
    state.assignedTasks = assigned;
    els.assignedCountBadge.textContent = String(assigned.length);
    els.statProjects.textContent = String(projects.length);

    if (state.viewMode === "project") {
        const stillExists = projects.some(p => p.id === state.selectedProjectId);
        if (!stillExists) {
            state.selectedProjectId = projects.length > 0 ? projects[0].id : null;
        }
    }

    renderSidebar();
    await loadCurrentTasks();
}

function renderSidebar() {
    els.navAssignedBtn.classList.toggle("active", state.viewMode === "assigned");
    els.projectsList.innerHTML = "";

    if (state.projects.length === 0) {
        const emptyNote = document.createElement("p");
        emptyNote.style.fontSize = "0.84rem";
        emptyNote.style.color = "var(--text-muted)";
        emptyNote.textContent = "No projects created yet.";
        els.projectsList.appendChild(emptyNote);
        return;
    }

    state.projects.forEach(project => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `project-item${state.viewMode === "project" && state.selectedProjectId === project.id ? " active" : ""}`;

        const nameSpan = document.createElement("span");
        nameSpan.className = "project-item-name";
        nameSpan.textContent = project.name;

        const countSpan = document.createElement("span");
        countSpan.className = "pill-count";
        countSpan.textContent = String(project.taskCount);

        btn.appendChild(nameSpan);
        btn.appendChild(countSpan);
        btn.addEventListener("click", async () => {
            state.viewMode = "project";
            state.selectedProjectId = project.id;
            renderSidebar();
            await loadCurrentTasks();
        });
        els.projectsList.appendChild(btn);
    });
}

async function loadCurrentTasks() {
    if (state.viewMode === "assigned") {
        els.emptyProjectState.classList.add("hidden");
        els.boardSection.classList.remove("hidden");
        els.boardTitle.textContent = "Assigned to Me";
        els.boardDescription.textContent = "Tasks assigned to your account across all projects.";
        els.editProjectBtn.classList.add("hidden");
        els.deleteProjectBtn.classList.add("hidden");
        els.newTaskBtn.classList.add("hidden");
        els.filterBar.classList.add("hidden");

        state.tasks = await apiFetch("/api/tasks/assigned");
        els.assignedCountBadge.textContent = String(state.tasks.length);
        renderTasks();
        return;
    }

    const project = state.projects.find(p => p.id === state.selectedProjectId);
    if (!project) {
        els.boardSection.classList.add("hidden");
        els.emptyProjectState.classList.remove("hidden");
        updateTaskStats([]);
        return;
    }

    els.emptyProjectState.classList.add("hidden");
    els.boardSection.classList.remove("hidden");
    els.boardTitle.textContent = project.name;
    els.boardDescription.textContent = project.description || "No description provided.";
    els.editProjectBtn.classList.remove("hidden");
    els.deleteProjectBtn.classList.remove("hidden");
    els.newTaskBtn.classList.remove("hidden");
    els.filterBar.classList.remove("hidden");

    const params = new URLSearchParams();
    if (els.filterStatus.value) {
        params.set("status", els.filterStatus.value);
    }
    if (els.filterPriority.value) {
        params.set("priority", els.filterPriority.value);
    }
    const query = params.toString() ? `?${params.toString()}` : "";
    state.tasks = await apiFetch(`/api/projects/${project.id}/tasks${query}`);
    renderTasks();
}

function updateTaskStats(tasks) {
    els.statTodo.textContent = String(tasks.filter(t => t.status === "TODO").length);
    els.statProgress.textContent = String(tasks.filter(t => t.status === "IN_PROGRESS").length);
    els.statDone.textContent = String(tasks.filter(t => t.status === "DONE").length);
}

function renderTasks() {
    updateTaskStats(state.tasks);
    els.tasksContainer.innerHTML = "";

    if (state.tasks.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.style.gridColumn = "1 / -1";
        empty.innerHTML = `<h3>No tasks found</h3><p>${
            state.viewMode === "assigned"
                ? "Nothing is assigned to you yet."
                : "Create a task or clear active filters to see tasks here."
        }</p>`;
        els.tasksContainer.appendChild(empty);
        return;
    }

    state.tasks.forEach(task => {
        const card = document.createElement("article");
        card.className = "task-card";

        const priorityClass = `badge-${task.priority.toLowerCase()}`;
        const top = document.createElement("div");
        top.className = "task-card-top";
        top.innerHTML = `
            <span class="badge ${priorityClass}">${task.priority}</span>
            <span class="badge badge-project"></span>
        `;
        top.querySelector(".badge-project").textContent = task.projectName;

        const title = document.createElement("h3");
        title.className = "task-title";
        title.textContent = task.title;

        const desc = document.createElement("p");
        desc.className = "task-desc";
        desc.textContent = task.description || "No description";

        const meta = document.createElement("div");
        meta.className = "task-meta";
        const dueLabel = task.dueDate ? `Due: ${task.dueDate}` : "No due date";
        const assigneeLabel = task.assigneeName ? `Assignee: ${task.assigneeName} (#${task.assigneeId})` : "Unassigned";
        meta.textContent = `${dueLabel} • ${assigneeLabel}`;

        const footer = document.createElement("div");
        footer.className = "task-card-footer";

        const statusSelect = document.createElement("select");
        statusSelect.className = "status-select";
        ["TODO", "IN_PROGRESS", "DONE"].forEach(statusVal => {
            const opt = document.createElement("option");
            opt.value = statusVal;
            opt.textContent = statusVal.replace("_", " ");
            opt.selected = task.status === statusVal;
            statusSelect.appendChild(opt);
        });
        statusSelect.addEventListener("change", async () => {
            try {
                await apiFetch(`/api/tasks/${task.id}/status`, {
                    method: "PATCH",
                    body: JSON.stringify({ status: statusSelect.value })
                });
                showToast("Task status updated");
                await refreshWorkspace();
            } catch (err) {
                showToast(err.message, true);
                statusSelect.value = task.status;
            }
        });

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "btn btn-ghost btn-xs";
        editBtn.textContent = "Edit";
        editBtn.addEventListener("click", () => openTaskModal(task));

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "btn btn-danger-outline btn-xs";
        deleteBtn.textContent = "Delete";
        deleteBtn.addEventListener("click", () => deleteTask(task.id));

        actions.appendChild(editBtn);
        actions.appendChild(deleteBtn);
        footer.appendChild(statusSelect);
        footer.appendChild(actions);

        card.appendChild(top);
        card.appendChild(title);
        card.appendChild(desc);
        card.appendChild(meta);
        card.appendChild(footer);
        els.tasksContainer.appendChild(card);
    });
}

function openProjectModal(project = null) {
    state.editingProjectId = project ? project.id : null;
    els.projectModalTitle.textContent = project ? "Edit Project" : "New Project";
    els.projectNameInput.value = project ? project.name : "";
    els.projectDescInput.value = project?.description || "";
    setAlert(els.projectModalError, "");
    openModal(els.projectModal);
}

async function handleProjectSubmit(event) {
    event.preventDefault();
    setAlert(els.projectModalError, "");

    const payload = {
        name: els.projectNameInput.value.trim(),
        description: els.projectDescInput.value.trim()
    };

    try {
        if (state.editingProjectId) {
            await apiFetch(`/api/projects/${state.editingProjectId}`, {
                method: "PUT",
                body: JSON.stringify(payload)
            });
            showToast("Project updated");
        } else {
            const created = await apiFetch("/api/projects", {
                method: "POST",
                body: JSON.stringify(payload)
            });
            state.viewMode = "project";
            state.selectedProjectId = created.id;
            showToast("Project created");
        }
        closeModal("project-modal");
        await refreshWorkspace();
    } catch (err) {
        setAlert(els.projectModalError, err.message);
    }
}

async function deleteSelectedProject() {
    const project = state.projects.find(p => p.id === state.selectedProjectId);
    if (!project || !confirm(`Delete project "${project.name}" and all its tasks?`)) {
        return;
    }
    try {
        await apiFetch(`/api/projects/${project.id}`, { method: "DELETE" });
        state.selectedProjectId = null;
        showToast("Project deleted");
        await refreshWorkspace();
    } catch (err) {
        showToast(err.message, true);
    }
}

function openTaskModal(task = null) {
    state.editingTaskId = task ? task.id : null;
    els.taskModalTitle.textContent = task ? "Edit Task" : "New Task";
    els.taskTitleInput.value = task ? task.title : "";
    els.taskDescInput.value = task?.description || "";
    els.taskStatusInput.value = task ? task.status : "TODO";
    els.taskPriorityInput.value = task ? task.priority : "MEDIUM";
    els.taskDueInput.value = task?.dueDate || "";
    els.taskAssigneeInput.value = task?.assigneeId || "";
    setAlert(els.taskModalError, "");
    openModal(els.taskModal);
}

async function handleTaskSubmit(event) {
    event.preventDefault();
    setAlert(els.taskModalError, "");

    const assigneeRaw = els.taskAssigneeInput.value.trim();
    const payload = {
        title: els.taskTitleInput.value.trim(),
        description: els.taskDescInput.value.trim(),
        status: els.taskStatusInput.value,
        priority: els.taskPriorityInput.value,
        dueDate: els.taskDueInput.value || null,
        assigneeId: assigneeRaw ? Number(assigneeRaw) : null
    };

    try {
        if (state.editingTaskId) {
            await apiFetch(`/api/tasks/${state.editingTaskId}`, {
                method: "PUT",
                body: JSON.stringify(payload)
            });
            showToast("Task updated");
        } else {
            await apiFetch(`/api/projects/${state.selectedProjectId}/tasks`, {
                method: "POST",
                body: JSON.stringify(payload)
            });
            showToast("Task created");
        }
        closeModal("task-modal");
        await refreshWorkspace();
    } catch (err) {
        setAlert(els.taskModalError, err.message);
    }
}

async function deleteTask(taskId) {
    if (!confirm("Delete this task?")) {
        return;
    }
    try {
        await apiFetch(`/api/tasks/${taskId}`, { method: "DELETE" });
        showToast("Task deleted");
        await refreshWorkspace();
    } catch (err) {
        showToast(err.message, true);
    }
}

function bindEvents() {
    els.tabLogin.addEventListener("click", () => setAuthMode("login"));
    els.tabRegister.addEventListener("click", () => setAuthMode("register"));
    els.authForm.addEventListener("submit", handleAuthSubmit);
    els.logoutBtn.addEventListener("click", () => logout(true));

    els.navAssignedBtn.addEventListener("click", async () => {
        state.viewMode = "assigned";
        renderSidebar();
        await loadCurrentTasks();
    });

    document.getElementById("new-project-btn").addEventListener("click", () => openProjectModal());
    document.getElementById("empty-create-project-btn").addEventListener("click", () => openProjectModal());
    els.editProjectBtn.addEventListener("click", () => {
        const project = state.projects.find(p => p.id === state.selectedProjectId);
        if (project) openProjectModal(project);
    });
    els.deleteProjectBtn.addEventListener("click", deleteSelectedProject);
    els.newTaskBtn.addEventListener("click", () => openTaskModal());

    els.projectForm.addEventListener("submit", handleProjectSubmit);
    els.taskForm.addEventListener("submit", handleTaskSubmit);

    els.filterStatus.addEventListener("change", loadCurrentTasks);
    els.filterPriority.addEventListener("change", loadCurrentTasks);
    els.clearFiltersBtn.addEventListener("click", () => {
        els.filterStatus.value = "";
        els.filterPriority.value = "";
        loadCurrentTasks();
    });

    document.querySelectorAll("[data-close-modal]").forEach(btn => {
        btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });
}

async function init() {
    bindEvents();
    if (!state.token) {
        return;
    }
    try {
        await enterDashboard();
    } catch {
        logout(false);
    }
}

init();
