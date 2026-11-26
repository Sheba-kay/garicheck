import { ComingLater } from '@/components/ComingLater';
import { copy } from '@/content/notices';

/** Placeholder until feature 10 (scan history). */
export default function History() {
  return (
    <ComingLater
      title={copy.tabs.history}
      body={copy.historyPlaceholder}
      icon={{ ios: 'clock.arrow.circlepath', android: 'history' }}
    />
  );
}
