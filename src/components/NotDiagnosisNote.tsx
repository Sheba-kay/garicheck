import { copy } from '@/content/notices';

import { Notice } from './Notice';

/** "Information, not a diagnosis." Place it on every results screen (spec 0002, AC-6). */
export function NotDiagnosisNote() {
  return <Notice tone="info" body={copy.notDiagnosis} icon={{ ios: 'stethoscope', android: 'medical_information' }} />;
}
