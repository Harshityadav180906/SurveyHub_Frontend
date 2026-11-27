import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { apiRequest, getStoredToken, SOCKET_SERVER_URL } from '../api/client';
import ConfirmDialog from '../components/ConfirmDialog';
import ShareModal from '../components/ShareModal';
import StatusBadge from '../components/StatusBadge';
import { formatDateTime } from '../utils/dateFormat';

export default function DashboardPage() {
  const [surveys, setSurveys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [shareTarget, setShareTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadSurveys = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/surveys');
      setSurveys(data.surveys || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSurveys();
  }, [loadSurveys]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return undefined;

    const socket = io(SOCKET_SERVER_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('survey:response_count_updated', ({ surveyId, totalResponses }) => {
      setSurveys((prev) =>
        prev.map((s) => (s._id === surveyId ? { ...s, responseCount: totalResponses } : s))
      );
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/surveys/${deleteTarget._id}`, { method: 'DELETE' });
      setSurveys((prev) => prev.filter((s) => s._id !== deleteTarget._id));
      setStatusMessage(`Deleted survey "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const totalSurveys = surveys.length;
  const openSurveys = surveys.filter((s) => s.availability === 'open').length;
  const totalResponses = surveys.reduce((sum, s) => sum + (s.responseCount || 0), 0);

  return (
    <div className="container stack">
      <div className="row-between">
        <div>
          <h1>Survey Owner Dashboard</h1>
          <p className="muted" style={{ marginBottom: 0 }}>
            Create surveys, configure open/close windows, share links, and inspect results.
          </p>
        </div>
        <Link to="/surveys/new" className="btn btn-primary">
          + Create Survey
        </Link>
      </div>

      <div className="grid-3">
        <div className="card card-compact">
          <div className="stat-label">Your Surveys</div>
          <div className="stat-value">{totalSurveys}</div>
        </div>
        <div className="card card-compact">
          <div className="stat-label">Currently Open</div>
          <div className="stat-value">{openSurveys}</div>
        </div>
        <div className="card card-compact">
          <div className="stat-label">Total Responses</div>
          <div className="stat-value">{totalResponses}</div>
        </div>
      </div>

      <div role="status" aria-live="polite" className={statusMessage ? 'alert alert-success' : 'visually-hidden'}>
        {statusMessage}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <p className="muted">Loading your surveys...</p>}

      {!loading && surveys.length === 0 && (
        <div className="card stack-sm">
          <h2 style={{ fontSize: '1.15rem' }}>No surveys created yet</h2>
          <p className="muted" style={{ marginBottom: 0 }}>
            Build your first poll or multi-question survey to generate a shareable link.
          </p>
          <div>
            <Link to="/surveys/new" className="btn btn-primary">
              Build First Survey
            </Link>
          </div>
        </div>
      )}

      <div className="stack">
        {surveys.map((survey) => (
          <article key={survey._id} className="card stack-sm">
            <div className="row-between">
              <div className="row">
                <StatusBadge availability={survey.availability} />
                <span className="hint mono">
                  /s/{survey.shareSlug}
                </span>
              </div>
              <span className="mono" style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                {survey.questionCount} questions • {survey.responseCount} responses
              </span>
            </div>

            <h2 style={{ fontSize: '1.2rem', marginBottom: 0 }}>{survey.title}</h2>
            {survey.description && (
              <p className="muted" style={{ marginBottom: 0 }}>
                {survey.description}
              </p>
            )}

            {survey.isDisabled && (
              <div className="alert alert-error">
                <strong>Disabled by Admin:</strong>{' '}
                {survey.disabledReason || 'Flagged for policy violation.'}
              </div>
            )}

            <div className="hint">
              Opens: {survey.opensAt ? formatDateTime(survey.opensAt) : 'Immediately'} • Closes:{' '}
              {survey.closesAt ? formatDateTime(survey.closesAt) : 'No close date'}
            </div>

            <div className="row" style={{ marginTop: '0.35rem' }}>
              <Link to={`/surveys/${survey._id}/analytics`} className="btn btn-primary btn-sm">
                Analyze Results
              </Link>
              <Link to={`/surveys/${survey._id}/edit`} className="btn btn-secondary btn-sm">
                Edit Builder
              </Link>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShareTarget(survey)}
              >
                Share Link
              </button>
              <Link to={`/s/${survey.shareSlug}`} className="btn btn-ghost btn-sm">
                Preview Public Page
              </Link>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ color: 'var(--danger)' }}
                onClick={() => setDeleteTarget(survey)}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>

      <ShareModal survey={shareTarget} onClose={() => setShareTarget(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this survey?"
        message={
          deleteTarget
            ? `Deleting "${deleteTarget.title}" permanently removes all questions and ${deleteTarget.responseCount} collected responses.`
            : ''
        }
        confirmLabel="Delete Survey"
        destructive
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
