export interface List {
  id: string;
  name: string;
  _count?: { todos: number };
}

export interface Subtask {
  id: string;
  text: string;
  done: boolean;
}

export type Todo = {
  id: string;
  listId: string;
  text: string;
  done: boolean;
  createdAt: number;
  dueDate?: string;
  priority?: Priority;
  subtasks: Subtask[];
};

export type Priority = "low" | "medium" | "high";
export type Filter = "all" | "active" | "completed";