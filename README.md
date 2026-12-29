
# Auralith

**A Desktop AI Development Workspace**

Auralith is a desktop development workspace designed to organize software projects, AI-assisted development workflows, and persistent project history in one place.

Built with Electron, Next.js, React, and TypeScript, Auralith aims to provide an integrated workspace where developers can manage projects, access AI services through an isolated browser environment, track development progress, and continue working across different AI sessions without losing important project context.

Auralith does not depend on a single AI provider. Its browser workspace is intended to support services such as Claude and ChatGPT through their respective websites.

> Your project files remain the source of truth. Auralith preserves the context around them so development can continue across sessions.

---

## Vision

Auralith aims to provide a centralized workspace for:

- **Project Library** -- Organize and manage multiple development projects.
- **Browser Workspace** -- Access AI websites through an integrated desktop browser.
- **Browser Profiles** -- Maintain separate browser sessions and login data for different accounts.
- **Session Management** -- Track development sessions, activity, and progress.
- **Persistent Project Memory** -- Preserve important project knowledge independently of AI conversations.
- **Context Handoff** -- Generate compact project summaries that can be copied into another AI session.
- **Task Management** -- Track development tasks, completed work, and pending activities.
- **Activity Logs** -- Maintain a record of project development activity.
- **Git Integration** -- Support version control and development checkpoints.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| Electron | Desktop application and browser integration |
| Chromium / Electron WebContentsView | Embedded browser workspace |
| Electron Session API | Isolated persistent browser profiles |
| Next.js | Application framework |
| React | User interface |
| TypeScript | Type-safe development |
| SQLite | Local application and project data |
| better-sqlite3 | SQLite integration |
| Zod | Data validation |
| simple-git | Git integration |
| GitHub Actions | Continuous integration |

### Experimental Dependencies

The repository currently contains Claude Agent SDK and MCP SDK dependencies from the earlier provider-integration experiment.

These are not required for the planned manual browser workspace. Their future retention or removal will be evaluated separately.

---

## Project Architecture

Auralith follows a desktop architecture that separates trusted Electron operations from the frontend.

- **Electron Main Process** -- Handles desktop functionality, browser management, and trusted operations.
- **Preload Layer** -- Provides a controlled bridge between Electron and the frontend.
- **Browser Workspace** -- Manages embedded browser views and independent browser profiles.
- **Frontend** -- Built with Next.js, React, and TypeScript.
- **Backend** -- Handles application services, project management, session records, and business logic.
- **Database** -- Stores persistent project information, tasks, decisions, sessions, and activity records.

### Browser Profile Isolation

Each browser profile will use a separate persistent Electron session partition.

Example:

```text
persist:browser-profile-1
persist:browser-profile-2
persist:browser-profile-3
```

Each profile maintains separate:

- Cookies
- Authentication sessions
- Local storage
- Cache
- Browsing data

This prevents one profile's login state from being shared with another profile.

Browser profiles are intended for normal account management. Auralith will not automate account switching to evade provider usage limits or restrictions.

---

## Persistent Project History

Auralith is designed to keep project knowledge independent of individual AI conversations.

The project history system will contain:

- Project overview and requirements
- Architecture and technical information
- Development decisions
- Completed and pending tasks
- Important errors and solutions
- Session activity
- Development checkpoints
- Context handoff summaries

### Context Handoff

When continuing work in another AI session, Auralith will generate a compact handoff document containing the relevant project information.

The user can copy this document and paste it into another supported AI website.

The goal is to avoid repeatedly providing an entire conversation history when only the important project context is needed.

---

## Getting Started

### Requirements

- Node.js 20.9 or newer
- npm
- Git
- GitHub CLI (for the shipping workflow)

### Installation

Clone the repository:

```bash
git clone https://github.com/zanzers/auralith.git
cd auralith
```

Install dependencies:

```bash
npm install
```

Start the development environment:

```bash
npm run dev
```

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Next.js and Electron together |
| `npm run dev:web` | Start the Next.js development server |
| `npm run dev:desktop` | Launch the Electron desktop application |
| `npm run backend` | Run the backend entry point |
| `npm run build` | Build the Next.js application |
| `npm run start` | Start the production Next.js server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check frontend TypeScript |
| `npm run typecheck:backend` | Check backend TypeScript |
| `npm run test:backend` | Run backend tests |

---

## Development Workflow

Auralith uses Git and GitHub to organize development changes.

### Automated Shipping

The project includes a PowerShell shipping script located at:

```text
.scripts/ship.ps1
```

The intended workflow is:

1. Validate the current development environment.
2. Run TypeScript checks.
3. Run ESLint.
4. Build the application.
5. Create a dedicated working branch.
6. Commit and push changes.
7. Create a GitHub Pull Request.
8. Wait for GitHub Actions checks.
9. Request squash auto-merge when repository requirements are satisfied.

GitHub repository settings must permit pull request auto-merge for the final step.

### Continuous Integration

GitHub Actions runs the Auralith CI workflow to validate changes through:

- Backend TypeScript checks
- Frontend TypeScript checks
- ESLint
- Next.js production build

---

## Development Principles

**1. Project files are the source of truth.**

Stored project context and AI-generated summaries should never replace the actual project files.

**2. Project history must persist.**

Important project information should remain available even when an AI session ends or a different AI service is used.

**3. Browser profiles must remain isolated.**

Each profile should maintain independent authentication and browser data.

**4. Provider independence.**

Auralith should not depend on a single AI provider or require a particular provider's API for manually using its website.

**5. Security comes first.**

Sensitive credentials should not be committed to the repository. Electron's renderer should not receive unrestricted Node.js access.

**6. Modular architecture.**

Browser management, project memory, session management, and frontend functionality should remain separate application modules.

---

# Development Progress Tracker

## Phase 1 – Database Foundation

- [x] SQLite database connection
- [x] Database initialization
- [x] Initial database schema
- [x] Migration system
- [x] Database indexes and constraints
- [x] Database configuration and safety

## Phase 2 – Project Management

- [x] Project types and interfaces
- [x] Project validation schemas
- [x] Project repository
- [x] Project service
- [x] Create, list, and retrieve projects
- [x] Update and delete projects
- [x] Project directory validation

## Phase 3 – Task Management

- [x] Task types and interfaces
- [x] Task validation schemas
- [x] Task repository
- [x] Task service
- [x] Create, list, and retrieve tasks
- [x] Update and delete tasks
- [x] Project association and validation
- [x] Task filtering

## Phase 4 – Activity and Logging

- [x] Activity types and interfaces
- [x] Activity validation schemas
- [x] Activity repository
- [x] Activity service
- [x] Activity recording
- [x] Activity filtering and pagination
- [x] Activity counting
- [x] Metadata serialization

## Phase 5 – Project Context System (PCS)

- [x] Project notes
- [x] Project decisions
- [x] Project checkpoints
- [x] Context types and interfaces
- [x] Context validation schemas
- [x] Context repository
- [x] Context service
- [x] Context database migration
- [x] Project context builder

## Phase 6 – AI Session Management

- [x] AI session database schema
- [x] Session types and interfaces
- [x] Session validation schemas
- [x] Session repository
- [x] Session service
- [x] Session creation and retrieval
- [x] Session lifecycle management
- [x] Session status transitions
- [x] Session event recording
- [x] Session filtering and pagination
- [x] Atomic session creation and event insertion
- [x] Atomic session updates and lifecycle events
- [x] Transaction rollback handling
- [x] Session tests (94 passing at Phase 6 completion)

## Phase 7 – Browser Workspace

- [ ] Establish Electron browser architecture
- [ ] Integrate Electron WebContentsView
- [ ] Implement browser navigation
- [ ] Implement browser tabs
- [ ] Create browser profile management
- [ ] Implement isolated persistent sessions
- [ ] Support independent login sessions
- [ ] Implement profile switching
- [ ] Test browser data isolation
- [ ] Test compatibility with supported AI websites

## Phase 8 – Persistent Project Memory and Context Handoff

- [ ] Design persistent project memory architecture
- [ ] Collect and organize project history
- [ ] Store conversation and session records
- [ ] Build project memory management
- [ ] Track technical decisions and progress
- [ ] Generate compact context summaries
- [ ] Implement configurable context export
- [ ] Estimate handoff token usage
- [ ] Generate copy-ready handoff documents
- [ ] Implement context restoration
- [ ] Test handoff between different AI services

## Phase 9 – Electron Backend Integration

- [ ] Establish secure Electron IPC architecture
- [ ] Connect frontend requests to backend services
- [ ] Integrate project and task operations
- [ ] Integrate session management operations
- [ ] Implement secure browser communication
- [ ] Implement secure event communication
- [ ] Test desktop and backend integration

## Phase 10 – Frontend Development

- [ ] Build the main application layout
- [ ] Implement Project Library
- [ ] Implement project workspace
- [ ] Build Browser Workspace interface
- [ ] Implement browser profile management interface
- [ ] Build task management interface
- [ ] Build activity and logs interface
- [ ] Build project memory interface
- [ ] Build context handoff interface
- [ ] Implement application settings
- [ ] Integrate frontend with backend

## Phase 11 – Git Integration

- [ ] Git repository detection
- [ ] Git status monitoring
- [ ] Commit and branch information
- [ ] Checkpoint integration
- [ ] Git operations
- [ ] Git integration tests

## Phase 12 – Security and Reliability

- [ ] Review Electron security configuration
- [ ] Validate IPC communication
- [ ] Secure browser profile storage
- [ ] Review browser navigation restrictions
- [ ] Improve error handling
- [ ] Add application logging
- [ ] Test recovery and data integrity
- [ ] Perform security review

## Phase 13 – Testing and Optimization

- [ ] Complete backend test coverage
- [ ] Frontend testing
- [ ] Browser profile isolation testing
- [ ] Integration testing
- [ ] Context handoff testing
- [ ] Performance optimization
- [ ] Memory and resource optimization
- [ ] Fix remaining bugs

## Phase 14 – Production Readiness

- [ ] Production build configuration
- [ ] Application packaging
- [ ] Installer creation
- [ ] Version and release management
- [ ] Final documentation
- [ ] Release preparation

---

## Project Status

**Early Development**

Auralith is actively being developed.

The database foundation, project management, task management, activity logging, project context system, and AI session management have been implemented.

The earlier Claude Agent SDK client and session execution experiments are retained in the repository but are not the primary direction of the new browser-based architecture.

The next development milestone is **Phase 7 – Browser Workspace**.

**Last Completed Foundation Phase:** Phase 6 – AI Session Management

**Next Phase:** Phase 7 – Browser Workspace

**Backend Test Status:** 94 passing tests at Phase 6 completion; subsequent Phase 7.2 execution tests also passed.

---

## License

License information will be added when the project's distribution and licensing terms are finalized.

---

*Built by nowarie studio.*
