
export const sessionsSchema = `

  CREATE TABLE IF NOT EXISTS ai_sessions (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT 'claude'
      CHECK (provider IN ('claude')),
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'created'
      CHECK (
        status IN (
          'created',
          'starting',
          'running',
          'paused',
          'completed',
          'failed',
          'cancelled'
        )
      ),
    sdk_session_id TEXT UNIQUE,
    working_directory TEXT NOT NULL,
    model TEXT,
    permission_mode TEXT,
    error_message TEXT,
    metadata_json TEXT,
    started_at TEXT,
    ended_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,

    FOREIGN KEY (project_id)
      REFERENCES projects(id)
      ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_ai_sessions_project
    ON ai_sessions(project_id);

  CREATE INDEX IF NOT EXISTS idx_ai_sessions_status
    ON ai_sessions(status);

  CREATE INDEX IF NOT EXISTS idx_ai_sessions_created
    ON ai_sessions(created_at DESC);

  CREATE TABLE IF NOT EXISTS ai_session_events (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    message TEXT NOT NULL,
    metadata_json TEXT,
    created_at TEXT NOT NULL,

    FOREIGN KEY (session_id)
      REFERENCES ai_sessions(id)
      ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_ai_session_events_session
    ON ai_session_events(session_id, created_at DESC);

  CREATE INDEX IF NOT EXISTS idx_ai_session_events_type
    ON ai_session_events(event_type);
`;
