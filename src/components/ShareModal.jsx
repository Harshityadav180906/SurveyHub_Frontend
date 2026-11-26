import { useEffect, useId, useRef, useState } from 'react';
import { getPublicSurveyUrl } from '../utils/dateFormat';

export default function ShareModal({ survey, onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const inputId = useId();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (survey && !dialog.open) {
      setCopied(false);
      dialog.showModal();
    } else if (!survey && dialog.open) {
      dialog.close();
    }
  }, [survey]);

  if (!survey) {
    return <dialog ref={dialogRef} className="modal" />;
  }

  const shareUrl = getPublicSurveyUrl(survey.shareSlug);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <h1 id={titleId} style={{ fontSize: '1.25rem' }}>
        Share Survey
      </h1>
      <p className="muted">
        Anyone with this link can view <strong>{survey.title}</strong> and submit one response.
      </p>

      <div className="form-group">
        <label htmlFor={inputId}>Public response link</label>
        <input
          id={inputId}
          type="text"
          readOnly
          value={shareUrl}
          onFocus={(e) => e.target.select()}
        />
      </div>

      <div role="status" aria-live="polite" className="hint">
        {copied ? 'Link copied to clipboard.' : ''}
      </div>

      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Close
        </button>
        <button type="button" className="btn btn-primary" autoFocus onClick={handleCopy}>
          {copied ? 'Copied' : 'Copy Link'}
        </button>
      </div>
    </dialog>
  );
}
