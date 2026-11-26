import { AVAILABILITY_META } from '../utils/dateFormat';

export default function StatusBadge({ availability }) {
  const meta = AVAILABILITY_META[availability] || AVAILABILITY_META.closed;
  return <span className={`badge ${meta.className}`}>{meta.label}</span>;
}
