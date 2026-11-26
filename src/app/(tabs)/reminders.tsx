import { ComingLater } from '@/components/ComingLater';
import { copy } from '@/content/notices';

/** Placeholder until feature 11 (maintenance reminders). */
export default function Reminders() {
  return (
    <ComingLater
      title={copy.tabs.reminders}
      body={copy.remindersPlaceholder}
      icon={{ ios: 'bell', android: 'notifications' }}
    />
  );
}
