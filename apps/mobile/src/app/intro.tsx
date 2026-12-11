import { IntroPager } from '../features/intro/IntroPager';
import { useIntroStore } from '../features/intro/introStore';

/** First launch: finishing or skipping flips the root guard, which opens the welcome screen. */
export default function Intro() {
  const markSeen = useIntroStore((s) => s.markSeen);
  return <IntroPager onDone={markSeen} />;
}
