import { useState } from 'react';
import { useLocale } from '../hooks/useLocale';
import type { Todo, UpdateTodoInput } from '../types/todo';
import type { AxiosError } from 'axios';

interface Props {
  todo: Todo;
  onToggle: (id: string) => Promise<void>;
  onUpdate: (id: string, input: UpdateTodoInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export default function TodoItem({ todo, onToggle, onUpdate, onDelete }: Props) {
  const { t } = useLocale();
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editError, setEditError] = useState('');

  const startEdit = () => {
    setEditing(true);
    setEditTitle(todo.title);
    setEditDesc(todo.description || '');
    setEditDueDate(todo.dueDate || '');
    setEditError('');
  };

  const cancelEdit = () => {
    setEditing(false);
    setEditError('');
  };

  const handleSave = async () => {
    if (!editTitle.trim()) {
      setEditError(t.titleRequired);
      return;
    }
    setEditError('');
    try {
      await onUpdate(todo.id, {
        title: editTitle,
        description: editDesc || null,
        dueDate: editDueDate || null,
      });
      setEditing(false);
    } catch (err) {
      const axiosErr = err as AxiosError<{ error: { message: string } }>;
      setEditError(axiosErr.response?.data?.error?.message || t.editFailed);
    }
  };

  const handleDelete = () => {
    if (!window.confirm(t.confirmDelete)) return;
    onDelete(todo.id);
  };

  const className = todo.completed
    ? 'todo-item completed'
    : todo.isOverdue
      ? 'todo-item overdue'
      : 'todo-item';

  if (editing) {
    return (
      <li className={className}>
        <div className="todo-edit">
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            maxLength={200}
            className="todo-input-title"
          />
          <input
            type="text"
            value={editDesc}
            onChange={(e) => setEditDesc(e.target.value)}
            placeholder={t.todoDescPlaceholder}
            maxLength={1000}
            className="todo-input-desc"
          />
          <input
            type="date"
            value={editDueDate}
            onChange={(e) => setEditDueDate(e.target.value)}
            className="todo-input-date"
          />
          {editError && <div className="error-message">{editError}</div>}
          <div className="todo-edit-actions">
            <button onClick={handleSave} className="btn-save">{t.save}</button>
            <button onClick={cancelEdit} className="btn-cancel">{t.cancel}</button>
          </div>
        </div>
      </li>
    );
  }

  return (
    <li className={className}>
      <div className="todo-card-body">
        <div className="todo-card-top">
          <input
            type="checkbox"
            checked={todo.completed}
            onChange={() => onToggle(todo.id)}
            className="todo-checkbox"
          />
          <span className="todo-title">{todo.title}</span>
        </div>
        {todo.description && <p className="todo-desc">{todo.description}</p>}
        {todo.dueDate && (
          <span className="todo-date">
            {todo.dueDate}
            {todo.isOverdue && <span className="badge-overdue">{t.overdue}</span>}
          </span>
        )}
      </div>
      <div className="todo-actions">
        <button onClick={startEdit} className="btn-edit">{t.edit}</button>
        <button onClick={handleDelete} className="btn-delete">{t.delete}</button>
      </div>
    </li>
  );
}
