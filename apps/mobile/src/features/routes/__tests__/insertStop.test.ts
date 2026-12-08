import { insertStop } from '../draftStore';

describe('insertStop', () => {
  it('start goes first, end last, a stop just before the end', () => {
    expect(insertStop(['b'], 'a', 'start')).toEqual(['a', 'b']);
    expect(insertStop(['a'], 'z', 'end')).toEqual(['a', 'z']);
    expect(insertStop(['a', 'z'], 'm', 'stop')).toEqual(['a', 'm', 'z']);
    expect(insertStop(['a', 'm', 'z'], 'n', 'stop')).toEqual(['a', 'm', 'n', 'z']);
    expect(insertStop(['a'], 'm', 'stop')).toEqual(['a', 'm']);
  });
});
