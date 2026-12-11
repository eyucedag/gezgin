import { router } from 'expo-router';
import { IntroPager } from '../features/intro/IntroPager';

/** The same intro, opened again from Settings. */
export default function Tour() {
  return <IntroPager onDone={() => router.back()} />;
}
