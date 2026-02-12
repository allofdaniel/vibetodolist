import { useState, useEffect, useCallback, useMemo } from 'react';
import * as todoApi from '../api/todo.api';
import type { Todo, TabType, CreateTodoInput, UpdateTodoInput } from '../types/todo';

export function useTodos() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabType>('pending');

  const fetch = useCallback(async () => {
    try {
      const data = await todoApi.fetchTodos();
      setTodos(data);
    } catch {
      // 401은 인터셉터에서 처리
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const pendingTodos = useMemo(() => todos.filter((t) => !t.completed), [todos]);
  const completedTodos = useMemo(() => todos.filter((t) => t.completed), [todos]);
  const displayTodos = tab === 'pending' ? pendingTodos : completedTodos;

  const addTodo = useCallback(async (input: CreateTodoInput) => {
    const todo = await todoApi.createTodo(input);
    setTodos((prev) => [todo, ...prev]);
    setTab('pending');
  }, []);

  const updateTodo = useCallback(async (id: string, input: UpdateTodoInput) => {
    const todo = await todoApi.updateTodo(id, input);
    setTodos((prev) => prev.map((t) => (t.id === id ? todo : t)));
  }, []);

  const toggleTodo = useCallback(async (id: string) => {
    const todo = await todoApi.toggleTodo(id);
    setTodos((prev) => prev.map((t) => (t.id === id ? todo : t)));
  }, []);

  const removeTodo = useCallback(async (id: string) => {
    await todoApi.deleteTodo(id);
    setTodos((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return {
    loading,
    tab,
    setTab,
    displayTodos,
    pendingCount: pendingTodos.length,
    completedCount: completedTodos.length,
    addTodo,
    updateTodo,
    toggleTodo,
    removeTodo,
  };
}
