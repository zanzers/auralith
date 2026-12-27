export interface Project{
    id: string;
    name?: string;
    root_path: string;
    description: string | null;
    created_at: string;
    updated_at: string;
}


export interface CreateProjectInput {
    name: string;
    rootPath: string;
    description?: string;
}

export interface UpdateProjectInput {
    name?: string;
    description?: string;
}