import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useTheme } from '../hooks/useTheme';
import { useLocale } from '../hooks/useLocale';
import type { AxiosError } from 'axios';

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function hasMinLength(pw: string) {
  return pw.length >= 8;
}

function hasLetterAndNumber(pw: string) {
  return /[a-zA-Z]/.test(pw) && /[0-9]/.test(pw);
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { locale, toggleLocale, t } = useLocale();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false, name: false });

  const emailValid = isValidEmail(email);
  const pwLenValid = hasMinLength(password);
  const pwCharValid = hasLetterAndNumber(password);
  const nameValid = name.trim().length > 0;
  const allValid = emailValid && pwLenValid && pwCharValid && nameValid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allValid) return;
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/register', { email, password, name: name.trim() });
      navigate('/login');
    } catch (err) {
      const axiosErr = err as AxiosError<{ error: { code: string; message: string } }>;
      setError(axiosErr.response?.data?.error?.message || t.registerFailed);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-float-buttons">
        <button onClick={toggleLocale} className="btn-theme" aria-label="언어 전환">
          {locale === 'ko' ? 'EN' : '한'}
        </button>
        <button onClick={toggleTheme} className="btn-theme" aria-label="테마 전환">
          {theme === 'light' ? '\u{1F319}' : '\u{2600}\u{FE0F}'}
        </button>
      </div>
      <div className="auth-card">
        <h1>{t.register}</h1>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">{t.email}</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, email: true }))}
              maxLength={100}
              autoComplete="email"
            />
            {touched.email && (
              <span className={emailValid ? 'valid' : 'invalid'}>
                {emailValid ? t.emailValid : t.emailInvalid}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="password">{t.password}</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, password: true }))}
              autoComplete="new-password"
            />
            {touched.password && (
              <>
                <span className={pwLenValid ? 'valid' : 'invalid'}>
                  {pwLenValid ? t.pwLenValid : t.pwLenInvalid}
                </span>
                <span className={pwCharValid ? 'valid' : 'invalid'}>
                  {pwCharValid ? t.pwCharValid : t.pwCharInvalid}
                </span>
              </>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="name">{t.name}</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, name: true }))}
              maxLength={50}
              autoComplete="name"
            />
            {touched.name && !nameValid && (
              <span className="invalid">{t.nameRequired}</span>
            )}
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" disabled={!allValid || loading}>
            {loading ? t.registering : t.registerSubmit}
          </button>
        </form>

        <p className="auth-link">
          {t.hasAccount} <Link to="/login">{t.login}</Link>
        </p>
      </div>
    </div>
  );
}
