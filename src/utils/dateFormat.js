export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function toDateTimeLocalValue(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function fromDateTimeLocalValue(localValue) {
  if (!localValue) return null;
  const date = new Date(localValue);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function getPublicSurveyUrl(shareSlug) {
  return `${window.location.origin}/s/${shareSlug}`;
}

export const AVAILABILITY_META = {
  open: { label: 'Open', className: 'badge-open' },
  scheduled: { label: 'Scheduled', className: 'badge-scheduled' },
  closed: { label: 'Closed', className: 'badge-closed' },
  draft: { label: 'Draft', className: 'badge-draft' },
  disabled: { label: 'Disabled', className: 'badge-disabled' },
};
