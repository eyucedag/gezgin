import type { ViewStyle } from 'react-native';

/** Content column for tablets / wide screens: full width on phones, centred and at most 720 wide on tablets. */
export const READABLE: ViewStyle = { width: '100%', maxWidth: 720, alignSelf: 'center' };
