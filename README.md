# SEMS - Secure Examination Monitoring System

## Project Overview

SEMS (Secure Examination Monitoring System) is a web application designed to facilitate secure online examinations. It consists of a FastAPI backend for API services and a React frontend for the user interface. The system includes features for user authentication, quiz management, exam sessions, and live monitoring with violation detection.

## Features

*   **User Authentication**: Secure registration, login, and token refresh.
*   **Quiz Management**: Create, edit, and manage quizzes with various question types.
*   **Exam Sessions**: Conduct secure online exams with time limits and attempt controls.
*   **Live Monitoring**: Real-time monitoring of student activity during exams, including violation detection.
*   **Role-Based Access Control**: Separate functionalities for teachers and students.

## Technologies Used

### Backend (FastAPI)

*   **Framework**: FastAPI
*   **Database**: PostgreSQL (via SQLAlchemy and Alembic for migrations)
*   **Authentication**: JWT (JSON Web Tokens) with `python-jose` and `passlib`
*   **Dependency Management**: `pip` (requirements.txt)
*   **Logging**: `structlog`

### Frontend (React)

*   **Framework**: React.js
*   **State Management**: Zustand
*   **Routing**: React Router DOM
*   **Styling**: Tailwind CSS, PostCSS, Autoprefixer
*   **API Client**: Axios, React Query
*   **Build Tool**: Vite
*   **TypeScript**: For type-safe development

## Project Structure

```
sems/
├── .env.example
├── docker-compose.yml
├── backend/
│   ├── alembic/
│   │   ├── versions/
│   │   └── env.py
│   ├── alembic.ini
│   ├── app/
│   │   ├── api/
│   │   │   ├── v1/
│   │   │   │   ├── endpoints/
│   │   │   │   │   ├── auth.py
│   │   │   │   │   ├── exam.py
│   │   │   │   │   ├── health.py
│   │   │   │   │   ├── monitoring.py
│   │   │   │   │   ├── quiz.py
│   │   │   │   │   ├── seb.py
│   │   │   │   │   └── violation.py
│   │   │   │   └── deps.py
│   │   │   └── __init__.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   ├── exceptions.py
│   │   │   ├── logging.py
│   │   │   ├── randomization.py
│   │   │   └── security.py
│   │   ├── db/
│   │   │   ├── base_class.py
│   │   │   ├── base_model.py
│   │   │   ├── init_db.py
│   │   │   └── session.py
│   │   ├── middleware/
│   │   │   └── logging_middleware.py
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   ├── seb.py
│   │   │   ├── submission.py
│   │   │   ├── user.py
│   │   │   ├── variant.py
│   │   │   └── violation.py
│   │   ├── repositories/
│   │   │   └── base.py
│   │   ├── schemas/
│   │   │   ├── quiz.py
│   │   │   └── user.py
│   │   ├── services/
│   │   │   ├── auth.py
│   │   │   ├── base.py
│   │   │   ├── exam_session.py
│   │   │   └── variant.py
│   │   ├── websocket/
│   │   │   └── manager.py
│   │   └── main.py
│   └── Dockerfile
│   └── requirements.txt
└── frontend/
    ├── public/
    ├── src/
    │   ├── api/
    │   │   ├── auth.ts
    │   │   ├── client.ts
    │   │   ├── exam.ts
    │   │   ├── monitoring.ts
    │   │   ├── quiz.ts
    │   │   ├── seb.ts
    │   │   └── security.ts
    │   ├── components/
    │   │   ├── ProtectedRoute.tsx
    │   │   ├── QuestionEditor.tsx
    │   │   ├── SEBAccessDenied.tsx
    │   │   ├── SEBDetection.tsx
    │   │   ├── SEBProtectedExam.tsx
    │   │   ├── SEBSettingsPanel.tsx
    │   │   ├── ExamSecurity.tsx
    │   │   └── ViolationIndicator.tsx
    │   ├── hooks/
    │   │   └── useStudentMonitoring.ts
    │   ├── layouts/
    │   │   └── MainLayout.tsx
    │   ├── pages/
    │   │   ├── Dashboard.tsx
    │   │   ├── ExamInterface.tsx
    │   │   ├── ExamReview.tsx
    │   │   ├── ForgotPassword.tsx
    │   │   ├── LiveMonitoring.tsx
    │   │   ├── Login.tsx
    │   │   ├── Profile.tsx
    │   │   ├── QuizCreator.tsx
    │   │   ├── QuizDashboard.tsx
    │   │   ├── Register.tsx
    │   │   └── StudentExams.tsx
    │   ├── routes/
    │   │   └── main.tsx
    │   ├── store/
    │   │   ├── authStore.ts
    │   │   ├── examStore.ts
    │   │   ├── monitoringStore.ts
    │   │   └── quizStore.ts
    │   ├── App.tsx
    │   ├── index.css
    │   └── main.tsx
    ├── Dockerfile
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── tsconfig.json
    ├── tsconfig.node.json
    └── vite.config.ts
```

## Setup and Installation

To set up and run the SEMS project, follow these steps:

### Prerequisites

*   Docker and Docker Compose installed on your system.

### 1. Clone the Repository

```bash
git clone <repository_url>
cd sems
```

### 2. Environment Configuration

Copy the example environment file and update it with your settings:

```bash
cp .env.example .env
```

Edit the `.env` file to configure your PostgreSQL database, secret keys, and other settings. A minimal `.env` might look like this:

```dotenv
POSTGRES_USER=semsuser
POSTGRES_PASSWORD=semspassword
POSTGRES_DB=semsdb
SECRET_KEY=supersecretkeyforexams
```

### 3. Build and Run with Docker Compose

Navigate to the root directory of the project (where `docker-compose.yml` is located) and run:

```bash
docker-compose up --build
```

This command will:

*   Build the Docker images for the backend and frontend services.
*   Start a PostgreSQL database container.
*   Run the FastAPI backend on `http://localhost:8000`.
*   Run the React frontend on `http://localhost:5173`.

### 4. Database Migrations

Once the backend service is running, you need to apply database migrations. You can do this by executing commands inside the running backend container. First, find the container ID or name of your backend service (e.g., `sems-backend`):

```bash
docker ps
```

Then, execute the Alembic migrations:

```bash
docker exec -it sems-backend alembic upgrade head
```

## Usage

1.  **Access the Frontend**: Open your web browser and navigate to `http://localhost:5173`.
2.  **Register/Login**: Create a new user account or log in with existing credentials.
3.  **Teacher/Admin Features**: If logged in as a teacher/admin, you can create and manage quizzes, and monitor live exam sessions.
4.  **Student Features**: Students can view available exams and participate in them.

## Contributing

Contributions are welcome! Please follow standard GitHub flow: fork the repository, create a feature branch, and submit a pull request.

## License

This project is licensed under the MIT License. See the `LICENSE` file for details.
