import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import AppIcon from '../../components/UI/AppIcon';
import { useAuth } from '../../hooks/useAuth';
import './Auth.css';

const initialForm = {
  username: '',
  password: '',
  role: 'viewer',
};

const roleCards = [
  {
    value: 'admin',
    title: 'Admin',
    helper: 'Single-owner control plane access and approval authority.',
    icon: 'admin',
  },
  {
    value: 'analyst',
    title: 'Analyst',
    helper: 'Request access now, then work in Viewer mode until approved.',
    icon: 'analyst',
  },
  {
    value: 'viewer',
    title: 'Viewer',
    helper: 'Create an account directly and enter the Viewer dashboard.',
    icon: 'viewer',
  },
];

function Auth() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState(initialForm);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setMessage('');
    setError('');
  }, [mode, form.role]);

  function updateField(event) {
    setForm((previous) => ({ ...previous, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        const response = await login({ username: form.username, password: form.password });
        const destination = location.state?.from?.pathname || '/dashboard';
        if (response.approval_status === 'pending') {
          setMessage('Request sent for Admin approval. You can continue inside the Viewer dashboard until Analyst access is approved.');
        }
        navigate(destination, { replace: true });
      } else {
        const response = await register(form);
        setMessage(
          response.requested_role === 'analyst'
            ? 'Request sent for Admin approval. You can log in now and continue with Viewer access until approval arrives.'
            : response.requested_role === 'admin'
              ? 'Admin account created successfully. You can log in now.'
              : 'Viewer account created successfully. You can log in now.',
        );
        setMode('login');
        setForm((previous) => ({ ...previous, password: '' }));
      }
    } catch (requestError) {
      setError(requestError.response?.data?.detail || requestError.message || 'Authentication request failed.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className={`auth-wrapper ${mode === 'register' ? 'panel-active' : ''}`}>
        <div className="auth-form-box register-form-box">
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-form__brand">
              <img alt="SentinelAI logo" className="auth-form__logo" src="/logo.svg" />
              <span>SentinelAI</span>
            </div>
            <h1>Create Account</h1>
            <span className="auth-form__subtitle">
              Choose a role card to create your account. Analyst requests can log in immediately with Viewer access.
            </span>

            <div className="auth-role-grid" role="radiogroup" aria-label="Choose a role">
              {roleCards.map((role) => {
                const isSelected = form.role === role.value;
                return (
                  <button
                    key={role.value}
                    aria-pressed={isSelected}
                    className={`auth-role-card ${isSelected ? 'auth-role-card--selected' : ''}`}
                    onClick={() => setForm((previous) => ({ ...previous, role: role.value }))}
                    type="button"
                  >
                    <span className={`auth-role-card__pill ${isSelected ? 'auth-role-card__pill--selected' : ''}`}>{role.title}</span>
                    <span className="auth-role-card__icon">
                      <AppIcon name={role.icon} size={24} />
                    </span>
                    <strong>{role.title}</strong>
                  </button>
                );
              })}
            </div>

            <input
              className="auth-form__input"
              name="username"
              onChange={updateField}
              placeholder="Username"
              required
              value={form.username}
            />

            <div className="auth-form__password">
              <input
                className="auth-form__input"
                minLength="8"
                name="password"
                onChange={updateField}
                placeholder="Password"
                required
                type={showPassword ? 'text' : 'password'}
                value={form.password}
              />
              <button
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="auth-form__password-toggle"
                onClick={() => setShowPassword((value) => !value)}
                type="button"
              >
                <AppIcon name={showPassword ? 'eyeOff' : 'eye'} size={18} />
              </button>
            </div>

            {message ? <div className="auth-form__alert auth-form__alert--success">{message}</div> : null}
            {error ? <div className="auth-form__alert auth-form__alert--danger">{error}</div> : null}

            <button className="auth-form__submit" disabled={isSubmitting} type="submit">
              {isSubmitting ? 'Submitting...' : form.role === 'analyst' ? 'Request Access' : 'Sign Up'}
            </button>

            <div className="mobile-switch">
              <p>Already have an account?</p>
              <button onClick={() => setMode('login')} type="button">
                Sign In
              </button>
            </div>
          </form>
        </div>

        <div className="auth-form-box login-form-box">
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-form__brand">
              <img alt="SentinelAI logo" className="auth-form__logo" src="/logo.svg" />
              <span>Sentinel AI</span>
            </div>
            <h1>Sign In</h1>
            <span className="auth-form__subtitle">Use your existing account to continue into the correct dashboard.</span>

            <input
              className="auth-form__input"
              name="username"
              onChange={updateField}
              placeholder="Username"
              required
              value={form.username}
            />

            <div className="auth-form__password">
              <input
                className="auth-form__input"
                minLength="8"
                name="password"
                onChange={updateField}
                placeholder="Password"
                required
                type={showPassword ? 'text' : 'password'}
                value={form.password}
              />
              <button
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="auth-form__password-toggle"
                onClick={() => setShowPassword((value) => !value)}
                type="button"
              >
                <AppIcon name={showPassword ? 'eyeOff' : 'eye'} size={18} />
              </button>
            </div>

            {message ? <div className="auth-form__alert auth-form__alert--success">{message}</div> : null}
            {error ? <div className="auth-form__alert auth-form__alert--danger">{error}</div> : null}

            <button className="auth-form__submit" disabled={isSubmitting} type="submit">
              {isSubmitting ? 'Submitting...' : 'Sign In'}
            </button>

            <div className="mobile-switch">
              <p>Don't have an account?</p>
              <button onClick={() => setMode('register')} type="button">
                Sign Up
              </button>
            </div>
          </form>
        </div>

        <div className="slide-panel-wrapper">
          <div className="slide-panel">
            <div className="panel-content panel-content-left">
              <img alt="SentinelAI logo" className="panel-content__logo" src="/logo.svg" />
              <h1>Welcome Back!</h1>
              <p>Log in with your credentials, pick up your latest fraud workspace, and continue from where you left off.</p>
              <button className="transparent-btn" onClick={() => setMode('login')} type="button">
                Sign In
              </button>
            </div>
            <div className="panel-content panel-content-right">
              <img alt="SentinelAI logo" className="panel-content__logo" src="/logo.svg" />
              <h1>Hey There!</h1>
              <p>Create a Viewer, Analyst, or Admin account with the same smooth flow as the provided design reference.</p>
              <button className="transparent-btn" onClick={() => setMode('register')} type="button">
                Sign Up
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Auth;
