import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('owner');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await register({ name, email, password, role });
      navigate(user.role === 'owner' ? '/dashboard' : '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container container-narrow">
      <div className="card stack">
        <div>
          <h1>Create your SurveyHub account</h1>
          <p className="muted" style={{ marginBottom: 0 }}>
            Register as a Survey Owner to build surveys, or as a Respondent to participate.
          </p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="reg-name">Full name</label>
            <input
              id="reg-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <div className="error-msg">Please enter your full name (at least 2 characters).</div>
          </div>

          <div className="form-group">
            <label htmlFor="reg-email">Email address</label>
            <span id="reg-email-hint" className="hint">
              Format: you@example.com
            </span>
            <input
              id="reg-email"
              name="email"
              type="email"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              required
              aria-describedby="reg-email-hint"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <div className="error-msg">Please enter a valid email address.</div>
          </div>

          <div className="form-group">
            <label htmlFor="reg-password">Password</label>
            <span id="reg-pw-hint" className="hint">
              At least 6 characters.
            </span>
            <div className="password-wrapper">
              <input
                id="reg-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={6}
                aria-describedby="reg-pw-hint"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="password-toggle"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            <div className="error-msg">Password must be at least 6 characters long.</div>
          </div>

          <fieldset className="question-fieldset" style={{ marginBottom: '1.25rem' }}>
            <legend>Account role</legend>
            <div className="option-list">
              <div className="option-row">
                <input
                  id="role-owner"
                  type="radio"
                  name="role"
                  value="owner"
                  checked={role === 'owner'}
                  onChange={() => setRole('owner')}
                />
                <label htmlFor="role-owner">
                  Survey Owner — build surveys, share links, and analyze responses
                </label>
              </div>
              <div className="option-row">
                <input
                  id="role-respondent"
                  type="radio"
                  name="role"
                  value="respondent"
                  checked={role === 'respondent'}
                  onChange={() => setRole('respondent')}
                />
                <label htmlFor="role-respondent">
                  Respondent — answer public surveys and track your submissions
                </label>
              </div>
            </div>
          </fieldset>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="hint" style={{ marginBottom: 0 }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
