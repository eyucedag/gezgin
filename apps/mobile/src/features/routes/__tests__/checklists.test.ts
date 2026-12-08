import { groupChecklists } from '../checklist';

describe('groupChecklists', () => {
  it('orders lists and puts each item under its list in order', () => {
    const lists = [
      { id: 'b', title: 'Belgeler', position: 1 },
      { id: 'a', title: 'Kamp', position: 0 },
    ];
    const items = [
      { id: '2', text: 'Kazık', done: false, position: 1, list_id: 'a' },
      { id: '1', text: 'Çadır', done: true, position: 0, list_id: 'a' },
      { id: '3', text: 'Pasaport', done: false, position: 0, list_id: 'b' },
      { id: '4', text: 'Eski', done: false, position: 0, list_id: null },
    ];
    const g = groupChecklists(lists, items);
    expect(g.map((l) => l.title)).toEqual(['Kamp', 'Belgeler']);
    expect(g[0]?.items.map((i) => i.text)).toEqual(['Çadır', 'Kazık']);
    expect(g[1]?.items.map((i) => i.text)).toEqual(['Pasaport']);
  });
});
