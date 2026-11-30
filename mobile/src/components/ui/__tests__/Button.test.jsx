import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import Button from '../Button';

describe('Button', () => {
  test('renders its label and handles presses', async () => {
    const onPress = jest.fn();
    const view = await render(<Button onPress={onPress}>Pay now</Button>);
    await fireEvent.press(view.getByRole('button', { name: 'Pay now' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('disabled and loading buttons do not fire presses', async () => {
    const onPress = jest.fn();
    const view = await render(<Button onPress={onPress} disabled>Continue</Button>);
    const button = view.getByRole('button', { name: 'Continue' });
    expect(button.props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();

    await view.rerender(<Button onPress={onPress} loading>Continue</Button>);
    await fireEvent.press(view.getByRole('button', { name: 'Continue' }));
    expect(onPress).not.toHaveBeenCalled();
  });

  test('supports an explicit accessibility label', async () => {
    const view = await render(<Button accessibilityLabel="Pay KSh 50 via M-Pesa">Pay</Button>);
    expect(view.getByRole('button', { name: 'Pay KSh 50 via M-Pesa' })).toBeTruthy();
  });
});
