# Auralith

**A Desktop AI Development Environment**

Auralith is a desktop development environment designed to organize
software projects and AI-assisted development workflows in one place.

Built around Claude Code, Auralith aims to make development sessions
easier to manage, preserve project context, and help developers resume
work without losing track of previous decisions or progress.

> Your project files remain the source of truth. Auralith helps organize
> the context around them.

------------------------------------------------------------------------

## Vision

Auralith aims to provide a centralized workspace for:

-   **Project Library** -- Organize and manage multiple development
    projects.
-   **AI Account Management** -- Manage authorized AI provider
    connections.
-   **Claude Code Integration** -- Connect development workflows with
    Claude Code.
-   **Session Management** -- Keep track of development sessions and
    progress.
-   **Project Context System (PCS)** -- Organize project information,
    decisions, tasks, and checkpoints.
-   **Task Management** -- Track development tasks and pending work.
-   **Activity Logs** -- Maintain a record of project activity.
-   **Git Integration** -- Support version control and development
    checkpoints.

------------------------------------------------------------------------

## Technology Stack

  Technology         Purpose
  ------------------ --------------------------------
  Electron           Desktop application
  Next.js            Application framework
  React              User interface
  TypeScript         Type-safe development
  Claude Agent SDK   Claude Code integration
  MCP SDK            Model Context Protocol support
  SQLite             Local data storage
  better-sqlite3     SQLite integration
  Zod                Data validation
  simple-git         Git integration
  GitHub Actions     Continuous integration

------------------------------------------------------------------------

## Project Architecture

Auralith follows a desktop architecture that separates the trusted
Electron process from the frontend.

-   **Electron Main Process** -- Handles desktop functionality and
    trusted operations.
-   **Preload Layer** -- Provides a controlled bridge between Electron
    and the frontend.
-   **Frontend** -- Built with Next.js, React, and TypeScript.
-   **Backend** -- Handles application services and business logic.
-   **Database** -- Intended for persistent local project and
    application data.

------------------------------------------------------------------------

## Getting Started

### Requirements

-   Node.js 20.9 or newer
-   npm
-   Git
-   GitHub CLI (for the shipping workflow)
-   An authorized Claude Code authentication setup

### Installation

Clone the repository:

``` bash
git clone https://github.com/zanzers/auralith.git
cd auralith
```

Install dependencies:

``` bash
npm install
```

Start the development environment:

``` bash
npm run dev
```

------------------------------------------------------------------------

## Available Scripts

  Command                       Description
  ----------------------------- -----------------------------------------
  `npm run dev`                 Start Next.js and Electron together
  `npm run dev:web`             Start the Next.js development server
  `npm run dev:desktop`         Launch the Electron desktop application
  `npm run backend`             Run the backend entry point
  `npm run build`               Build the Next.js application
  `npm run start`               Start the production Next.js server
  `npm run lint`                Run ESLint
  `npm run typecheck`           Check frontend TypeScript
  `npm run typecheck:backend`   Check backend TypeScript

------------------------------------------------------------------------

## Development Workflow

Auralith uses Git and GitHub to organize development changes.

### Automated Shipping

The project includes a PowerShell shipping script located at:

``` text
.scripts/ship.ps1
```

The intended workflow is:

1.  Validate the current development environment.
2.  Run TypeScript checks.
3.  Run ESLint.
4.  Build the application.
5.  Create a dedicated working branch.
6.  Commit and push changes.
7.  Create a GitHub Pull Request.
8.  Wait for GitHub Actions checks.
9.  Request squash auto-merge when repository requirements are
    satisfied.

GitHub repository settings must permit pull request auto-merge for the
final step.

### Continuous Integration

GitHub Actions runs the Auralith CI workflow to validate changes
through:

-   Backend TypeScript checks
-   Frontend TypeScript checks
-   ESLint
-   Next.js production build

------------------------------------------------------------------------

## Development Principles

Auralith follows a few core principles:

**1. Project files are the source of truth.**

AI-generated summaries and stored context should never replace the
actual project files.

**2. Context should be organized.**

Tasks, decisions, logs, and checkpoints should help developers
understand where a project currently stands.

**3. Security comes first.**

Sensitive credentials should not be committed to the repository.
Electron's renderer should not receive unrestricted Node.js access.

**4. Modular architecture.**

The application should remain adaptable to additional AI providers and
integrations in the future.

------------------------------------------------------------------------

## Roadmap

Auralith is currently in its foundation and development stage.

-   [x] Initial project setup
-   [x] Electron and Next.js foundation
-   [x] Backend TypeScript configuration
-   [x] GitHub repository setup
-   [x] GitHub Actions CI workflow
-   [x] Automated shipping workflow foundation
-   [ ] SQLite database foundation
-   [ ] Project Library implementation
-   [ ] Project Context System
-   [ ] Claude Code integration
-   [ ] AI account connection management
-   [ ] Session and task management
-   [ ] Activity logging
-   [ ] Git checkpoint management

------------------------------------------------------------------------

## Project Status

**Early Development**

Auralith is actively being developed. Features listed in the roadmap are
planned or in progress and may change as the architecture evolves.

------------------------------------------------------------------------

# Development Progress Tracker

Track the development progress of Auralith from its backend foundation to full AI-powered desktop integration.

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
- [ ] Project context builder integration (verify completion)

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
- [x] Session tests (94 passing)

## Phase 7 – Claude Agent SDK Integration
- [ ] 7.1 – SDK Client Foundation
- [ ] 7.2 – Session Execution
- [ ] 7.3 – Message Streaming
- [ ] 7.4 – Tool Activity Tracking
- [ ] 7.5 – Session Control
- [ ] 7.6 – Integration Tests

## Phase 8 – AI Orchestration
- [ ] Define AI orchestration architecture
- [ ] Connect AI execution with project context
- [ ] Integrate task management with AI sessions
- [ ] Manage execution state and lifecycle
- [ ] Handle AI errors and recovery
- [ ] Add orchestration tests

## Phase 9 – Electron Backend Integration
- [ ] Establish secure Electron IPC architecture
- [ ] Connect frontend requests to backend services
- [ ] Integrate project and task operations
- [ ] Integrate AI session operations
- [ ] Implement secure event communication
- [ ] Test desktop and backend integration

## Phase 10 – Frontend Development
- [ ] Build the main application layout
- [ ] Implement Project Library
- [ ] Implement project workspace
- [ ] Build task management interface
- [ ] Build activity and logs interface
- [ ] Build AI chat and session interface
- [ ] Implement account management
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
- [ ] Secure AI authentication handling
- [ ] Improve error handling
- [ ] Add application logging
- [ ] Test recovery and data integrity
- [ ] Perform security review

## Phase 13 – Testing and Optimization
- [ ] Complete backend test coverage
- [ ] Frontend testing
- [ ] Integration testing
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

**Current Development Phase:** Phase 7 – Claude Agent SDK Integration

**Last Completed Phase:** Phase 6 – AI Session Management

**Backend Test Status:** 94 passing tests


## License

License information will be added when the project's distribution and
licensing terms are finalized.

------------------------------------------------------------------------



*Built by nowarie studio.*
