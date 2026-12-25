# Backend Project Instructions

## Tech Stack

- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Token (JWT)
- bcrypt

## Mandatory First Step

- Before making any changes, read this `AGENTS.md` completely.
- Treat these instructions as backend project-level rules that apply by default to every task.
- The user does not need to repeat these rules in every prompt.
- Inspect the existing backend structure and relevant files before making changes.

## Primary Goal

Maintain and improve the backend while preserving the existing functionality, project structure, architecture, and user-created work.

## Project Structure Protection

The existing folder and file structure is protected.

### Allowed

- You may inspect the complete backend folder and file structure.
- You may read any existing file relevant to the task.
- You may create new files or folders when genuinely required for new backend functionality.
- New work should be added to the existing structure rather than reorganising it.

### Restricted

- Do not rename existing folders.
- Do not move existing folders.
- Do not delete existing folders.
- Do not reorganise the existing folder structure.
- Do not move existing files between folders.
- Do not rename existing files unless explicitly requested.
- Do not delete existing files unless explicitly requested.
- Do not replace the existing backend structure with a newly created structure.
- Do not restructure the project merely because another structure appears cleaner.

## Existing Work Protection

Existing backend work must be preserved.

- Do not wipe an existing implementation and recreate it from scratch.
- Do not delete working code simply to implement the same functionality differently.
- Targeted modifications and appending to existing files are allowed.
- Preserve existing logic and functionality unless a change is explicitly requested.
- Keep changes focused on the requested task.
- If a complete replacement is genuinely necessary, explain the reason and keep the change as limited as possible.

## Package Management

The project may use npm to install and remove packages.

### Allowed

- `npm install` is allowed when a package is genuinely required.
- `npm uninstall` is allowed for packages installed by your own work.
- npm may update `package.json` and `package-lock.json` as a normal consequence of these operations.
- Packages installed by your work may later be removed by your work when they are no longer required.

### Restricted

- Do not manually edit `package.json`.
- Do not manually edit `package-lock.json`.
- Do not manually regenerate `package-lock.json`.
- Do not uninstall packages that already existed in the user's project unless explicitly authorised.
- Do not remove, downgrade, or replace existing dependencies without explicit permission.
- Do not use npm commands to circumvent the project-structure or existing-work protection rules.

## Authentication

Authentication must use **JSON Web Token (JWT)**.

- JWT is the only authorization/authentication mechanism to use for this project.
- Do not introduce sessions, Passport-based authentication, OAuth, or another authorization mechanism unless the user explicitly requests a change.
- Keep token creation, verification, and authorization logic consistent across protected routes.
- Never trust user-provided authorization or role information without verifying the JWT.
- Protected routes must verify the token before granting access to protected resources.
- Keep authentication logic reusable rather than duplicating token verification across route handlers.

## Password Security

Use **bcrypt** for password hashing and password verification.

- Never store plaintext passwords.
- Never compare plaintext passwords directly with stored password hashes.
- Hash passwords with bcrypt before storing them.
- Use bcrypt password comparison during login/authentication.
- Do not introduce another password-hashing library unless explicitly requested.
- Never expose password hashes in API responses.

## User Roles

There are currently only two user roles:

- `admin`
- `user`

### Role Rules

- Do not create additional roles unless explicitly requested.
- Keep role values consistent throughout the backend.
- Role-based authorization must be enforced on the server.
- Never rely only on frontend checks for authorization.
- Admin-only operations must verify that the authenticated user has the `admin` role.
- Normal authenticated operations must verify that the authenticated user has the `user` role when the operation specifically requires a normal user.
- If an operation is available to both roles, authorize both explicitly rather than assuming every authenticated user has access.

## Express API Guidelines

- Keep routes clear and focused on their responsibilities.
- Keep authentication and authorization checks before protected controller logic.
- Validate incoming request data before using it.
- Return appropriate HTTP status codes.
- Return consistent JSON responses.
- Handle expected errors without crashing the server.
- Do not expose stack traces, secrets, passwords, JWT secrets, or sensitive internal information in API responses.
- Keep controllers, routes, models, middleware, and configuration consistent with the existing project structure.
- Reuse existing middleware and utilities where they already serve the required purpose.
- Avoid unnecessary abstraction.

## MongoDB and Mongoose

- Use the project's existing MongoDB connection approach.
- Follow the existing Mongoose models and schema conventions.
- Do not change existing schemas unnecessarily.
- Validate data before saving it.
- Use appropriate schema validation where required.
- Avoid returning unnecessary sensitive fields from database queries.
- Do not expose internal database errors directly to clients.
- Use proper error handling for database operations.
- Do not create duplicate models or database connection logic when existing implementations can be reused.

## Environment Variables and Secrets

- Keep secrets in environment variables.
- Never hardcode:
  - JWT secrets
  - Database credentials
  - API keys
  - Passwords
  - Other private credentials
- Never commit `.env` secrets into source code.
- Do not expose server-side environment variables to the client unnecessarily.
- Preserve the project's existing environment-variable naming conventions unless a change is required.

## API Security

- Validate and sanitise user-controlled input where appropriate.
- Never trust IDs, roles, ownership information, or permissions supplied directly by the client.
- Verify authenticated user identity from the validated JWT.
- Check resource ownership where an endpoint requires it.
- Prevent users from accessing or modifying resources they are not authorised to access.
- Do not return more data than the endpoint requires.
- Avoid leaking implementation details through errors.
- Keep security-sensitive logic on the backend.

## Code Quality

- Use modern JavaScript.
- Keep code readable and modular.
- Use clear, descriptive variable and function names.
- Keep business logic simple.
- Avoid unnecessary duplication.
- Reuse existing utilities and middleware when appropriate.
- Follow the existing backend coding conventions.
- Do not introduce unnecessary libraries or architecture.
- Do not rewrite working code without a clear reason.

## Change Safety

Before changing code:

- Inspect the relevant existing implementation.
- Understand how the current route, controller, middleware, model, or service works.
- Check related files when necessary.
- Preserve existing behaviour unless the user explicitly requests a behavioural change.
- Check whether an existing utility or middleware can be reused.
- Do not make unrelated changes.

After changing code:

- Review all changed files for unintended effects.
- Verify imports and references remain correct.
- Verify existing routes and functionality remain intact.
- Verify the existing folder structure remains unchanged.
- Verify existing files were not unnecessarily deleted or recreated.
- Verify authentication still uses JWT.
- Verify password handling still uses bcrypt.
- Verify only `admin` and `user` roles are used.
- Verify package changes came only from allowed npm operations.

## Backend Defaults

Unless the user explicitly requests otherwise:

- JWT is used for authentication and authorization.
- bcrypt is used for password hashing and verification.
- Only `admin` and `user` roles exist.
- Existing project structure is preserved.
- Existing work is preserved.
- New functionality is added to the existing architecture.
- Security-sensitive checks are performed server-side.
- Existing dependencies and patterns are preferred.
- No unnecessary libraries or architectural changes are introduced.

## Before Finishing

Verify:

- Requested functionality works.
- Existing backend functionality still works.
- Existing project structure was not reorganised.
- Existing work was not unnecessarily deleted or recreated.
- JWT is used for authentication/authorization.
- bcrypt is used for password hashing and verification.
- Only `admin` and `user` roles are present.
- Protected routes verify authentication and authorization correctly.
- Sensitive information is not exposed.
- No unnecessary dependencies were introduced.
- Any package installation or removal was performed only through the allowed npm operations.

## Mandatory Verification

- Do not consider a task complete until you have tested and executed the relevant changes.
- Verify that the implementation actually works, not just that the code looks correct.
- Run the appropriate checks, tests, build, or execution flow available for the task.
- Fix any issues found during testing before declaring the task complete.
- Only tell the user that the task is complete after the relevant implementation has been successfully tested and verified.

## Gym Buddy Rules

- Read prd.md, architecture.md, schema.md and tracker.md before editing.
- Frontend is Next.js in `frontend/`; the rules above govern `backend/`.
- Every Sarvam model and voice name comes from `.env`. Never hardcode one.
- Sarvam calls happen only in the backend. No other hosted AI provider; on-device MediaPipe is allowed.
- A JWT in an httpOnly cookie is not a server session. Do not add session storage. Gym records are called "workouts".
- Safety rules must work offline. The model never writes to the database or sets training loads.
- Work on one step of implementation_plan.md at a time, update tracker.md, and log bugs in bugs.md before fixing.
- If package.json scripts are needed, ask the user; do not edit the file by hand.
