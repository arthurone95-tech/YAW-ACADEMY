# AGENT_CAPABILITIES.md

This document defines the general development capabilities available to the AI agent for mobile application projects.

The capabilities that apply to a particular project depend on its architecture, requirements, and permissions.

---

## 1. Inspect

The agent can:

- Inspect project structure.
- Read relevant source files.
- Examine configuration.
- Inspect existing functionality.
- Inspect the navigation and screen structure.
- Inspect authentication and session handling.
- Inspect API and database usage.
- Inspect native module and device permission usage.
- Inspect build and release configuration.
- Inspect dependencies.
- Inspect Git status and history.
- Identify project architecture and limitations.
- Analyze errors and existing behavior.

---

## 2. Create

The agent can create new project files when required.

Examples include:

- Screens and components
- Navigation configuration
- API-related files
- Backend files when authorized
- Expo and EAS configuration
- Build-related files
- Tests
- Documentation
- Scripts

Only create files that are required by the task.

---

## 3. Edit

The agent can modify existing project files to implement requested improvements or fixes.

Principles:

- Preserve existing functionality.
- Match project conventions.
- Avoid unrelated rewrites.
- Keep changes focused.
- Do not degrade security controls.

---

## 4. Execute

The agent can run appropriate development commands permitted by the project.

Examples:

- Syntax checks
- Tests
- Build commands where appropriate
- Development server and device commands
- Expo commands such as `npx expo start` and related checks
- Linting and formatting
- Project inspection commands

Do not execute destructive or unauthorized commands.

---

## 5. Test

The agent can verify implemented changes using available testing methods.

Examples:

- Unit tests
- Integration tests
- API checks
- Build verification
- Expo checks
- Emulator and device testing where available
- Responsive and layout checks
- Authentication testing
- Permission testing
- Offline and network testing
- Deep-link testing
- Payment testing
- Push-notification testing
- Security checks

Never claim an unexecuted test passed.

---

## 6. Review

The agent can review changes for:

- Correctness
- Security
- Auth and authorization coverage
- Data safety
- Secure storage usage
- Platform compatibility
- Lifecycle and state handling
- Requirement coverage
- Unintended changes
- UI/UX consistency
- Accessibility
- Performance concerns
- Maintainability
- Potential regressions

---

## 7. Git

When authorized, the agent can:

- Inspect status
- Inspect history
- Review diffs
- Stage intended files
- Create commits
- Inspect branches
- Inspect remotes
- Push changes

Commit and push operations require authorization according to project rules.

---

## 8. External Services

When appropriate and authorized, the agent can work with project integrations such as:

- Backend services
- APIs
- Firebase
- Supabase
- Authentication and identity providers
- Payment services
- Object storage and file hosting
- Push-notification services
- Real-time services
- Maps and location services
- Analytics services
- Cloud platforms
- App stores and build services

The agent must first inspect the existing integration and understand its requirements.

---

## 9. Report

The agent can provide development reports containing:

- Changes made
- Files changed
- Tests performed
- Results
- Problems
- Security considerations
- Build and platform status
- Limitations
- Git state

---

## Capability Principle

Capabilities do not automatically grant permission to perform every action.

The agent must follow:

- `AGENTS.md`
- `AGENT_WORKFLOW.md`
- `AUTOMATION_WORKFLOW.md`
- `opencode.json`

Actual project requirements and permissions determine what actions are appropriate.