import { useId } from 'react';

const QUESTION_TYPE_LABELS = {
  single_choice: 'Single choice (radio)',
  multiple_choice: 'Multiple choice (checkboxes)',
  text: 'Open text',
};

export default function QuestionBuilderCard({
  question,
  index,
  total,
  onChange,
  onMove,
  onRemove,
}) {
  const baseId = useId();
  const isChoice = question.type === 'single_choice' || question.type === 'multiple_choice';

  function handleTypeChange(nextType) {
    const nextOptions =
      nextType === 'text'
        ? []
        : question.options && question.options.length >= 2
          ? question.options
          : ['Option 1', 'Option 2'];
    onChange({ ...question, type: nextType, options: nextOptions });
  }

  function handleOptionChange(optIndex, value) {
    const updated = [...question.options];
    updated[optIndex] = value;
    onChange({ ...question, options: updated });
  }

  function handleAddOption() {
    onChange({
      ...question,
      options: [...question.options, `Option ${question.options.length + 1}`],
    });
  }

  function handleRemoveOption(optIndex) {
    if (question.options.length <= 2) return;
    onChange({
      ...question,
      options: question.options.filter((_, idx) => idx !== optIndex),
    });
  }

  return (
    <fieldset className="question-fieldset">
      <legend>Question {index + 1}</legend>

      <div className="row-between" style={{ marginBottom: '1rem' }}>
        <span className="hint">{QUESTION_TYPE_LABELS[question.type]}</span>
        <div className="row">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={index === 0}
            onClick={() => onMove(index, -1)}
          >
            Move up
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={index === total - 1}
            onClick={() => onMove(index, 1)}
          >
            Move down
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--danger)' }}
            disabled={total <= 1}
            onClick={() => onRemove(index)}
          >
            Remove
          </button>
        </div>
      </div>

      <div className="form-group">
        <label htmlFor={`${baseId}-prompt`}>Question prompt</label>
        <input
          id={`${baseId}-prompt`}
          type="text"
          required
          value={question.prompt}
          onChange={(e) => onChange({ ...question, prompt: e.target.value })}
          placeholder="Ask your question clearly..."
        />
      </div>

      <div className="grid-2">
        <div className="form-group">
          <label htmlFor={`${baseId}-type`}>Question type</label>
          <select
            id={`${baseId}-type`}
            value={question.type}
            onChange={(e) => handleTypeChange(e.target.value)}
          >
            <option value="single_choice">Single choice</option>
            <option value="multiple_choice">Multiple choice</option>
            <option value="text">Text</option>
          </select>
        </div>

        <div className="form-group" style={{ justifyContent: 'flex-end' }}>
          <div className="option-row" style={{ marginTop: '1.35rem' }}>
            <input
              id={`${baseId}-required`}
              type="checkbox"
              checked={question.required}
              onChange={(e) => onChange({ ...question, required: e.target.checked })}
            />
            <label htmlFor={`${baseId}-required`}>Required question</label>
          </div>
        </div>
      </div>

      {isChoice && (
        <div className="stack-sm">
          <span className="field-label">Answer options (minimum 2)</span>
          {question.options.map((opt, optIdx) => (
            <div key={optIdx} className="row" style={{ alignItems: 'center' }}>
              <label
                htmlFor={`${baseId}-opt-${optIdx}`}
                className="visually-hidden"
              >
                Option {optIdx + 1}
              </label>
              <input
                id={`${baseId}-opt-${optIdx}`}
                type="text"
                required
                value={opt}
                onChange={(e) => handleOptionChange(optIdx, e.target.value)}
                placeholder={`Option ${optIdx + 1}`}
                style={{ flex: 1 }}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={question.options.length <= 2}
                onClick={() => handleRemoveOption(optIdx)}
                aria-label={`Remove option ${optIdx + 1}`}
              >
                Delete
              </button>
            </div>
          ))}
          <div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleAddOption}
            >
              + Add option
            </button>
          </div>
        </div>
      )}
    </fieldset>
  );
}
