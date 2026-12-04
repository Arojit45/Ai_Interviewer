import { Badge } from '../ui/Badge';
import { getSessionStatusMeta } from '../../utils/formatters';

export function SessionStatusBadge({ status }) {
  const meta = getSessionStatusMeta(status);
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}
