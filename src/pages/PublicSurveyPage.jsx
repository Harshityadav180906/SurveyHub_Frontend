import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import { formatDateTime } from '../utils/dateFormat';

export default function PublicSurveyPage() {
  const { slug } = useParams();
  const { user, login, register } = useAuth();

  const [surveyData, setSurveyData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [justSubmittedAt, setJustSubmittedAt] = useState(null);

  // Inline auth dialog for unauthenticated public visitors
  const authDialogRef = useRef(null);
  const authTitleId = useId();
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [authMode, setAuthMode] = useState('register');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const loadSurvey = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/public/surveys/${slug}`);
      setSurveyData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadSurvey();
  }, [loadSurvey, user?._id]);

  useEffect(() => {
    const dialog = authDialogRef.current;
    if (!dialog) return;
    if (authDialogOpen && !dialog.open) {
      dialog.showModal();
    } else if (!authDialogOpen && dialog.open) {
      dialog.close();
    }
  }, [authDialogOpen]);

  function setSingleChoice(questionId, option) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { questionId, selectedOption: option },
    }));
  }

  function toggleMultipleChoice(questionId, option) {
    setAnswers((prev) => {
      const existing = prev[questionId]?.selectedOptions || [];
      const next = existing.includes(option)
        ? existing.filter((o) => o !== option)
        : [...existing, option];
      return {
        ...prev,
        [questionId]: { questionId, selectedOptions: next },
      };
    });
  }

  function setTextAnswer(questionId, textAnswer) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { questionId, textAnswer },
    }));
  }

  function validateClientAnswers(questions) {
    for (const q of questions) {
      if (!q.required) continue;
      const ans = answers[q._id];
      if (q.type === 'single_choice' && !ans?.selectedOption) {
        return `Please select an option for: "${q.prompt}"`;
      }
      if (
        q.type === 'multiple_choice' &&
        (!ans?.selectedOptions || ans.selectedOptions.length === 0)
      ) {
        return `Please choose at least one option for: "${q.prompt}"`;
      }
      if (q.type === 'text' && !ans?.textAnswer?.trim()) {
        return `Please answer: "${q.prompt}"`;
      }
    }
    return null;
  }

  async function submitResponsePayload() {
    if (!surveyData) return;
    const validationError = validateClientAnswers(surveyData.questions);
    if (validationError) {
      setSubmitError(validationError);
      return;
    }

    setSubmitError('');
    setSubmitting(true);
    try {
      const payloadAnswers = surveyData.questions.map((q) => {
        const ans = answers[q._id] || {};
        return {
          questionId: q._id,
          selectedOption: ans.selectedOption || null,
          selectedOptions: ans.selectedOptions || [],
          textAnswer: ans.textAnswer || '',
        };
      });

      const result = await apiRequest(`/public/surveys/${slug}/responses`, {
        method: 'POST',
        body: { answers: payloadAnswers },
      });
      setJustSubmittedAt(result.submittedAt || new Date().toISOString());
      setSurveyData((prev) =>
        prev ? { ...prev, hasResponded: true, submittedAt: result.submittedAt } : prev
      );
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    if (!user) {
      const validationError = validateClientAnswers(surveyData?.questions || []);
      if (validationError) {
        setSubmitError(validationError);
        return;
      }
      setAuthError('');
      setAuthDialogOpen(true);
      return;
    }
    submitResponsePayload();
  }

  async function handleInlineAuth(e) {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      if (authMode === 'login') {
        await login({ email: authEmail, password: authPassword });
      } else {
        await register({
          name: authName,
          email: authEmail,
          password: authPassword,
          role: 'respondent',
        });
      }
      setAuthDialogOpen(false);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="container container-narrow">
        <p className="muted">Loading survey...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container container-narrow stack">
        <div className="alert alert-error">{error}</div>
        <div>
          <Link to="/" className="btn btn-secondary">
            Explore Other Surveys
          </Link>
        </div>
      </div>
    );
  }

  const { survey, questions, hasResponded, submittedAt } = surveyData;
  const isOpen = survey.availability === 'open';

  return (
    <div className="container container-narrow stack">
      <article className="card stack-sm">
        <div className="row-between">
          <StatusBadge availability={survey.availability} />
          <span className="hint">Hosted by {survey.ownerName}</span>
        </div>

        <h1>{survey.title}</h1>
        {survey.description && (
          <p className="muted" style={{ marginBottom: 0 }}>
            {survey.description}
          </p>
        )}

        {(survey.opensAt || survey.closesAt) && (
          <div className="hint">
            {survey.opensAt ? `Opens: ${formatDateTime(survey.opensAt)}` : ''}
            {survey.opensAt && survey.closesAt ? ' • ' : ''}
            {survey.closesAt ? `Closes: ${formatDateTime(survey.closesAt)}` : ''}
          </div>
        )}
      </article>

      {survey.availability === 'disabled' && (
        <div className="alert alert-error" role="alert">
          <strong>This survey has been disabled by an administrator.</strong>
          {survey.disabledReason ? ` Reason: ${survey.disabledReason}` : ''}
        </div>
      )}

      {survey.availability === 'draft' && (
        <div className="alert alert-warning">
          This survey is currently in draft mode and is not accepting responses.
        </div>
      )}

      {survey.availability === 'scheduled' && (
        <div className="alert alert-warning">
          This survey is scheduled to open on <strong>{formatDateTime(survey.opensAt)}</strong>.
        </div>
      )}

      {survey.availability === 'closed' && (
        <div className="alert alert-info">
          This survey closed on <strong>{formatDateTime(survey.closesAt)}</strong> and is no longer
          accepting responses.
        </div>
      )}

      {(hasResponded || justSubmittedAt) && survey.availability !== 'disabled' && (
        <div className="card stack-sm">
          <div className="alert alert-success" role="status">
            <strong>Response recorded.</strong> You have already submitted your response to this
            survey ({formatDateTime(justSubmittedAt || submittedAt)}). Only one response per user is
            permitted.
          </div>
          <div className="row">
            <Link to="/my-responses" className="btn btn-secondary btn-sm">
              View My Responses
            </Link>
            <Link to="/" className="btn btn-ghost btn-sm">
              Explore More Surveys
            </Link>
          </div>
        </div>
      )}

      {isOpen && !hasResponded && !justSubmittedAt && (
        <form onSubmit={handleFormSubmit} className="stack">
          {!user && (
            <div className="alert alert-info row-between">
              <span>
                You can fill out this survey now. Sign in or create a free Respondent account when
                submitting (enforces 1 response per user).
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                  setAuthDialogOpen(true);
                }}
              >
                Sign in
              </button>
            </div>
          )}

          {submitError && (
            <div className="alert alert-error" role="alert">
              {submitError}
            </div>
          )}

          {questions.map((q, idx) => (
            <fieldset key={q._id} className="question-fieldset">
              <legend>
                {idx + 1}. {q.prompt}{' '}
                {q.required ? (
                  <span style={{ color: 'var(--danger)' }} aria-label="required">
                    *
                  </span>
                ) : (
                  <span className="hint" style={{ fontWeight: 400 }}>
                    (optional)
                  </span>
                )}
              </legend>

              {q.type === 'single_choice' && (
                <div className="option-list">
                  {q.options.map((opt, optIdx) => {
                    const inputId = `q-${q._id}-opt-${optIdx}`;
                    return (
                      <div key={opt} className="option-row">
                        <input
                          id={inputId}
                          type="radio"
                          name={`question-${q._id}`}
                          value={opt}
                          checked={answers[q._id]?.selectedOption === opt}
                          onChange={() => setSingleChoice(q._id, opt)}
                        />
                        <label htmlFor={inputId}>{opt}</label>
                      </div>
                    );
                  })}
                </div>
              )}

              {q.type === 'multiple_choice' && (
                <div className="option-list">
                  {q.options.map((opt, optIdx) => {
                    const inputId = `q-${q._id}-opt-${optIdx}`;
                    const selected = answers[q._id]?.selectedOptions || [];
                    return (
                      <div key={opt} className="option-row">
                        <input
                          id={inputId}
                          type="checkbox"
                          name={`question-${q._id}`}
                          value={opt}
                          checked={selected.includes(opt)}
                          onChange={() => toggleMultipleChoice(q._id, opt)}
                        />
                        <label htmlFor={inputId}>{opt}</label>
                      </div>
                    );
                  })}
                </div>
              )}

              {q.type === 'text' && (
                <div className="form-group" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
                  <label htmlFor={`q-${q._id}-text`} className="visually-hidden">
                    {q.prompt}
                  </label>
                  <textarea
                    id={`q-${q._id}-text`}
                    required={q.required}
                    value={answers[q._id]?.textAnswer || ''}
                    onChange={(e) => setTextAnswer(q._id, e.target.value)}
                    placeholder="Type your response here..."
                  />
                </div>
              )}
            </fieldset>
          ))}

          <div className="row-between">
            <span className="hint">
              {user ? `Submitting as ${user.name} (${user.email})` : 'Account required on submit'}
            </span>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? 'Submitting...'
                : user
                  ? 'Submit Response'
                  : 'Sign in & Submit Response'}
            </button>
          </div>
        </form>
      )}

      <dialog
        ref={authDialogRef}
        className="modal"
        aria-labelledby={authTitleId}
        onCancel={(e) => {
          e.preventDefault();
          if (!authBusy) setAuthDialogOpen(false);
        }}
      >
        <h1 id={authTitleId} style={{ fontSize: '1.25rem' }}>
          {authMode === 'login' ? 'Sign in to submit' : 'Quick Respondent Sign-up'}
        </h1>
        <p className="muted">
          SurveyHub verifies your account to enforce one response per user per survey. Your current
          answers will stay intact.
        </p>

        <div className="row" style={{ marginBottom: '1rem' }}>
          <button
            type="button"
            className={`btn btn-sm ${authMode === 'register' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              setAuthMode('register');
              setAuthError('');
            }}
          >
            New Respondent
          </button>
          <button
            type="button"
            className={`btn btn-sm ${authMode === 'login' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              setAuthMode('login');
              setAuthError('');
            }}
          >
            Existing Account
          </button>
        </div>

        {authError && (
          <div className="alert alert-error" style={{ marginBottom: '1rem' }} role="alert">
            {authError}
          </div>
        )}

        <form onSubmit={handleInlineAuth}>
          {authMode === 'register' && (
            <div className="form-group">
              <label htmlFor="inline-name">Full name</label>
              <input
                id="inline-name"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="inline-email">Email address</label>
            <input
              id="inline-email"
              type="email"
              autoComplete="email"
              required
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="inline-password">Password</label>
            <input
              id="inline-password"
              type="password"
              autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={6}
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
            />
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={authBusy}
              onClick={() => setAuthDialogOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={authBusy}>
              {authBusy
                ? 'Please wait...'
                : authMode === 'login'
                  ? 'Sign in'
                  : 'Create Respondent Account'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
