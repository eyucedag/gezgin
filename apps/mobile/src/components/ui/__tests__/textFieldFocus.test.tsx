import '../../../lib/i18n';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ScrollToInputContext } from '../Screen';
import { TextField } from '../TextField';

describe('TextField focus', () => {
  it("calls the caller's onFocus and asks the screen to scroll the field above the keyboard", async () => {
    const onFocus = jest.fn();
    const scrollTo = jest.fn();
    await render(
      <ScrollToInputContext.Provider value={scrollTo}>
        <TextField label="Yeni paylaşım" value="" onChangeText={() => undefined} onFocus={onFocus} />
      </ScrollToInputContext.Provider>,
    );
    await fireEvent(screen.getByLabelText('Yeni paylaşım'), 'focus');
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });

  it('works outside a scrolling screen too', async () => {
    const onFocus = jest.fn();
    await render(<TextField label="Ara" value="" onChangeText={() => undefined} onFocus={onFocus} />);
    await fireEvent(screen.getByLabelText('Ara'), 'focus');
    expect(onFocus).toHaveBeenCalledTimes(1);
  });
});
