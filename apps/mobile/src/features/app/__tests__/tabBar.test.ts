import { tabBarState } from '../AppTabBar';

jest.mock('../../messages/api', () => ({ useUnreadMessages: () => 0 }));

describe('tab bar visibility', () => {
  it('shows on tab screens with the right tab active', () => {
    expect(tabBarState(['(tabs)', 'explore'], 'index')).toEqual({ visible: true, active: 'explore' });
    expect(tabBarState(['(tabs)'], 'routes')).toEqual({ visible: true, active: 'index' });
  });
  it('stays on pushed pages, keeping the last tab active', () => {
    expect(tabBarState(['u', '[username]'], 'explore')).toEqual({ visible: true, active: 'explore' });
    expect(tabBarState(['route', '[id]'], 'routes').visible).toBe(true);
  });
  it('hides on chats, sign-in and modal sheets', () => {
    for (const s of [['chat', '[id]'], ['(auth)', 'welcome'], ['search'], ['sos-light'], ['post-edit']]) expect(tabBarState(s, 'index').visible).toBe(false);
  });
});
