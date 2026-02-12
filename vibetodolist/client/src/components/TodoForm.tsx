import { useState } from 'react';
import { useLocale } from '../hooks/useLocale';
import type { CreateTodoInput } from '../types/todo';
import type { AxiosError } from 'axios';

interface Props {
  onAdd: (input: CreateTodoInput) => Promise<void>;
}

export default function TodoForm({ onAdd }: Props) {
  const { t } = useLocale();
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setError('');
    try {
      await onAdd({ title, description: desc, dueDate });
      setTitle('');
      setDesc('');
      setDueDate('');
    } catch (err) {
      const axiosErr = err as AxiosError<{ error: { message: string } }>;
      setError(axiosErr.response?.data?.error?.message || t.addFailed);
    }
  };

  return (
    <form className="todo-add-form" onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder={t.todoTitlePlaceholder}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={200}
        className="todo-input-title"
      />
      <div className="todo-add-row">
        <input
          type="text"
          placeholder={t.todoDescPlaceholder}
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          maxLength={1000}
          className="todo-input-desc"
        />
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="todo-input-date"
        />
        <button type="submit" disabled={!title.trim()} className="btn-add">{t.add}</button>
      </div>
      {error && <div className="error-message">{error}</div>}
    </form>
  );
}
