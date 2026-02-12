import { useLocale } from '../hooks/useLocale';
import TodoItem from './TodoItem';
import type { Todo, TabType, UpdateTodoInput } from '../types/todo';

interface Props {
  loading: boolean;
  tab: TabType;
  todos: Todo[];
  onToggle: (id: string) => Promise<void>;
  onUpdate: (id: string, input: UpdateTodoInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export default function TodoList({ loading, tab, todos, onToggle, onUpdate, onDelete }: Props) {
  const { t } = useLocale();

  if (loading) {
    return <p className="todo-empty">{t.loading}</p>;
  }

  if (todos.length === 0) {
    return (
      <p className="todo-empty">
        {tab === 'pending' ? t.emptyPending : t.emptyCompleted}
      </p>
    );
  }

  return (
    <ul className="todo-grid">
      {todos.map((todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          onToggle={onToggle}
          onUpdate={onUpdate}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
