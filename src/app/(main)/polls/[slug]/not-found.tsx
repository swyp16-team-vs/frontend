import { CourtShell } from '@/components/poll/court/shell';
import { PollGone } from '@/components/poll/poll-jury';

export default function PollNotFound() {
  return (
    <CourtShell>
      <PollGone reason="missing" />
    </CourtShell>
  );
}
