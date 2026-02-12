import api from './client';
import type { Todo, CreateTodoInput, UpdateTodoInput } from '../types/todo';

export async function fetchTodos(): Promise<Todo[]> {
  const res = await api.get('/todos');
  return (res.data as { todos: Todo[] }).todos;
}

export async function createTodo(input: CreateTodoInput): Promise<Todo> {
  const body: Record<string, string> = { title: input.title };
  if (input.description?.trim()) body.description = input.description;
  if (input.dueDate) body.dueDate = input.dueDate;
  const res = await api.post('/todos', body);
  return (res.data as { todo: Todo }).todo;
}

export async function updateTodo(id: string, input: UpdateTodoInput): Promise<Todo> {
  const res = await api.put(`/todos/${id}`, input);
  return (res.data as { todo: Todo }).todo;
}

export async function toggleTodo(id: string): Promise<Todo> {
  const res = await api.patch(`/todos/${id}/complete`);
  return (res.data as { todo: Todo }).todo;
}

export async function deleteTodo(id: string): Promise<void> {
  await api.delete(`/todos/${id}`);
}
