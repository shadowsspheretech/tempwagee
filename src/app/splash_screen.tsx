import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';

import { Button } from '../components';
import { color, space, type as t, HIT_SLOP } from '../theme/tokens';

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <StatusBar style="light" />

      <View style={styles.container}>
        <Image
          source={require('../../assets/Images/tempwage-welcome-screen.png')}
          style={styles.logo}
          resizeMode="contain"
          accessibilityRole="image"
          accessibilityLabel="TempWage"
        />

        <Text style={styles.heading}>Find Work.{'\n'}Earn Anytime.</Text>
        <Text style={styles.description}>Local opportunities. Real possibilities.</Text>

        <Button label="Get started" onPress={() => router.push('/Onboarding')} />

        <Pressable
          onPress={() => router.push('/employer_registration')}
          hitSlop={HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel="Hire talent instead — explore employers"
          style={styles.employerButton}
        >
          <Text style={styles.employerText}>
            Hire talent instead? <Text style={styles.highlight}>Explore employers</Text>
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.navy },
  container: {
    flex: 1,
    paddingHorizontal: space['2xl'],
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  logo: { width: 230, height: 85, marginBottom: space['3xl'] },
  heading: { ...t.display, color: color.textOnNavy, marginBottom: space.lg },
  description: { ...t.body, fontSize: 17, color: '#9AA7B8', marginBottom: space['3xl'] },
  employerButton: { paddingVertical: space.md, alignSelf: 'center' },
  employerText: { ...t.body, color: color.textOnNavyMuted },
  highlight: { color: color.textOnNavy, fontWeight: '700' },
});
