import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client';
import QuestionBuilderCard from '../components/QuestionBuilderCard';
import { fromDateTimeLocalValue, toDateTimeLocalValue } from '../utils/dateFormat';

function makeEmptyQuestion(type = 'single_choice') {
  return {
    _id: null,
    prompt: '',
    type,
    options: type === 'text' ? [] : ['Option 1', 'Option 2'],
    required: true,
  };
}

export default function SurveyBuilderPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('published');
  const [opensAt, setOpensAt] = useState('');
  const [closesAt, setClosesAt] = useState('');
  const [questions, setQuestions] = useState([makeEmptyQuestion('single_choice')]);

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEditing) return;
    let cancelled = false;
    setLoading(true);
    apiRequest(`/surveys/${id}`)
      .then((data) => {
        if (cancelled) return;
        const s = data.survey;
        setTitle(s.title || '');
        setDescription(s.description || '');
        setStatus(s.status || 'published');
        setOpensAt(toDateTimeLocalValue(s.opensAt));
        setClosesAt(toDateTimeLocalValue(s.closesAt));
        setQuestions(
          data.questions && data.questions.length > 0
            ? data.questions.map((q) => ({
                _id: q._id,
                prompt: q.prompt,
                type: q.type,
                options: q.options || [],
                required: q.required,
              }))
            : [makeEmptyQuestion('single_choice')]
        );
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
  }, [id, isEditing]);

  function handleQuestionChange(index, updated) {
    setQuestions((prev) => prev.map((q, idx) => (idx === index ? updated : q)));
  }

  function handleMoveQuestion(index, delta) {
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= questions.length) return;
    setQuestions((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, moved);
      return copy;
    });
  }

  function handleRemoveQuestion(index) {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleAddQuestion(type) {
    setQuestions((prev) => [...prev, makeEmptyQuestion(type)]);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (opensAt && closesAt && new Date(closesAt) <= new Date(opensAt)) {
      setError('Close date must be later than open date.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        status,
        opensAt: fromDateTimeLocalValue(opensAt),
        closesAt: fromDateTimeLocalValue(closesAt),
        questions: questions.map((q) => ({
          _id: q._id,
          prompt: q.prompt.trim(),
          type: q.type,
          options:
            q.type === 'text'
              ? []
              : q.options.map((o) => o.trim()).filter(Boolean),
          required: q.required,
        })),
      };

      if (isEditing) {
        await apiRequest(`/surveys/${id}`, { method: 'PUT', body: payload });
      } else {
        await apiRequest('/surveys', { method: 'POST', body: payload });
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="container container-narrow">
        <p className="muted">Loading survey builder...</p>
      </div>
    );
  }

  return (
    <div className="container container-narrow stack">
      <div className="row-between">
        <div>
          <h1>{isEditing ? 'Edit Survey' : 'Create New Survey'}</h1>
          <p className="muted" style={{ marginBottom: 0 }}>
            Configure survey availability dates and mix single-choice, multiple-choice, and text questions.
          </p>
        </div>
        <Link to="/dashboard" className="btn btn-secondary btn-sm">
          Back to Dashboard
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="stack">
        <section className="card">
          <h2 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>Survey Details &amp; Schedule</h2>

          <div className="form-group">
            <label htmlFor="survey-title">Survey title</label>
            <input
              id="survey-title"
              type="text"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Product Roadmap Poll Q4"
            />
            <div className="error-msg">Title must be at least 3 characters.</div>
          </div>

          <div className="form-group">
            <label htmlFor="survey-desc">Description (optional)</label>
            <textarea
              id="survey-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly explain the purpose of this survey..."
            />
          </div>

          <div className="grid-3">
            <div className="form-group">
              <label htmlFor="survey-status">Visibility</label>
              <select
                id="survey-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="published">Published (accepts responses)</option>
                <option value="draft">Draft (hidden from public)</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="survey-opens">Open date (optional)</label>
              <input
                id="survey-opens"
                type="datetime-local"
                value={opensAt}
                onChange={(e) => setOpensAt(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="survey-closes">Close date (optional)</label>
              <input
                id="survey-closes"
                type="datetime-local"
                value={closesAt}
                onChange={(e) => setClosesAt(e.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="stack">
          <div className="row-between">
            <h2 style={{ fontSize: '1.15rem', marginBottom: 0 }}>
              Questions ({questions.length})
            </h2>
            <div className="row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleAddQuestion('single_choice')}
              >
                + Single Choice
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleAddQuestion('multiple_choice')}
              >
                + Multiple Choice
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleAddQuestion('text')}
              >
                + Text
              </button>
            </div>
          </div>

          {questions.map((question, idx) => (
            <QuestionBuilderCard
              key={question._id || `new-${idx}`}
              question={question}
              index={idx}
              total={questions.length}
              onChange={(updated) => handleQuestionChange(idx, updated)}
              onMove={handleMoveQuestion}
              onRemove={handleRemoveQuestion}
            />
          ))}
        </section>

        <div className="row-between">
          <Link to="/dashboard" className="btn btn-secondary">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving
              ? 'Saving...'
              : isEditing
                ? 'Save Survey Changes'
                : 'Publish Survey'}
          </button>
        </div>
      </form>
    </div>
  );
}
