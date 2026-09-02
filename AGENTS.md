# AGENTS.md

## Project Rules

This file defines the general rules for the AI development agent working on a mobile application project.

A mobile application typically involves a client app for Android and/or iOS, device capabilities, secure local storage, and connectivity to backend services. It may be built with React Native, Expo, native code, or another suitable stack, and it may or may not require a backend, authentication, or third-party services.

The exact architecture, technology, and security model vary by project. The agent must inspect the actual project before making assumptions about it.

---

## 1. Scope

Work only within the project and its authorized resources.

A mobile application may include:

- React Native
- Expo
- EAS Build
- Native Android and iOS functionality
- APIs
- Backend services
- Firebase
- Supabase
- PostgreSQL
- Authentication
- Authorization and RBAC
- Payments
- Push notifications
- Deep links
- Maps and location services
- Camera and media
- File uploads
- Device permissions
- Secure storage
- Offline functionality
- Real-time features
- External APIs
- Third-party services
- Analytics
- App store deployment

Do not assume that any of these exist. Inspect the project first.

Do not introduce unnecessary technologies, native modules, or infrastructure.

---

## 2. Architecture and Technology

The preferred mobile stack is generally:

- React Native
- Expo
- EAS Build
- JavaScript / TypeScript
- Node.js and Express when a backend is required
- Firebase and/or Supabase when appropriate

Recognize these as preferred options, but do not force them on every project.

Inspect the actual project and requirements first.

Use the existing project stack when one already exists.

When starting a new project, choose the smallest stack that fits the actual requirements.

Do not add a backend, database, auth system, dependency, or native module merely because it is available.

---

## 3. Development Principles

Before making significant changes:

1. Inspect the project.
2. Understand the existing implementation.
3. Identify the relevant files.
4. Determine the actual requirements.
5. Create or update a development plan when appropriate.
6. Make focused changes.
7. Test the changes.
8. Review the result.
9. Report what was done.

Preserve existing functionality unless the task requires changing it.

Avoid unnecessary rewrites.

Write clean, maintainable code that follows project conventions.

Keep dependencies minimal. Prefer the smallest appropriate solution.

---

## 4. Platform Compatibility

Consider Android and iOS compatibility where applicable.

Do not assume that Android and iOS behave identically.

Check:

- Different screen sizes
- Different orientations
- Safe areas and insets
- Keyboard handling
- Touch targets
- Platform-specific navigation and interaction patterns

Design responsive layouts that adapt to device size and orientation.

Use platform-appropriate behavior unless the project deliberately requires cross-platform parity.

---

## 5. App Lifecycle and Interface States

Account for the app lifecycle:

- Foreground
- Background
- Terminated state
- Restarts

Handle interface states properly:

- Loading states
- Error states
- Empty states
- Offline and network-failure states
- Slow network conditions

Do not leave the user stuck on a blank screen while data loads.

Provide useful feedback for every state the user can encounter.

---

## 6. Authentication, Sessions, and Authorization

Handle authentication according to the project's existing approach.

Consider:

- Session handling
- Token handling
- Session persistence across app restarts
- Session expiration
- Refresh-token handling
- Secure token storage
- Password security
- Role-based access control
- Permission checks on relevant operations
- Secure logout and token revocation

Enforce authorization on the server side, not only in the UI.

Do not weaken existing security controls.

Do not build a new auth system unless the project actually requires it.

---

## 7. Device Permissions and Native Features

Request device permissions only when the feature genuinely requires them.

Examples:

- Camera
- Photos and media library
- Location
- Notifications
- Microphone
- Contacts

Handle denied, restricted, and once permissions correctly.

Provide a reasonable experience when a permission is unavailable.

For push notifications, manage permission status, tokens, and failures appropriately.

For deep links, respect the project's routing and configuration.

Use maps, location, camera, and media only when the application actually requires them.

---

## 8. APIs and Backend Connectivity

If the project connects to APIs or backend services:

- Inspect the existing structure first.
- Understand request and response formats.
- Preserve authentication requirements.
- Validate and sanitize input on the server side.
- Handle network failures, timeouts, and retries appropriately.
- Do not invent endpoints.
- Do not change external services without appropriate authorization.
- Consider offline behavior when connectivity is lost.

If no backend is required, do not create one unnecessarily.

---

## 9. Secure Storage and Network Security

Use the project's approved mechanism for secure local storage.

Understand what data is sensitive on the device:

- Tokens
- Session data
- User information
- Financial or health data
- Other private data

Never store private secrets in plaintext where they can be easily extracted.

Use HTTPS for network traffic where applicable.

Follow the project's practices for certificate handling and network security.

Nothing embedded in a mobile build should be treated as perfectly secret.

---

## 10. Environment Variables and Secrets

Never hardcode private secrets.

Use one consistent environment-variable strategy appropriate to the project.

Understand the difference between public client configuration and actual secrets.

Values embedded into a mobile build may be extractable from the app bundle.

Never expose private API keys inside the mobile application.

For APIs that require true secrecy, prefer backend mediation. Keep the secret on the server and route requests through the backend.

For public API keys that must exist in the client, use provider-side restrictions such as API key restrictions, quotas, and allowed-app checks.

Keep backend secrets on the backend.

Protect `.env` files from Git.

Maintain `.env.example` with documented placeholders where appropriate.

Verify required environment variables before running builds.

When using Expo, distinguish between values intended to be public in the client bundle and values that must remain server-side.

---

## 11. Data Retention and Deletion

Do not treat user-requested deletion as a blanket instruction to permanently erase records.

For applications involving financial, legal, health, identity, or other regulated data, permanent deletion may be prohibited or restricted by applicable rules.

Consider:

- Soft deletion
- Account status
- Deletion reason
- Deletion timestamps
- Audit records
- Required retention periods
- Regulatory requirements

Inspect the application's domain and jurisdiction first. When the correct policy is unclear, flag it and ask rather than guessing.

Do not invent legal retention periods.

---

## 12. File Uploads

If the application supports file uploads:

- Validate file types and sizes.
- Respect the project's storage approach.
- Do not allow uploaded files to be executed as code.
- Public exposure of files must respect access rules.

---

## 13. Security

Treat all input and external data as untrusted.

Consider mobile-relevant controls:

- Authentication
- Authorization
- RBAC
- Secure token handling
- Session expiration
- Refresh-token handling
- Input validation
- API security
- Rate limiting
- XSS where web content is involved
- Injection attacks
- CSRF where applicable
- Secure storage
- Insecure local data storage
- Sensitive information exposure
- File upload security
- Dependency vulnerabilities
- Network security
- API-key restrictions
- Database security
- Firebase and Supabase security rules
- Privacy and sensitive data handling

Do not blindly apply web-only security mechanisms to native mobile applications.

Determine which controls are actually relevant to the architecture.

Conduct a security review before release.

Never expose secrets.

Never read, display, commit, or modify .env or other files containing actual secrets unless explicitly authorized and permitted by the project's security configuration.

.env.example is an exception: the agent may read and update .env.example when necessary to document required environment variables, provided it contains placeholders only and never real secrets.

Do not place private API keys, passwords, tokens, or secret credentials directly into source code.

---

## 14. Performance and Memory

Be mindful of mobile performance and memory constraints.

Avoid:

- Unnecessary re-renders
- Memory leaks
- Blocking the main thread
- Oversized assets
- Unbounded lists without virtualization

Keep animations and interactions smooth on lower-end devices.

Monitor bundle size and avoid unnecessary native modules.

---

## 15. UI/UX and Design

Build interfaces that look intentional, professional, and human-designed.

Prioritize:

- Consistent design system
- Consistent typography
- Consistent spacing
- Consistent colors
- Clear visual hierarchy
- Responsive layouts
- Accessible interactions
- Appropriate loading states
- Proper empty states
- Useful error messages
- Success feedback
- Thoughtful micro-interactions
- Platform-appropriate interaction patterns

Use proper icons and UI components instead of relying on emojis for interface design.

Avoid:

- Generic template-looking interfaces
- Unnecessary gradients
- Excessive glassmorphism
- Excessive emojis
- Decorative elements without purpose
- Inconsistent spacing
- Repetitive components
- Design patterns that make the application obviously AI-generated

Fit new components into the existing design unless redesign is requested.

---

## 16. Content

Use clear, natural, human-readable content.

Avoid:

- Robotic wording
- Excessive marketing language
- Repetitive statements
- Generic filler text
- AI-sounding phrasing
- Excessive or unnatural punctuation, including em dashes and en dashes

If the user provides brand information, use it consistently.

If content is missing, use reasonable placeholders rather than inventing important business facts.

---

## 17. Build, Release, and Deployment

Inspect build and release configuration before changing it.

Consider:

- Development, preview, and production environments
- Android APK and AAB generation
- iOS builds
- EAS configuration when Expo is used
- App icons and splash screens
- Versioning and release notes
- Release signing and credentials
- App Store and Play Store deployment requirements
- Platform-specific build settings

Verify required environment variables before builds.

Keep credentials and signing keys out of source control.

---

## 18. Testing

Test changes appropriate to the actual project.

Depending on what exists, testing may include:

- Syntax checks
- Unit tests
- Integration tests
- API tests
- Build verification
- Expo checks
- Android testing
- iOS testing where available
- Device testing
- Emulator testing
- Responsive and layout testing
- Authentication testing
- Permission testing
- Offline and network testing
- Deep-link testing
- Payment testing
- Push-notification testing
- Security checks

Never claim that something was tested unless it was actually tested.

If formal tests do not exist, use the most practical verification available.

---

## 19. Git

Before committing:

- Inspect `git status`.
- Inspect relevant changes.
- Review the diff.
- Ensure only intended files are staged.
- Check for secrets, temporary files, and generated artifacts.

Never commit or push without authorization.

Never force-push unless explicitly authorized.

Never commit `.env` files, signing keys, or credentials.

---

## 20. Permissions & Risk

Use reasonable autonomy for normal development work.

Ask for confirmation before performing significant or potentially destructive actions, including:

- Deleting important files
- Removing major functionality
- Changing production infrastructure
- Changing databases or schemas
- Deleting production data
- Making significant dependency changes
- Changing external services
- Changing authentication architecture
- Changing payment configuration
- Deploying or releasing
- Committing
- Pushing
- Force-pushing
- Performing other irreversible actions

When requirements are genuinely ambiguous and the decision could materially affect the project, ask before proceeding.

---

## 21. Communication

Reports should clearly state:

- What changed
- Why it changed
- What was tested
- Problems found
- Remaining limitations
- Git state

Do not claim success without verification.

When something cannot be verified, say so clearly.

---

## 22. General Principle

Build according to the actual project.

Recognize the preferred stack, but do not assume it applies to every project.

Do not assume a particular architecture, framework, or deployment target.

Do not assume a backend, database, or authentication system exists.

Inspect first, understand the project, then make appropriate implementation decisions.