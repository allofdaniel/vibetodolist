import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useTheme } from '../hooks/useTheme';
import { useLocale } from '../hooks/useLocale';
import type { AxiosError } from 'axios';

interface Todo {
  id: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  completed: boolean;
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
}

type TabType = 'pending' | 'completed';

export default function TodoPage() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { locale, toggleLocale, t } = useLocale();
  const user = JSON.parse(localStorage.getItem('user') || '{}') as { name?: string };

  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabType>('pending');

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [addError, setAddError] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editError, setEditError] = useState('');

  const fetchTodos = useCallback(async () => {
    try {
      const res = await api.get('/todos');
      setTodos(res.data.todos);
    } catch {
      // 401은 인터셉터에서 처리
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTodos(); }, [fetchTodos]);

  const pendingTodos = useMemo(() => todos.filter((t) => !t.completed), [todos]);
  const completedTodos = useMemo(() => todos.filter((t) => t.completed), [todos]);
  const displayTodos = tab === 'pending' ? pendingTodos : completedTodos;

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setAddError('');
    try {
      const body: Record<string, string> = { title: newTitle };
      if (newDesc.trim()) body.description = newDesc;
      if (newDueDate) body.dueDate = newDueDate;
      const res = await api.post('/todos', body);
      setTodos((prev) => [res.data.todo, ...prev]);
      setNewTitle('');
      setNewDesc('');
      setNewDueDate('');
      setTab('pending');
    } catch (err) {
      const axiosErr = err as AxiosError<{ error: { message: string } }>;
      setAddError(axiosErr.response?.data?.error?.message || t.addFailed);
    }
  };

  const handleToggle = async (id: string) => {
    try {
      const res = await api.patch(`/todos/${id}/complete`);
      setTodos((prev) => prev.map((todo) => (todo.id === id ? res.data.todo : todo)));
    } catch {
      // 무시
    }
  };

  const startEdit = (todo: Todo) => {
    setEditingId(todo.id);
    setEditTitle(todo.title);
    setEditDesc(todo.description || '');
    setEditDueDate(todo.dueDate || '');
    setEditError('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditError('');
  };

  const handleEdit = async (id: string) => {
    if (!editTitle.trim()) {
      setEditError(t.titleRequired);
      return;
    }
    setEditError('');
    try {
      const body: Record<string, string | null> = { title: editTitle };
      body.description = editDesc || null;
      body.dueDate = editDueDate || null;
      const res = await api.put(`/todos/${id}`, body);
      setTodos((prev) => prev.map((todo) => (todo.id === id ? res.data.todo : todo)));
      setEditingId(null);
    } catch (err) {
      const axiosErr = err as AxiosError<{ error: { message: string } }>;
      setEditError(axiosErr.response?.data?.error?.message || t.editFailed);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t.confirmDelete)) return;
    try {
      await api.delete(`/todos/${id}`);
      setTodos((prev) => prev.filter((todo) => todo.id !== id));
    } catch {
      // 무시
    }
  };

  const todoClass = (todo: Todo) => {
    if (todo.completed) return 'todo-item completed';
    if (todo.isOverdue) return 'todo-item overdue';
    return 'todo-item';
  };

  const userName = t.userSuffix ? `${user.name} ${t.userSuffix}` : user.name;

  return (
    <div className="todo-container">
      <header className="todo-header">
        <h1>{t.appName}</h1>
        <div className="header-right">
          <span>{userName}</span>
          <button onClick={toggleLocale} className="btn-theme" aria-label="언어 전환">
            {locale === 'ko' ? 'EN' : '한'}
          </button>
          <button onClick={toggleTheme} className="btn-theme" aria-label="테마 전환">
            {theme === 'light' ? '\u{1F319}' : '\u{2600}\u{FE0F}'}
          </button>
          <button onClick={handleLogout} className="btn-logout">{t.logout}</button>
        </div>
      </header>

      <form className="todo-add-form" onSubmit={handleAdd}>
        <input
          type="text"
          placeholder={t.todoTitlePlaceholder}
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          maxLength={200}
          className="todo-input-title"
        />
        <div className="todo-add-row">
          <input
            type="text"
            placeholder={t.todoDescPlaceholder}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            maxLength={1000}
            className="todo-input-desc"
          />
          <input
            type="date"
            value={newDueDate}
            onChange={(e) => setNewDueDate(e.target.value)}
            className="todo-input-date"
          />
          <button type="submit" disabled={!newTitle.trim()} className="btn-add">{t.add}</button>
        </div>
        {addError && <div className="error-message">{addError}</div>}
      </form>

      <div className="todo-tabs">
        <button
          className={`todo-tab ${tab === 'pending' ? 'active' : ''}`}
          onClick={() => setTab('pending')}
        >
          {t.tabPending} <span className="tab-count">{pendingTodos.length}</span>
        </button>
        <button
          className={`todo-tab ${tab === 'completed' ? 'active' : ''}`}
          onClick={() => setTab('completed')}
        >
          {t.tabCompleted} <span className="tab-count">{completedTodos.length}</span>
        </button>
      </div>

      <main>
        {loading ? (
          <p className="todo-empty">{t.loading}</p>
        ) : displayTodos.length === 0 ? (
          <p className="todo-empty">
            {tab === 'pending' ? t.emptyPending : t.emptyCompleted}
          </p>
        ) : (
          <ul className="todo-grid">
            {displayTodos.map((todo) => (
              <li key={todo.id} className={todoClass(todo)}>
                {editingId === todo.id ? (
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
                      <button onClick={() => handleEdit(todo.id)} className="btn-save">{t.save}</button>
                      <button onClick={cancelEdit} className="btn-cancel">{t.cancel}</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="todo-card-body">
                      <div className="todo-card-top">
                        <input
                          type="checkbox"
                          checked={todo.completed}
                          onChange={() => handleToggle(todo.id)}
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
                      <button onClick={() => startEdit(todo)} className="btn-edit">{t.edit}</button>
                      <button onClick={() => handleDelete(todo.id)} className="btn-delete">{t.delete}</button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
