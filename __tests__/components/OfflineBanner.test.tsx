import NetInfo from '@react-native-community/netinfo';
import { act } from '@testing-library/react-native';

import { OfflineBanner } from '@/components/OfflineBanner';

import { renderWithProviders } from '../testUtils';

const OFFLINE_MESSAGE_AR = 'أنت غير متصل — يتم عرض آخر بيانات محفوظة';

describe('OfflineBanner', () => {
  it('renders nothing while online', () => {
    const { queryByText } = renderWithProviders(<OfflineBanner />);
    expect(queryByText(OFFLINE_MESSAGE_AR)).toBeNull();
  });

  it('shows an offline notice once NetInfo reports no connection', () => {
    const { queryByText, getByText } = renderWithProviders(<OfflineBanner />);
    expect(queryByText(OFFLINE_MESSAGE_AR)).toBeNull();

    const listener = (NetInfo.addEventListener as jest.Mock).mock.calls.at(-1)?.[0];
    act(() => {
      listener?.({ isConnected: false, isInternetReachable: false });
    });

    expect(getByText(OFFLINE_MESSAGE_AR)).toBeTruthy();
  });
});
