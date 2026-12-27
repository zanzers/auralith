export const contextSchema = `
  CREATE TABLE project_notes (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'general'
      CHECK (category IN ('general', 'technical', 'progress', 'issue')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (project_id)
      REFERENCES projects(id)
      ON DELETE CASCADE
  );

  CREATE TABLE project_decisions (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    title TEXT NOT NULL,
    context TEXT NOT NULL,
    decision TEXT NOT NULL,
    rationale TEXT,
    alternatives TEXT,
    status TEXT NOT NULL DEFAULT 'accepted'
      CHECK (status IN ('proposed', 'accepted', 'superseded', 'rejected')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (project_id)
      REFERENCES projects(id)
      ON DELETE CASCADE
  );

  CREATE TABLE project_checkpoints (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    commit_hash TEXT,
    metadata_json TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (project_id)
      REFERENCES projects(id)
      ON DELETE CASCADE
  );

  CREATE INDEX idx_project_notes_project_id
    ON project_notes(project_id);

  CREATE INDEX idx_project_notes_category
    ON project_notes(category);

  CREATE INDEX idx_project_decisions_project_id
    ON project_decisions(project_id);

  CREATE INDEX idx_project_decisions_status
    ON project_decisions(status);

  CREATE INDEX idx_project_checkpoints_project_id
    ON project_checkpoints(project_id);

  CREATE INDEX idx_project_checkpoints_created_at
    ON project_checkpoints(created_at);
`;