import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import { formatDateTime } from '../utils/dateFormat';

export default function HomePage() {
  const { user } = useAuth();
  const [surveys, setSurveys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    apiRequest('/public/surveys', { token: null })
      .then((data) => {
        if (!cancelled) setSurveys(data.surveys || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="container stack">
      <section className="hero">
        <h1>Build surveys, share links, and analyze results in real time.</h1>
        <p className="hero-sub">
          SurveyHub gives survey owners a clean builder with single-choice, multiple-choice, and
          open-text questions, strict one-response-per-user public links, and instant aggregation
          analytics.
        </p>

        <div className="row" style={{ marginTop: '1.25rem' }}>
          {user ? (
            <>
              {(user.role === 'owner' || user.role === 'admin') && (
                <Link to="/surveys/new" className="btn btn-primary">
                  Create a Survey
                </Link>
              )}
              {user.role === 'admin' && (
                <Link to="/admin" className="btn btn-secondary">
                  Open Admin Moderation
                </Link>
              )}
              <Link to="/my-responses" className="btn btn-secondary">
                View My Responses
              </Link>
            </>
          ) : (
            <>
              <Link to="/register" className="btn btn-primary">
                Get Started Free
              </Link>
              <Link to="/login" className="btn btn-secondary">
                Sign In
              </Link>
            </>
          )}
        </div>
      </section>

      <section className="stack">
        <div className="row-between">
          <h2>Public Surveys &amp; Polls</h2>
          <span className="hint">One response allowed per user per survey</span>
        </div>

        {loading && <p className="muted">Loading public surveys...</p>}
        {error && <div className="alert alert-error">{error}</div>}

        {!loading && !error && surveys.length === 0 && (
          <div className="card">
            <p className="muted" style={{ marginBottom: 0 }}>
              No published surveys yet. Sign in as a Survey Owner to create the first one.
            </p>
          </div>
        )}

        <div className="grid-2">
          {surveys.map((survey) => (
            <article key={survey._id} className="card stack-sm">
              <div className="row-between">
                <StatusBadge availability={survey.availability} />
                <span className="hint mono">
                  {survey.questionCount} {survey.questionCount === 1 ? 'question' : 'questions'} •{' '}
                  {survey.responseCount} {survey.responseCount === 1 ? 'response' : 'responses'}
                </span>
              </div>

              <h3 style={{ fontSize: '1.15rem', marginBottom: 0 }}>{survey.title}</h3>
              {survey.description && (
                <p className="muted" style={{ marginBottom: 0 }}>
                  {survey.description}
                </p>
              )}

              <div className="hint">
                By {survey.ownerName}
                {survey.closesAt ? ` • Closes ${formatDateTime(survey.closesAt)}` : ''}
              </div>

              <div style={{ marginTop: '0.35rem' }}>
                <Link to={`/s/${survey.shareSlug}`} className="btn btn-primary btn-sm">
                  {survey.availability === 'open' ? 'Take Survey' : 'View Survey'}
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
