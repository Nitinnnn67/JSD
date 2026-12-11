# TaskFlow API

A Java 17 + Spring Boot 3.3.5 + Maven REST API for **Project & Task Management** with stateless JWT authentication, Spring Data JPA, Jakarta Bean Validation, Swagger/OpenAPI UI, H2 (zero-setup default), MySQL profile support, JUnit/MockMvc integration tests, and a ready-to-import Postman collection.

## Tech Stack

- **Java**: 17
- **Framework**: Spring Boot 3.3.5 (Web, Validation, Data JPA, Security)
- **Authentication**: Stateless JWT (`io.jsonwebtoken:jjwt` 0.12.6) + BCrypt password hashing
- **Database**: H2 in-memory (default) & MySQL (`mysql` Spring profile)
- **API Docs**: Springdoc OpenAPI / Swagger UI (`2.6.0`)
- **Build & Test**: Maven, JUnit 5, Spring MockMvc, Spring Security Test

## Project Structure

```text
├── pom.xml
├── postman/
│   ├── TaskFlow-API.postman_collection.json
│   └── TaskFlow-Local.postman_environment.json
└── src/
    ├── main/
    │   ├── java/com/jwd/taskflow/
    │   │   ├── TaskFlowApplication.java
    │   │   ├── config/OpenApiConfig.java
    │   │   ├── controller/
    │   │   │   ├── AuthController.java
    │   │   │   ├── ProjectController.java
    │   │   │   └── TaskController.java
    │   │   ├── dto/
    │   │   ├── entity/
    │   │   ├── exception/
    │   │   ├── repository/
    │   │   ├── security/
    │   │   └── service/
    │   └── resources/
    │       ├── application.properties
    │       └── application-mysql.properties
    └── test/
        └── java/com/jwd/taskflow/
```

## Getting Started

### 1. Run with H2 (Default, Zero Setup)

```bash
mvn spring-boot:run
```

The server starts on `http://localhost:8080`.

- **Web App (Frontend UI)**: `http://localhost:8080/`
- **Swagger UI**: `http://localhost:8080/swagger-ui.html`
- **H2 Console**: `http://localhost:8080/h2-console`
  - JDBC URL: `jdbc:h2:mem:taskflowdb`
  - Username: `sa`
  - Password: *(blank)*

### 2. Run with MySQL

Ensure MySQL is running, then start with the `mysql` profile:

```bash
mvn spring-boot:run -Dspring-boot.run.profiles=mysql
```

Default MySQL environment variables (override as needed):
- `MYSQL_HOST` (`localhost`)
- `MYSQL_PORT` (`3306`)
- `MYSQL_DB` (`taskflow_db`)
- `MYSQL_USER` (`root`)
- `MYSQL_PASSWORD` (`root`)

### 3. Run Tests

```bash
mvn test
```

## API Endpoints

### Authentication (`/api/auth`)
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user and return JWT |
| `POST` | `/api/auth/login` | Public | Login with email/password and return JWT |
| `GET` | `/api/auth/me` | Bearer JWT | Get current authenticated user's profile |

### Projects (`/api/projects`)
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/projects` | Bearer JWT | Create a project |
| `GET` | `/api/projects` | Bearer JWT | List projects owned by current user |
| `GET` | `/api/projects/{projectId}` | Bearer JWT | Get a specific owned project |
| `PUT` | `/api/projects/{projectId}` | Bearer JWT | Update an owned project |
| `DELETE` | `/api/projects/{projectId}` | Bearer JWT | Delete an owned project and its tasks |

### Tasks (`/api/projects/{projectId}/tasks` & `/api/tasks`)
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/projects/{projectId}/tasks` | Bearer JWT | Create a task inside an owned project |
| `GET` | `/api/projects/{projectId}/tasks` | Bearer JWT | List tasks in a project (`?status=TODO&priority=HIGH` optional) |
| `GET` | `/api/tasks/assigned` | Bearer JWT | List tasks assigned to current user |
| `GET` | `/api/tasks/{taskId}` | Bearer JWT | Get task by ID (owner or assignee) |
| `PUT` | `/api/tasks/{taskId}` | Bearer JWT | Update a task (owner or assignee) |
| `PATCH` | `/api/tasks/{taskId}/status` | Bearer JWT | Update task status (`TODO`, `IN_PROGRESS`, `DONE`) |
| `DELETE` | `/api/tasks/{taskId}` | Bearer JWT | Delete a task (owner or assignee) |

## Using Postman

1. Open Postman and click **Import**.
2. Import both files from the `postman/` folder:
   - `postman/TaskFlow-API.postman_collection.json`
   - `postman/TaskFlow-Local.postman_environment.json`
3. Select the **TaskFlow Local (localhost:8080)** environment in the top-right corner.
4. Run **Auth -> Register User** (or **Login User**). A test script automatically stores the returned JWT in `{{token}}` and your user ID in `{{userId}}`.
5. Run **Projects -> Create Project** and **Tasks -> Create Task in Project** — `{{projectId}}` and `{{taskId}}` are captured automatically for all subsequent requests.
