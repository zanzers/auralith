export type TaskStatus = 
    | "todo"
    | "in_progress"
    | "blocked"
    | "completed"


export type TaskPriority  = 
    | "low"
    | "normal"
    | "high"
    | "urgent"

    
export interface Task {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  created_at: string;
  updated_at: string;
}

export interface CreateTaskInput {
  projectId: string;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
}

export interface ListTasksInput {
  projectId?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
}

export interface CreateTaskRecord {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  createdAt: string;
  updatedAt: string;
}