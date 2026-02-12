export interface Todo {
  id: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  completed: boolean;
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
}

export type TabType = 'pending' | 'completed';

export interface CreateTodoInput {
  title: string;
  description?: string;
  dueDate?: string;
}

export interface UpdateTodoInput {
  title?: string;
  description?: string | null;
  dueDate?: string | null;
}
