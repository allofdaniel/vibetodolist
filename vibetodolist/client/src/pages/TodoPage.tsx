import { useTheme } from '../hooks/useTheme';
import { useLocale } from '../hooks/useLocale';
import { useAuth } from '../hooks/useAuth';
import { useTodos } from '../hooks/useTodos';
import TodoForm from '../components/TodoForm';
import TodoList from '../components/TodoList';

export default function TodoPage() {
  const { theme, toggleTheme } = useTheme();
  const { locale, toggleLocale, t } = useLocale();
  const { user, logout } = useAuth();
  const { loading, tab, setTab, displayTodos, pendingCount, completedCount, addTodo, updateTodo, toggleTodo, removeTodo } = useTodos();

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
          <button onClick={logout} className="btn-logout">{t.logout}</button>
        </div>
      </header>

      <TodoForm onAdd={addTodo} />

      <div className="todo-tabs">
        <button
          className={`todo-tab ${tab === 'pending' ? 'active' : ''}`}
          onClick={() => setTab('pending')}
        >
          {t.tabPending} <span className="tab-count">{pendingCount}</span>
        </button>
        <button
          className={`todo-tab ${tab === 'completed' ? 'active' : ''}`}
          onClick={() => setTab('completed')}
        >
          {t.tabCompleted} <span className="tab-count">{completedCount}</span>
        </button>
      </div>

      <main>
        <TodoList
          loading={loading}
          tab={tab}
          todos={displayTodos}
          onToggle={toggleTodo}
          onUpdate={updateTodo}
          onDelete={removeTodo}
        />
      </main>
    </div>
  );
}
