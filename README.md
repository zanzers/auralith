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

## License

License information will be added when the project's distribution and
licensing terms are finalized.

------------------------------------------------------------------------

*Built by nowarie studio.*
