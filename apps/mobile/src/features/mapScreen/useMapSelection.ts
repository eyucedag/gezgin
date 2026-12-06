import { useReducer } from 'react';
import type { MapFriend } from '../map/bridge';

/** What the map tab shows a card for. Only one at a time (owner rule): selecting one replaces the other. */
export type MapSelection =
  | { kind: 'none' }
  | { kind: 'place'; id: string }
  | { kind: 'friend'; friend: MapFriend }
  | { kind: 'emergency'; id: string };

export interface MapSelectionState {
  selection: MapSelection;
  /** "add a place here" crosshair mode: hides every card */
  picking: boolean;
  /** guest tapped a place: show the sign-in prompt */
  guestHint: boolean;
}

export type MapSelectionAction =
  | { type: 'placePress'; id: string; guest: boolean }
  | { type: 'friendPress'; friend: MapFriend | null }
  | { type: 'emergencyPress'; id: string }
  | { type: 'focus'; placeId: string | null }
  | { type: 'startPicking' }
  | { type: 'stopPicking' }
  | { type: 'close' }
  | { type: 'closeEmergency' }
  | { type: 'closeGuestHint' };

export const initialMapSelection: MapSelectionState = { selection: { kind: 'none' }, picking: false, guestHint: false };
const NONE: MapSelection = { kind: 'none' };

export function mapSelectionReducer(state: MapSelectionState, action: MapSelectionAction): MapSelectionState {
  switch (action.type) {
    case 'placePress':
      // Guests see the icons only; tapping one asks to sign in.
      return action.guest ? { ...state, selection: NONE, guestHint: true } : { ...state, selection: { kind: 'place', id: action.id } };
    case 'friendPress':
      return { ...state, selection: action.friend ? { kind: 'friend', friend: action.friend } : NONE };
    case 'emergencyPress':
      return { ...state, selection: { kind: 'emergency', id: action.id } };
    case 'focus':
      return { ...state, picking: false, selection: action.placeId ? { kind: 'place', id: action.placeId } : NONE };
    case 'startPicking':
      return { ...state, picking: true, selection: NONE };
    case 'stopPicking':
      return { ...state, picking: false };
    case 'close':
      return { ...state, selection: NONE };
    case 'closeEmergency':
      return state.selection.kind === 'emergency' ? { ...state, selection: NONE } : state;
    case 'closeGuestHint':
      return { ...state, guestHint: false };
  }
}

/** Selection + picking state of the map tab, with convenience getters for the card that is open. */
export function useMapSelection() {
  const [state, dispatch] = useReducer(mapSelectionReducer, initialMapSelection);
  const s = state.selection;
  return {
    ...state,
    dispatch,
    placeId: s.kind === 'place' ? s.id : null,
    friend: s.kind === 'friend' ? s.friend : null,
    emergencyId: s.kind === 'emergency' ? s.id : null,
  };
}
