import React from 'react';
import { render } from '@testing-library/react-native';
import { Text } from 'react-native';
import Screen from '../Screen';

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaView: View,
    SafeAreaProvider: View,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ canGoBack: () => true, goBack: jest.fn() }),
}));

describe('Screen', () => {
  test('renders title, subtitle and children', async () => {
    const view = await render(
      <Screen title="Payments" subtitle="M-Pesa payments">
        <Text>Payment history</Text>
      </Screen>,
    );
    expect(view.getByText('Payments')).toBeTruthy();
    expect(view.getByText('M-Pesa payments')).toBeTruthy();
    expect(view.getByText('Payment history')).toBeTruthy();
  });

  test('shows a back button when navigation supports it', async () => {
    const view = await render(<Screen title="Payments"><Text>Body</Text></Screen>);
    expect(view.getByRole('button', { name: 'Go back' })).toBeTruthy();
  });

  test('renders loading and error states instead of children', async () => {
    const view = await render(
      <Screen title="Payments" loading><Text>Hidden</Text></Screen>,
    );
    expect(view.queryByText('Hidden')).toBeNull();

    await view.rerender(<Screen title="Payments" error="Could not load"><Text>Hidden</Text></Screen>);
    expect(view.getByText('Could not load')).toBeTruthy();
  });
});
