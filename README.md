# LearnHub – Learning Management System (Capstone Project)

A simple full-stack LMS where **instructors** publish courses, **students** enrol, learn, submit assignments and take quizzes, and **admins** manage the platform.

## Tech stack
| Layer | Technology |
|---|---|
| Frontend | React 18 (Vite), React Router, Axios, plain CSS (responsive) |
| Backend | Node.js, Express 4 (REST API) |
| Database | MongoDB + Mongoose |
| Auth | JWT access token, bcrypt password hashing, role-based authorization |

## Features
- **Auth & roles:** register / login / logout, protected routes, 3 roles (admin, instructor, student), profile edit, change password. Roles enforced on the **backend** (middleware `protect` + `authorize` + ownership checks).
- **Catalogue:** search (title / description / instructor), category filter, pagination, course details with syllabus.
- **Instructor:** create / edit / delete course, add sections & lessons (video link, PDF link, text), publish / unpublish, view enrolled students with progress.
- **Enrolment:** students enrol (duplicates prevented), "My courses" dashboard.
- **Learning:** lesson player (YouTube embed / links / text), previous / next, mark complete, progress % and completion status (persisted in DB).
- **Assignments:** instructor creates with deadline & marks; student submits text/link (editable until graded); instructor grades with feedback.
- **Quizzes:** instructor builds MCQ quiz; student attempts, gets score, correct answers and attempt history.
- **Notifications:** new lesson / assignment / quiz, new enrolment, new submission, grade received, course completion.
- **Admin:** stats, activate/deactivate users and courses, delete courses.
- Validation on both frontend and backend, loading / empty states, delete confirmations, centralized error handling.

## Setup

### Prerequisites
Node.js 18+ and MongoDB (local, or a free MongoDB Atlas cluster).

### 1. Backend
```bash
cd server
npm install
# .env already exists with local defaults. Edit it if needed (see .env.example)
npm run seed     # creates demo users, courses, assignment, quiz  (clears old data!)
npm run dev      # or: npm start  -> http://localhost:5000
```

### 2. Frontend
```bash
cd client
npm install
npm run dev      # -> http://localhost:5173  (proxies /api to port 5000)
```

### Environment variables
| File | Name | Purpose |
|---|---|---|
| server/.env | `PORT` | API port (5000) |
| server/.env | `MONGO_URI` | MongoDB connection string |
| server/.env | `JWT_SECRET` | Secret used to sign tokens (use a long random value) |
| server/.env | `CLIENT_URL` | Allowed frontend origin for CORS |
| client/.env | `VITE_API_URL` | Backend URL, only for production deployment |

Never commit `.env` (it is in `.gitignore`).

## Demo credentials (after `npm run seed`)
| Role | Email | Password |
|---|---|---|
| Admin | admin@lms.com | admin123 |
| Instructor | instructor@lms.com | instructor123 |
| Student | student@lms.com | student123 |

## Suggested demo flow
1. Login as **instructor** → create a course → add section + lessons → Publish → add an assignment and a quiz.
2. Register/login as **student** → browse → enrol → open lessons → mark complete → submit assignment → attempt quiz.
3. Back as **instructor** → Assignments → Submissions → grade with feedback.
4. Student → Notifications & progress. 5. **Admin** → monitor users/courses, deactivate content.

## Folder structure
```
lms/
├── server/  config/ middleware/ models/ routes/ utils/ server.js seed.js
└── client/  src/ (components, pages, AuthContext.jsx, api.js, App.jsx)
```
(For simplicity, controller logic lives directly inside the route files.)

## Database models
| Model | Main fields |
|---|---|
| User | name, email (unique), passwordHash, role, bio, photo, active |
| Course | title, description, category, level, thumbnail, instructor→User, status (draft/published), active, **sections[ {title, lessons[ {title, type, resourceUrl, content} ]} ]** |
| Enrollment | student→User, course→Course, completedLessons[] (unique student+course) |
| Assignment | course, title, instructions, dueDate, marks |
| Submission | assignment, student, content, status, score, feedback (unique assignment+student) |
| Quiz | course, title, questions[ {text, options[], correctIndex} ] |
| QuizAttempt | quiz, student, answers[], score, total |
| Notification | user, message, read |

Sections and lessons are embedded inside Course to keep the project simple.

## API endpoints
Auth header: `Authorization: Bearer <token>`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | /api/auth/register | public | Register (student/instructor) |
| POST | /api/auth/login | public | Login |
| GET / PUT | /api/auth/me | user | Get / update profile |
| PUT | /api/auth/password | user | Change password |
| GET | /api/courses?search=&category=&page= | public | Catalogue |
| GET | /api/courses/mine | instructor | My courses |
| GET | /api/courses/:id | public* | Course details (*drafts: owner/admin) |
| GET | /api/courses/:id/learn | enrolled/owner/admin | Full course content |
| POST | /api/courses | instructor | Create course |
| PUT / DELETE | /api/courses/:id | owner/admin | Update (incl. publish) / delete |
| POST / DELETE | /api/courses/:id/sections[/:sid] | owner/admin | Add / remove section |
| POST / DELETE | /api/courses/:id/sections/:sid/lessons[/:lid] | owner/admin | Add / remove lesson |
| POST | /api/enrollments | student | Enrol `{courseId}` |
| GET | /api/enrollments/mine | student | My enrolments + progress |
| GET | /api/enrollments/status/:courseId | user | Enrolment status + completed lessons |
| GET | /api/enrollments/course/:courseId | owner/admin | Enrolled students |
| POST | /api/enrollments/:courseId/lessons/:lessonId/toggle | student | Mark lesson complete/incomplete |
| POST | /api/assignments | instructor | Create assignment |
| GET | /api/assignments/course/:courseId | enrolled/owner | List assignments (+ my submission) |
| DELETE | /api/assignments/:id | owner/admin | Delete |
| POST | /api/assignments/:id/submit | student | Submit / update work |
| GET | /api/assignments/:id/submissions | owner/admin | View submissions |
| PUT | /api/assignments/submissions/:sid/grade | owner/admin | Grade `{score, feedback}` |
| POST | /api/quizzes | instructor | Create quiz |
| GET | /api/quizzes/course/:courseId | enrolled/owner | List quizzes (answers hidden from students) |
| POST | /api/quizzes/:id/attempt | student | Submit attempt `{answers[]}` |
| DELETE | /api/quizzes/:id | owner/admin | Delete |
| GET / PUT | /api/notifications, /api/notifications/read-all | user | List / mark read |
| GET | /api/admin/stats, /users, /courses | admin | Reports |
| PUT | /api/admin/users/:id/toggle, /courses/:id/toggle | admin | Activate / deactivate |
| DELETE | /api/admin/courses/:id | admin | Delete course |

## Deployment (optional)
Frontend → Vercel/Netlify (set `VITE_API_URL`), backend → Render/Railway (set the server env vars), database → MongoDB Atlas.

## Notes
- Categories are free-text on each course (admin manages courses/users, not a separate category list).
- File uploads are handled via links (Drive/GitHub/YouTube) to keep the project simple.
