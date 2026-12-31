/**
 * Entry route. Sends people to their own home once the stored session has
 * been restored, and to the welcome screen otherwise.
 */
import { Redirect } from 'expo-router';
import { View } from 'react-native';

import { Loading } from '../components';
import { useAuth } from '../store/auth';
import { HOME_FOR } from '../hooks/useRequireAuth';
import { color } from '../theme/tokens';

export default function Index() {
  const { ready, user } = useAuth();

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg, justifyContent: 'center' }}>
        <Loading label="Starting TempWage…" />
      </View>
    );
  }

  return <Redirect href={(user ? HOME_FOR[user.role] : '/splash_screen') as never} />;
}
