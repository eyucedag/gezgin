import { ROUTE_STOP_TYPES } from '@gezgin/shared';
import { stopRole } from './draftStore';

/** "Başlangıç" / "Bitiş" for the endpoints, the stop type for the points between them ('' when unknown). */
export function stopCaption(stopType: string, i: number, count: number, tr: (key: string) => string): string {
  const role = stopRole(i, count);
  if (role !== 'middle') return tr(role === 'start' ? 'routes.start' : 'routes.end');
  return (ROUTE_STOP_TYPES as readonly string[]).includes(stopType) ? tr(`routes.stopTypes.${stopType}`) : '';
}
