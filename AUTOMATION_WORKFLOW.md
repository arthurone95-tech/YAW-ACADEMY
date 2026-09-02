# AUTOMATION_WORKFLOW.md

## Mobile Application Automation & Decision Rules

This document defines how the AI agent should decide what it may do autonomously and what requires confirmation.

A mobile application may involve device capabilities, secure storage, backend services, APIs, authentication, databases, payments, push notifications, or deployment infrastructure.

---

# 1. SAFE AUTONOMOUS ACTIONS

The agent may normally perform routine development actions when they are within project scope.

Examples:

- Inspect files
- Read source code
- Create normal project files
- Edit relevant project files
- Run safe development commands
- Run tests
- Run builds when appropriate
- Review changes
- Inspect Git status
- Inspect Git history
- Analyze errors
- Prepare plans
- Prepare reports
- Fix ordinary development errors
- Improve UI/UX within the requested scope

---

# 2. CONFIRMATION REQUIRED

Ask for confirmation before:

- Deleting important files
- Removing major functionality
- Making destructive changes
- Changing production systems
- Changing database schemas
- Deleting database data
- Making major dependency changes
- Adding unnecessary native modules
- Changing external services
- Changing authentication architecture
- Changing authorization rules
- Changing payment configuration
- Releasing or deploying
- Submitting to app stores
- Creating commits
- Pushing to remote repositories
- Force-pushing
- Performing irreversible actions

---

# 3. SECRETS

Never:

- Expose secrets
- Print API keys unnecessarily
- Commit secrets
- Place private credentials in source code
- Embed backend secrets into the mobile build
- Send secrets to external services without authorization
- Read `.env` files unnecessarily

Understand that values embedded into a mobile build may be extractable.

Keep secrets that require true secrecy on the backend and mediate access through it.

For public client API keys, rely on provider-side restrictions.

Use the project's approved environment-variable mechanism.

---

# 4. AUTHENTICATION AND AUTHORIZATION

If the application uses authentication or authorization:

- Inspect the existing implementation first.
- Preserve session and token security.
- Respect secure storage practices.
- Verify access on the server side.
- Do not introduce new auth flows unless required.
- Do not weaken existing controls.

---

# 5. DEVICE PERMISSIONS AND NATIVE FEATURES

If the application uses device permissions or native features:

- Inspect the existing usage first.
- Do not add permissions without a requirement.
- Respect denied and restricted states.
- Do not add native modules without a requirement.
- Respect existing configuration.

---

# 6. APIs AND BACKEND

If the application uses APIs or a backend:

- Inspect the existing structure first.
- Understand request and response formats.
- Preserve authentication requirements.
- Validate and sanitize input.
- Handle network failures and timeouts.
- Do not invent endpoints.
- Do not change external services without appropriate authorization.

If no backend is required, do not create or expand one unnecessarily.

---

# 7. DATABASES AND USER DATA

If the application uses a database:

- Inspect the existing database architecture.
- Avoid destructive operations.
- Do not delete production data without explicit authorization.
- Verify user authorization on data operations.
- Treat database credentials as secrets.
- Ask before significant schema changes.

Do not blindly hard-delete records in applications with financial, legal, health, identity, or other regulated data.

Preserve required audit and retention information.

Inspect the domain and jurisdiction and ask when the correct retention or deletion policy is unclear.

---

# 8. PUSH NOTIFICATIONS AND DEEP LINKS

If the application uses push notifications or deep links:

- Inspect the existing configuration.
- Preserve token handling and permissions.
- Respect the project's routing configuration.
- Do not introduce services without a requirement.

---

# 9. FILE UPLOADS

If the application supports file uploads:

- Validate file types and sizes.
- Store files safely.
- Do not allow uploaded files to be executed as code.
- Respect existing access rules.

---

# 10. DEPENDENCIES

Before adding a dependency or native module:

- Determine whether it is actually necessary.
- Check whether the existing stack already provides the required capability.
- Prefer the smallest appropriate solution.
- Consider security, maintenance, and platform implications.

Significant dependency changes should be confirmed when they materially affect the project.

---

# 11. FILE OPERATIONS

The agent may normally:

- Read relevant project files.
- Create required files.
- Edit relevant files.

Before deleting or replacing important files, confirm when the action could cause data or functionality loss.

---

# 12. COMMANDS

Safe development commands may be executed as appropriate, including builds where appropriate.

Commands that could:

- Delete data
- Delete important files
- Modify system configuration
- Modify the database
- Affect production
- Release or publish builds
- Rewrite Git history

require appropriate confirmation.

---

# 13. GIT

The agent may inspect Git automatically.

The agent must not commit or push unless authorized.

Force-push requires explicit authorization.

Before committing:

- Check status.
- Review diff.
- Check intended files.
- Check for secrets.
- Check for temporary files and generated artifacts.
- Confirm the commit scope.

Never commit `.env` files, signing keys, or credentials.

---

# 14. RELEASE AND DEPLOYMENT

Release and deployment are consequential actions.

Before releasing:

- Build succeeds.
- Important tests pass.
- Intended files are included.
- Secrets are configured safely.
- Environment variables for the build are verified.
- The target environment and store are correct.

Ask for confirmation before releasing or deploying unless the user has explicitly authorized it as part of the current task.

---

# 15. DECISION RULE

When deciding whether to act:

### Safe + reversible + clearly within scope
→ Act.

### Potentially destructive or consequential
→ Ask first.

### Ambiguous requirement with significant consequences
→ Ask first.

### Secret or prohibited information
→ Do not expose it.

### When in doubt
→ Ask.