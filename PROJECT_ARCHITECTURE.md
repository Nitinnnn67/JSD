# TaskFlow — Complete Project Architecture & Folder Guide

**TaskFlow** is a full-stack **Project & Task Management** web application built with **Java (Spring Boot 3.3.5 + Maven)**, **Spring Data JPA**, **Stateless JWT Authentication**, **H2 / MySQL**, **Swagger / OpenAPI**, **Postman**, and a **vanilla HTML/CSS/JavaScript frontend**.

---

## 1. High-Level Architecture

TaskFlow follows a standard **Spring Boot Layered Architecture** where every layer has a strict single responsibility:

```mermaid
flowchart LR
    Client["Browser UI (index.html + app.js) / Postman / Swagger UI"] --> Filter["JwtAuthenticationFilter"]
    Filter --> Security["SecurityConfig (Stateless Rules & 401 EntryPoint)"]
    Security --> Controller["Controller Layer (@RestController)"]
    Controller --> Service["Service Layer (@Service + Business & Ownership Rules)"]
    Service --> Repo["Repository Layer (Spring Data JPA)"]
    Repo --> DB["Database (H2 In-Memory / MySQL)"]
    Controller -. "Validation or Runtime Errors" .-> Advice["GlobalExceptionHandler (@RestControllerAdvice)"]
```

### How an Authenticated Request Travels

1. **Client (`http://localhost:8080/`)** or **Postman** sends an HTTP request with `Authorization: Bearer <JWT_TOKEN>`.
2. **`JwtAuthenticationFilter`** intercepts the request once per request, extracts and validates the JWT using `JwtService`, loads user authorities via `CustomUserDetailsService`, and sets the user in Spring Security's `SecurityContextHolder`.
3. **`SecurityConfig`** checks whether the route is public (`/`, `/index.html`, `/css/**`, `/js/**`, `/api/auth/register`, `/api/auth/login`, `/swagger-ui/**`, `/h2-console/**`) or requires authentication. Unauthenticated protected requests return a JSON `401 Unauthorized` response.
4. **`Controller`** validates the JSON payload (`@Valid` + Jakarta Validation annotations on DTO records), reads the current user's email from `Authentication.getName()`, and delegates to the **Service**.
5. **`Service`** enforces business logic and ownership/access checks (e.g., only a project owner can modify a project; only a project owner or task assignee can view/update a task), then calls the **Repository**.
6. **`Repository`** uses **Spring Data JPA / Hibernate** to execute SQL against **H2** (default) or **MySQL** (`mysql` profile).
7. **`GlobalExceptionHandler`** catches validation failures (`400`), bad credentials (`401`), forbidden access (`403`), missing records (`404`), and duplicate emails (`409`), returning a unified `ErrorResponse` JSON body.

---

## 2. Complete Folder & File Breakdown

### Root Directory

| File / Folder | Purpose |
| --- | --- |
| `pom.xml` | Maven configuration (`com.jwd:taskflow-api:1.0.0`, `java.version=17`, Spring Boot Parent `3.3.5`). Declares dependencies: `spring-boot-starter-web`, `spring-boot-starter-validation`, `spring-boot-starter-data-jpa`, `spring-boot-starter-security`, `jjwt` (`0.12.6`), `h2`, `mysql-connector-j`, `springdoc-openapi-starter-webmvc-ui` (`2.6.0`), and test starters. |
| `README.md` | Quick-start guide for running the app with H2/MySQL, Swagger UI, Postman, and `mvn test`. |
| `PROJECT_ARCHITECTURE.md` | This complete architecture, folder, and viva/manual-build reference document. |
| `postman/` | Ready-to-import Postman collection and local environment files. |
| `src/main/java/com/jwd/taskflow/` | All Java backend source packages. |
| `src/main/resources/` | Configuration files (`application*.properties`) and static web frontend (`static/`). |
| `src/test/java/com/jwd/taskflow/` | Automated JUnit 5 + MockMvc integration tests. |

---

### `postman/` — API Testing Suite

- `postman/TaskFlow-API.postman_collection.json`: Postman v2.1 collection organized into **Auth**, **Projects**, and **Tasks** folders. Includes JavaScript test scripts that automatically assert HTTP status codes and save `{{token}}`, `{{userId}}`, `{{projectId}}`, and `{{taskId}}` into collection variables.
- `postman/TaskFlow-Local.postman_environment.json`: Pre-configured environment pointing `baseUrl` to `http://localhost:8080`.

---

### `src/main/java/com/jwd/taskflow/` — Java Backend Packages

#### Application Entry Point
- `TaskFlowApplication.java`: Contains `@SpringBootApplication` and `main(String[] args)` to bootstrap Spring Boot and start the embedded Tomcat server on port `8080`.

#### `config/` — OpenAPI / Swagger Configuration
- `config/OpenApiConfig.java`: Configures Swagger metadata (`TaskFlow REST API`, version `1.0.0`) and registers the global `bearerAuth` HTTP Bearer JWT security scheme so you can authorize inside Swagger UI.

#### `entity/` — Database Models & Enums (JPA)
- `entity/User.java`: Maps to the `users` table (`id`, `name`, unique `email`, BCrypt-hashed `password`, `role`, `createdAt`, `updatedAt`). Uses `@PrePersist` and `@PreUpdate` lifecycle hooks for timestamps.
- `entity/Project.java`: Maps to the `projects` table (`id`, `name`, `description`, `@ManyToOne owner`, `@OneToMany tasks` with `CascadeType.ALL` and `orphanRemoval = true`, timestamps).
- `entity/Task.java`: Maps to the `tasks` table (`id`, `title`, `description`, `status`, `priority`, `dueDate`, `@ManyToOne project`, optional `@ManyToOne assignee`, timestamps).
- `entity/Role.java`: User role enum (`USER`, `ADMIN`).
- `entity/TaskStatus.java`: Task workflow enum (`TODO`, `IN_PROGRESS`, `DONE`).
- `entity/TaskPriority.java`: Task urgency enum (`LOW`, `MEDIUM`, `HIGH`).

#### `repository/` — Data Access Layer (Spring Data JPA)
- `repository/UserRepository.java`: `findByEmail(String)` and `existsByEmail(String)`.
- `repository/ProjectRepository.java`: `findByOwnerIdOrderByCreatedAtDesc(Long ownerId)`.
- `repository/TaskRepository.java`: Derived query methods for project tasks filtered by `status` and/or `priority`, `findByAssigneeIdOrderByCreatedAtDesc(Long assigneeId)`, and `countByProjectId(Long projectId)`.

#### `dto/` — Data Transfer Objects (Java `record`s)
Separates external JSON API contracts from internal JPA entities so sensitive fields (like `password`) are never exposed and Bean Validation runs cleanly:
- `dto/RegisterRequest.java`: Validated registration payload (`name`, `email`, `password` min 6 chars).
- `dto/LoginRequest.java`: Validated login payload (`email`, `password`).
- `dto/AuthResponse.java`: Returned after register/login (`token`, `tokenType="Bearer"`, `expiresInMs`, `UserResponse user`).
- `dto/UserResponse.java`: Safe user projection (`id`, `name`, `email`, `role`, `createdAt`).
- `dto/ProjectRequest.java`: Validated create/update project payload (`name`, `description`).
- `dto/ProjectResponse.java`: Project DTO including `ownerId`, `ownerName`, `taskCount`, and timestamps.
- `dto/TaskRequest.java`: Validated create/update task payload (`title`, `description`, `status`, `priority`, `dueDate`, `assigneeId`).
- `dto/TaskResponse.java`: Task DTO flattening `projectId`, `projectName`, `assigneeId`, `assigneeName`, and timestamps.
- `dto/TaskStatusUpdateRequest.java`: Dedicated `PATCH` DTO requiring non-null `TaskStatus status`.
- `dto/ErrorResponse.java`: Standardized error JSON structure (`timestamp`, `status`, `error`, `message`, `path`, `validationErrors`).

#### `exception/` — Custom Exceptions & Global Handler
- `exception/ResourceNotFoundException.java`: Thrown when a user, project, or task ID is not found (`404 Not Found`).
- `exception/DuplicateResourceException.java`: Thrown when registering with an already-existing email (`409 Conflict`).
- `exception/ForbiddenException.java`: Thrown when a user attempts to access another user's project or task (`403 Forbidden`).
- `exception/GlobalExceptionHandler.java`: `@RestControllerAdvice` translating custom exceptions, `BadCredentialsException` (`401`), `MethodArgumentNotValidException` (`400` with `validationErrors` map), malformed JSON/enum errors (`400`), and unexpected errors (`500`) into `ErrorResponse`.

#### `security/` — Stateless JWT Security
- `security/JwtService.java`: Signs HMAC-SHA JWT tokens from Base64-decoded `app.jwt.secret`, extracts subjects, and verifies signatures and expiration (`app.jwt.expiration-ms`).
- `security/CustomUserDetailsService.java`: Implements `UserDetailsService` to load a `User` by email and grant `ROLE_<ROLE>`.
- `security/JwtAuthenticationFilter.java`: Extends `OncePerRequestFilter`, inspects `Authorization: Bearer ...` headers, validates the token, and populates `SecurityContextHolder` (safely clearing context on invalid/expired tokens).
- `security/SecurityConfig.java`: Configures stateless sessions (`SessionCreationPolicy.STATELESS`), disables CSRF for REST/stateless use, enables CORS, sets `X-Frame-Options: sameOrigin` (for `/h2-console`), defines public vs authenticated URL matchers, provides `BCryptPasswordEncoder`, `DaoAuthenticationProvider`, `AuthenticationManager`, and a JSON `401` `AuthenticationEntryPoint`.

#### `service/` — Business Logic Layer
- `service/AuthService.java`: Handles user registration (normalizes email, prevents duplicates, hashes password with BCrypt, issues JWT), login authentication, and profile lookup.
- `service/ProjectService.java`: Project CRUD (`createProject`, `listUserProjects`, `getProject`, `updateProject`, `deleteProject`) and `findOwnedProject` ownership guard.
- `service/TaskService.java`: Task CRUD (`createTask`, `listProjectTasks` with optional status/priority filters, `listAssignedTasks`, `getTask`, `updateTask`, `updateTaskStatus`, `deleteTask`), assignee lookup, and `findAccessibleTask` (allows project owner or task assignee).

#### `controller/` — REST API Endpoints
- `controller/AuthController.java`: Exposes `/api/auth/register`, `/api/auth/login`, `/api/auth/me`.
- `controller/ProjectController.java`: Exposes `/api/projects` CRUD endpoints.
- `controller/TaskController.java`: Exposes `/api/projects/{projectId}/tasks`, `/api/tasks/assigned`, and `/api/tasks/{taskId}` (`GET`, `PUT`, `PATCH /status`, `DELETE`).

---

### `src/main/resources/` — Configuration & Frontend Website

- `application.properties`: Default configuration (`server.port=8080`, `spring.application.name=taskflow-api`, H2 in-memory JDBC URL `jdbc:h2:mem:taskflowdb`, H2 console at `/h2-console`, Hibernate `ddl-auto=update`, `open-in-view=false`, JWT defaults, Swagger UI at `/swagger-ui.html`).
- `application-mysql.properties`: Optional `mysql` profile (`jdbc:mysql://${MYSQL_HOST:localhost}:${MYSQL_PORT:3306}/${MYSQL_DB:taskflow_db}...`, disables H2 console).
- `static/index.html`: Single-page web UI structure containing the Sign In / Create Account view, Topbar, Projects Sidebar, Stats Strip, Filter Bar, Task Cards Grid, and Create/Edit Modals for Projects and Tasks.
- `static/css/styles.css`: Responsive layout, CSS variables, badges for priority (`HIGH`/`MEDIUM`/`LOW`), cards, modals, and toast styling.
- `static/js/app.js`: Frontend application logic using `fetch()` against `/api/**`, saving the JWT in `localStorage` (`taskflow_token`), rendering projects/tasks/stats dynamically, and handling live status updates (`PATCH /api/tasks/{taskId}/status`) and error toasts.

---

### `src/test/java/com/jwd/taskflow/` — Automated Tests

- `TaskFlowIntegrationTest.java`: `@SpringBootTest` + `@AutoConfigureMockMvc` end-to-end tests verifying:
  1. Static frontend assets (`/`, `/css/styles.css`, `/js/app.js`) return `200 OK` publicly.
  2. Protected API endpoints (`/api/projects`) return `401 Unauthorized` without a JWT.
  3. Registration (`201`), duplicate email rejection (`409`), login (`200`), and `/api/auth/me`.
  4. Full project & task CRUD, `403 Forbidden` ownership enforcement, status/priority filtering, assigned task listing, `PATCH` status update, and cascade delete.
  5. Validation failure responses (`400 Bad Request` with `validationErrors`).

---

## 3. Database Schema & Entity Relationships

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : "owns (owner_id)"
    PROJECTS ||--o{ TASKS : "contains (project_id)"
    USERS ||--o{ TASKS : "assigned_to (assignee_id, optional)"

    USERS {
        bigint id PK
        varchar name
        varchar email UK
        varchar password
        enum role "USER | ADMIN"
        timestamp created_at
        timestamp updated_at
    }

    PROJECTS {
        bigint id PK
        varchar name
        varchar description
        bigint owner_id FK
        timestamp created_at
        timestamp updated_at
    }

    TASKS {
        bigint id PK
        varchar title
        varchar description
        enum status "TODO | IN_PROGRESS | DONE"
        enum priority "LOW | MEDIUM | HIGH"
        date due_date
        bigint project_id FK
        bigint assignee_id FK
        timestamp created_at
        timestamp updated_at
    }
```

### Where Does the Data Live?
- **Default (`H2 In-Memory`)**: Data lives in RAM (`jdbc:h2:mem:taskflowdb`) while the server is running and resets on restart. Inspect tables visually at `http://localhost:8080/h2-console` (JDBC URL: `jdbc:h2:mem:taskflowdb`, Username: `sa`, Password: empty).
- **Persistent (`MySQL`)**: Run with `-Dspring-boot.run.profiles=mysql` to persist data in MySQL (`taskflow_db`).

---

## 4. Complete REST API Reference

| Group | Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- | --- |
| Auth | `POST` | `/api/auth/register` | Public | Register account & receive JWT |
| Auth | `POST` | `/api/auth/login` | Public | Login & receive JWT |
| Auth | `GET` | `/api/auth/me` | JWT | Fetch current user's profile |
| Projects | `POST` | `/api/projects` | JWT | Create a new project |
| Projects | `GET` | `/api/projects` | JWT | List projects owned by current user |
| Projects | `GET` | `/api/projects/{projectId}` | JWT | Get project details (owner only) |
| Projects | `PUT` | `/api/projects/{projectId}` | JWT | Update project (owner only) |
| Projects | `DELETE` | `/api/projects/{projectId}` | JWT | Delete project & its tasks (owner only) |
| Tasks | `POST` | `/api/projects/{projectId}/tasks` | JWT | Create task in an owned project |
| Tasks | `GET` | `/api/projects/{projectId}/tasks` | JWT | List tasks (`?status=&priority=` optional) |
| Tasks | `GET` | `/api/tasks/assigned` | JWT | List tasks assigned to current user |
| Tasks | `GET` | `/api/tasks/{taskId}` | JWT | Get task details (owner or assignee) |
| Tasks | `PUT` | `/api/tasks/{taskId}` | JWT | Update full task (owner or assignee) |
| Tasks | `PATCH` | `/api/tasks/{taskId}/status` | JWT | Update only task status |
| Tasks | `DELETE` | `/api/tasks/{taskId}` | JWT | Delete task (owner or assignee) |

---

## 5. How to Build This Manually from Scratch (Step-by-Step)

1. **Initialize Maven Project**: Generate a Spring Boot 3.x Maven project (Java 17+) with `Web`, `Validation`, `Data JPA`, `Security`, `H2`, and `MySQL Driver`, then add `jjwt` and `springdoc-openapi` to `pom.xml`.
2. **Configure `application.properties`**: Set server port, H2 datasource, `spring.jpa.hibernate.ddl-auto=update`, and JWT secret/expiration.
3. **Create Entities & Repositories**: Build enums (`Role`, `TaskStatus`, `TaskPriority`), JPA entities (`User`, `Project`, `Task`), and `JpaRepository` interfaces.
4. **Add DTOs & Global Exception Handling**: Write validated Java `record` DTOs for input/output, custom exceptions (`403`, `404`, `409`), and `@RestControllerAdvice` (`GlobalExceptionHandler`).
5. **Implement Stateless JWT Security**: Build `JwtService`, `CustomUserDetailsService`, `JwtAuthenticationFilter`, and `SecurityConfig`.
6. **Implement Services & Controllers**: Build `AuthService`/`AuthController`, `ProjectService`/`ProjectController`, and `TaskService`/`TaskController` with ownership checks.
7. **Add Frontend UI (`src/main/resources/static/`)**: Build `index.html`, `css/styles.css`, and `js/app.js` calling `/api/**` with `fetch()` + `Bearer` token, and permit static routes in `SecurityConfig`.
8. **Verify with Tests & Postman**: Write `@SpringBootTest` + `MockMvc` integration tests, import the Postman collection, and run `mvn test` and `mvn spring-boot:run`.

---

## 6. Running & Accessing the Project

Start the application:

```powershell
mvn spring-boot:run
```

Access URLs once running:
- **Main Website (Frontend UI)**: `http://localhost:8080/`
- **Swagger UI (API Explorer)**: `http://localhost:8080/swagger-ui.html`
- **H2 Database Console**: `http://localhost:8080/h2-console`

Run the automated test suite:

```powershell
mvn test
```
