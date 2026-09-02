# YAW Academy Portal — Firestore Data Schema

## Collections

### `users/{uid}`
Login / role record. One per Firebase Auth user.

| Field | Type | Notes |
|---|---|---|
| `name` / `fullName` | string | Display name |
| `email` | string | Login email |
| `role` | string | `admin`, `teacher`, or `student` (set at creation, not editable afterward) |
| `phone` | string | Optional contact |
| `photoURL` | string | Optional |
| `studentId` / `teacherId` | string | Optional link to the matching `students`/`teachers` doc |

Rules: self-service updates limited to `name`, `phone`, `photoURL`. Role changes
are admin-only.

### `students/{id}`
Student record. `id` is the student's Auth UID.

| Field | Type | Notes |
|---|---|---|
| `firstName`, `lastName` | string | |
| `fullName` | string | Convenience display name |
| `email` | string | |
| `class` | string | Canonical class key (see `js/school-data.js`) |
| `dateOfBirth`, `gender` | string | |
| `parentPhone`, `address` | string | |
| `isActive` | boolean | `false` = deactivated (blocked login, excluded from rosters; records kept) |
| `deactivatedAt` | timestamp | Set on soft deactivation; removed on reactivation |
| `studentId` | string | Displayed student ID |

Rules: admins read/write all; a teacher reads students in their assigned classes;
a student reads/updates their own safe profile fields. No deletes.

### `teachers/{id}`
Teacher record. `id` is the teacher's Auth UID. Readable by any signed-in user
(for contact display).

| Field | Type | Notes |
|---|---|---|
| `fullName` | string | |
| `email` | string | |
| `phone`, `qualification` | string | |
| `subjects` | array/string | |
| `assignedClasses` | array of string | Canonical class keys the teacher can enter results for |
| `isActive` | boolean | Deactivation flag |
| `deactivatedAt` | timestamp | |

### `announcements/{id}`
| Field | Type | Notes |
|---|---|---|
| `title`, `message` | string | |
| `audience` | string | `public`, `student`, `teacher` |
| `category` | string | |
| `author` | string | Display name |
| `authorId` | string | UID |
| `createdAt`, `updatedAt` | timestamp | |

Rules: read is signed-in roles only (confirmed: announcements are NOT
unauthenticated). Create by admin/teacher; update/delete admin-only. The public
`news.html` and homepage show only `audience === 'public'` items.

### `results/{id}`
| Field | Type | Notes |
|---|---|---|
| `studentId` | string | Auth UID of the student |
| `class` | string | Class the result belongs to |
| `term`, `academicYear` | string | |
| `subjects` | array | Each: `{ name, classWork, exam, total, grade, remarks }` |
| `conduct`, `attitude`, `interest`, `attendance`, `totalDays` | string | Behavior fields |
| `teacherRemarks`, `headTeacherRemarks` | string | |
| `average`, `position`, `totalStudents` | number | Position computed per class/academic year |
| `createdBy` | string | UID of the teacher/admin who created it |

Rules: admins read/write all; a student reads their own; a teacher reads/writes
results they created or for students in their assigned classes. No deletes.

### `applications/{id}`
Public application submissions (persisted per Confirmation 4).

| Field | Type | Notes |
|---|---|---|
| applicant fields | string | Student/parent info as collected by `apply.html` |
| `createdAt` | timestamp | |

Rules: anyone may create; only admins read/update/delete.

## Canonical school data
Class lists, promotion flow, subject lists per level, and grading-remarks scales
are defined **once** in `js/school-data.js` (`classLevels`, `CLASS_ORDER`,
`promotionFlow`, `getSubjectsForClass`, `getRemarksForScore`, etc.). Do not
redefine them in other files.
