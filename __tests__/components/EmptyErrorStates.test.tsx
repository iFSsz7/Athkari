import { fireEvent } from '@testing-library/react-native';

import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';

import { renderWithProviders } from '../testUtils';

describe('EmptyState', () => {
  it('renders the title and optional message', () => {
    const { getByText } = renderWithProviders(<EmptyState title="لا توجد مباريات" message="تحقق لاحقًا" />);
    expect(getByText('لا توجد مباريات')).toBeTruthy();
    expect(getByText('تحقق لاحقًا')).toBeTruthy();
  });

  it('renders without a message when none is provided', () => {
    const { getByText, queryByText } = renderWithProviders(<EmptyState title="فارغ" />);
    expect(getByText('فارغ')).toBeTruthy();
    expect(queryByText('تحقق لاحقًا')).toBeNull();
  });
});

describe('ErrorState', () => {
  it('renders a default message when none is provided', () => {
    const { getByText } = renderWithProviders(<ErrorState />);
    expect(getByText(/error|خطأ/i)).toBeTruthy();
  });

  it('renders a custom message when provided', () => {
    const { getByText } = renderWithProviders(<ErrorState message="تعذّر تحميل البيانات" />);
    expect(getByText('تعذّر تحميل البيانات')).toBeTruthy();
  });

  it('calls onRetry when the retry button is pressed', () => {
    const onRetry = jest.fn();
    const { getByRole } = renderWithProviders(<ErrorState onRetry={onRetry} />);
    fireEvent.press(getByRole('button'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders no retry button when onRetry is not provided', () => {
    const { queryByRole } = renderWithProviders(<ErrorState />);
    expect(queryByRole('button')).toBeNull();
  });
});
