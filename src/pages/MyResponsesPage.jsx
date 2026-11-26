import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import StatusBadge from '../components/StatusBadge';
import { formatDateTime } from '../utils/dateFormat';

export default function MyResponsesPage() {
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    apiRequest('/responses/mine')
      .then((data) => {
        if (!cancelled) setResponses(data.responses || []);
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
    <div className="container container-narrow stack">
      <div>
        <h1>My Submitted Responses</h1>
        <p className="muted" style={{ marginBottom: 0 }}>
          A record of every survey you have participated in.
        </p>
      </div>

      {loading && <p className="muted">Loading your responses...</p>}
      {error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && responses.length === 0 && (
        <div className="card stack-sm">
          <p className="muted" style={{ marginBottom: 0 }}>
            You haven&apos;t submitted any survey responses yet.
          </p>
          <div>
            <Link to="/" className="btn btn-primary btn-sm">
              Browse Open Surveys
            </Link>
          </div>
        </div>
      )}

      <div className="stack">
        {responses.map((item) => (
          <article key={item._id} className="card stack-sm">
            {item.survey ? (
              <>
                <div className="row-between">
                  <StatusBadge availability={item.survey.availability} />
                  <span className="hint">Submitted {formatDateTime(item.submittedAt)}</span>
                </div>
                <h2 style={{ fontSize: '1.15rem', marginBottom: 0 }}>{item.survey.title}</h2>
                <div className="row-between">
                  <span className="hint mono">{item.answerCount} questions answered</span>
                  <Link to={`/s/${item.survey.shareSlug}`} className="btn btn-secondary btn-sm">
                    View Survey Status
                  </Link>
                </div>
              </>
            ) : (
              <p className="muted" style={{ marginBottom: 0 }}>
                Survey was removed by its owner • Submitted {formatDateTime(item.submittedAt)}
              </p>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
