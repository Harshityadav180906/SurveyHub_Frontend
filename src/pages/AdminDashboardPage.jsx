import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import StatusBadge from '../components/StatusBadge';
import { formatDateTime } from '../utils/dateFormat';

export default function AdminDashboardPage() {
  const [surveys, setSurveys] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Disable modal state
  const dialogRef = useRef(null);
  const dialogTitleId = useId();
  const [disableTarget, setDisableTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [moderating, setModerating] = useState(false);
  const [modalError, setModalError] = useState('');

  const loadSurveys = useCallback(async (searchValue = '', filterValue = 'all') => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (searchValue.trim()) params.set('search', searchValue.trim());
      if (filterValue !== 'all') params.set('filter', filterValue);
      const data = await apiRequest(`/admin/surveys?${params.toString()}`);
      setSurveys(data.surveys || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSurveys('', 'all');
  }, [loadSurveys]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (disableTarget && !dialog.open) {
      setReason('Abusive or spam content violating SurveyHub guidelines');
      setModalError('');
      dialog.showModal();
    } else if (!disableTarget && dialog.open) {
      dialog.close();
    }
  }, [disableTarget]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    loadSurveys(search, filter);
  }

  async function handleDisableSubmit(e) {
    e.preventDefault();
    if (!disableTarget) return;
    if (!reason.trim()) {
      setModalError('Please specify a reason for disabling this survey.');
      return;
    }
    setModerating(true);
    setModalError('');
    try {
      await apiRequest(`/admin/surveys/${disableTarget._id}/moderation`, {
        method: 'PATCH',
        body: { isDisabled: true, disabledReason: reason.trim() },
      });
      setStatusMessage(`Disabled survey "${disableTarget.title}".`);
      setDisableTarget(null);
      await loadSurveys(search, filter);
    } catch (err) {
      setModalError(err.message);
    } finally {
      setModerating(false);
    }
  }

  async function handleEnableSurvey(survey) {
    setError('');
    try {
      await apiRequest(`/admin/surveys/${survey._id}/moderation`, {
        method: 'PATCH',
        body: { isDisabled: false },
      });
      setStatusMessage(`Re-enabled survey "${survey.title}".`);
      await loadSurveys(search, filter);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="container stack">
      <div>
        <h1>Admin Moderation Console</h1>
        <p className="muted" style={{ marginBottom: 0 }}>
          Review all surveys across SurveyHub and disable abusive or policy-violating polls (RBAC).
        </p>
      </div>

      <search>
        <form onSubmit={handleSearchSubmit} className="card card-compact row">
          <div style={{ flex: '1 1 240px' }}>
            <label htmlFor="admin-search" className="visually-hidden">
              Search surveys by title, description, or slug
            </label>
            <input
              id="admin-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search surveys by title, description, or slug..."
            />
          </div>

          <div style={{ minWidth: '170px' }}>
            <label htmlFor="admin-filter" className="visually-hidden">
              Filter by status
            </label>
            <select
              id="admin-filter"
              value={filter}
              onChange={(e) => {
                const next = e.target.value;
                setFilter(next);
                loadSurveys(search, next);
              }}
            >
              <option value="all">All statuses</option>
              <option value="open">Open</option>
              <option value="disabled">Disabled</option>
              <option value="scheduled">Scheduled</option>
              <option value="closed">Closed</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary">
            Filter
          </button>
        </form>
      </search>

      <div
        role="status"
        aria-live="polite"
        className={statusMessage ? 'alert alert-success' : 'visually-hidden'}
      >
        {statusMessage}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <p className="muted">Loading platform surveys...</p>}

      {!loading && surveys.length === 0 && (
        <div className="card">
          <p className="muted" style={{ marginBottom: 0 }}>
            No surveys match your current filter.
          </p>
        </div>
      )}

      {!loading && surveys.length > 0 && (
        <div className="card table-wrap" style={{ padding: 0 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Survey</th>
                <th>Owner</th>
                <th>Status</th>
                <th>Activity</th>
                <th>Moderation Action</th>
              </tr>
            </thead>
            <tbody>
              {surveys.map((survey) => (
                <tr key={survey._id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{survey.title}</div>
                    <div className="hint mono">/s/{survey.shareSlug}</div>
                    {survey.isDisabled && survey.disabledReason && (
                      <div className="hint" style={{ color: 'var(--danger)', marginTop: '0.25rem' }}>
                        Reason: {survey.disabledReason}
                      </div>
                    )}
                  </td>
                  <td>
                    <div>{survey.owner?.name || 'Unknown'}</div>
                    <div className="hint">{survey.owner?.email}</div>
                  </td>
                  <td>
                    <StatusBadge availability={survey.availability} />
                    <div className="hint" style={{ marginTop: '0.25rem' }}>
                      {formatDateTime(survey.createdAt)}
                    </div>
                  </td>
                  <td className="mono">
                    {survey.questionCount}Q / {survey.responseCount}R
                  </td>
                  <td>
                    <div className="row">
                      <Link
                        to={`/surveys/${survey._id}/analytics`}
                        className="btn btn-secondary btn-sm"
                      >
                        Inspect
                      </Link>
                      {survey.isDisabled ? (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleEnableSurvey(survey)}
                        >
                          Re-enable
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setDisableTarget(survey)}
                        >
                          Disable
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <dialog
        ref={dialogRef}
        className="modal"
        aria-labelledby={dialogTitleId}
        onCancel={(e) => {
          e.preventDefault();
          if (!moderating) setDisableTarget(null);
        }}
      >
        <h1 id={dialogTitleId} style={{ fontSize: '1.25rem' }}>
          Disable Abusive Survey
        </h1>
        <p className="muted">
          Disabling <strong>{disableTarget?.title}</strong> immediately blocks public response
          collection and notifies the survey owner.
        </p>

        {modalError && (
          <div className="alert alert-error" style={{ marginBottom: '1rem' }} role="alert">
            {modalError}
          </div>
        )}

        <form onSubmit={handleDisableSubmit}>
          <div className="form-group">
            <label htmlFor="disable-reason">Moderation reason</label>
            <textarea
              id="disable-reason"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              autoFocus
              disabled={moderating}
              onClick={() => setDisableTarget(null)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-danger" disabled={moderating}>
              {moderating ? 'Disabling...' : 'Disable Survey'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
