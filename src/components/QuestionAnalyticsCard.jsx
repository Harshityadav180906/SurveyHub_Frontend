import { formatDateTime } from '../utils/dateFormat';

const TYPE_BADGE_LABELS = {
  single_choice: 'Single choice',
  multiple_choice: 'Multiple choice',
  text: 'Open text',
};

export default function QuestionAnalyticsCard({ question, index, totalResponses }) {
  return (
    <article className="card stack">
      <div className="row-between">
        <div>
          <span className="hint" style={{ fontWeight: 600 }}>
            Q{index + 1} • {TYPE_BADGE_LABELS[question.type]}
            {question.required ? ' • Required' : ' • Optional'}
          </span>
          <h2 style={{ fontSize: '1.15rem', marginTop: '0.25rem', marginBottom: 0 }}>
            {question.prompt}
          </h2>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="mono" style={{ fontWeight: 700, fontSize: '0.95rem' }}>
            {question.answeredCount} / {totalResponses} answered
          </div>
          <div className="hint">{question.responseRate}% response rate</div>
        </div>
      </div>

      {question.type === 'text' ? (
        question.textAnswers.length === 0 ? (
          <p className="muted" style={{ marginBottom: 0 }}>
            No written responses recorded yet.
          </p>
        ) : (
          <ul className="text-answer-list">
            {question.textAnswers.map((entry, idx) => (
              <li key={idx} className="text-answer-item">
                <p style={{ marginBottom: '0.25rem' }}>{entry.text}</p>
                <span className="hint">{formatDateTime(entry.submittedAt)}</span>
              </li>
            ))}
          </ul>
        )
      ) : (
        <div className="bar-list">
          {question.optionsBreakdown.map((item) => (
            <div key={item.option}>
              <div className="bar-item-head">
                <span style={{ fontWeight: 500 }}>{item.option}</span>
                <span className="bar-stats">
                  {item.count} {item.count === 1 ? 'vote' : 'votes'} ({item.percentage}%)
                </span>
              </div>
              <div
                className="bar-track"
                role="progressbar"
                aria-valuenow={item.percentage}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${item.option}: ${item.count} votes, ${item.percentage}%`}
              >
                <div
                  className="bar-fill"
                  style={{ width: `${Math.min(100, item.percentage)}%` }}
                />
              </div>
              {question.type === 'multiple_choice' && totalResponses > 0 && (
                <div className="hint" style={{ marginTop: '0.15rem' }}>
                  {item.surveyPercentage}% of all respondents selected this option
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
