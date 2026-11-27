import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { apiRequest, getStoredToken, SOCKET_SERVER_URL } from '../api/client';
import QuestionAnalyticsCard from '../components/QuestionAnalyticsCard';
import ShareModal from '../components/ShareModal';
import StatusBadge from '../components/StatusBadge';
import { formatDateTime } from '../utils/dateFormat';

export default function SurveyAnalyticsPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [shareOpen, setShareOpen] = useState(false);
  const [liveConnected, setLiveConnected] = useState(false);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await apiRequest(`/surveys/${id}/analytics`);
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return undefined;

    const socket = io(SOCKET_SERVER_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      socket.emit('join:survey', id, (ack) => {
        if (ack?.ok) setLiveConnected(true);
      });
    });

    socket.on('disconnect', () => {
      setLiveConnected(false);
    });

    socket.on('survey:analytics_updated', (updatedAnalytics) => {
      if (updatedAnalytics?.survey?._id === id) {
        setData(updatedAnalytics);
      }
    });

    return () => {
      socket.emit('leave:survey', id);
      socket.disconnect();
    };
  }, [id]);

  function handleExportCsv() {
    if (!data) return;
    const rows = [['Question', 'Type', 'Option / Summary', 'Count', 'Percentage']];
    for (const q of data.questions) {
      if (q.type === 'text') {
        rows.push([q.prompt, q.type, `${q.answeredCount} text responses`, q.answeredCount, `${q.responseRate}%`]);
      } else {
        for (const opt of q.optionsBreakdown) {
          rows.push([q.prompt, q.type, opt.option, opt.count, `${opt.percentage}%`]);
        }
      }
    }
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${data.survey.shareSlug}-analytics.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="container">
        <p className="muted">Aggregating survey responses...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container container-narrow stack">
        <div className="alert alert-error">{error}</div>
        <div>
          <Link to="/dashboard" className="btn btn-secondary">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const { survey, totalResponses, questions } = data;

  return (
    <div className="container stack">
      <div className="row-between">
        <div>
          <div className="row" style={{ marginBottom: '0.4rem' }}>
            <StatusBadge availability={survey.availability} />
            {liveConnected && (
              <span className="badge badge-open" title="Connected to Socket.IO live updates">
                Live Socket.IO
              </span>
            )}
            <span className="hint mono">/s/{survey.shareSlug}</span>
          </div>
          <h1>{survey.title}</h1>
          {survey.description && (
            <p className="muted" style={{ marginBottom: 0 }}>
              {survey.description}
            </p>
          )}
        </div>

        <div className="row">
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadAnalytics}>
            Refresh
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShareOpen(true)}
          >
            Share Link
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportCsv}>
            Export CSV
          </button>
          <Link to={`/surveys/${survey._id}/edit`} className="btn btn-primary btn-sm">
            Edit Survey
          </Link>
        </div>
      </div>

      {survey.isDisabled && (
        <div className="alert alert-error">
          <strong>Survey Disabled by Admin:</strong>{' '}
          {survey.disabledReason || 'Flagged for abusive or policy-violating content.'}
        </div>
      )}

      <div className="grid-3">
        <div className="card card-compact">
          <div className="stat-label">Total Responses</div>
          <div className="stat-value">{totalResponses}</div>
        </div>
        <div className="card card-compact">
          <div className="stat-label">Questions</div>
          <div className="stat-value">{questions.length}</div>
        </div>
        <div className="card card-compact">
          <div className="stat-label">Close Date</div>
          <div style={{ fontWeight: 700, fontSize: '1.05rem', marginTop: '0.35rem' }}>
            {survey.closesAt ? formatDateTime(survey.closesAt) : 'No deadline'}
          </div>
        </div>
      </div>

      <section className="stack">
        <h2 style={{ fontSize: '1.2rem' }}>Question Breakdown (Aggregated Counts &amp; Percentages)</h2>
        {questions.map((question, idx) => (
          <QuestionAnalyticsCard
            key={question.questionId}
            question={question}
            index={idx}
            totalResponses={totalResponses}
          />
        ))}
      </section>

      <ShareModal survey={shareOpen ? survey : null} onClose={() => setShareOpen(false)} />
    </div>
  );
}
