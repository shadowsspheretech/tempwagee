/**
 * App shell.
 *
 * On narrow screens this renders the children plus a bottom tab bar.
 * From the tablet breakpoint up it switches to a desktop layout: a fixed
 * sidebar, a top bar, and a centred content column.
 */

import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePathname, useRouter } from 'expo-router';

import { ScreenHeader } from './ScreenHeader';

import { useAuth } from '../store/auth';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { color, radius, space, type as t, HIT_SLOP } from '../theme/tokens';

type NavItem = { label: string; href: string };

const NAV: Record<string, NavItem[]> = {
  worker: [
    { label: 'Find work', href: '/jobs' },
    { label: 'My applications', href: '/applications' },
    { label: 'Messages', href: '/messages' },
    { label: 'Profile', href: '/profile' },
  ],
  employer: [
    { label: 'Dashboard', href: '/employer' },
    { label: 'Post a job', href: '/employer/post-job' },
    { label: 'Messages', href: '/messages' },
  ],
  admin: [
    { label: 'Overview', href: '/admin' },
    { label: 'Users', href: '/admin/users' },
    { label: 'Verification', href: '/admin/verification' },
    { label: 'Reports', href: '/admin/reports' },
    { label: 'Disputes', href: '/admin/disputes' },
    { label: 'Moderation', href: '/admin/moderation' },
    { label: 'Analytics', href: '/admin/analytics' },
  ],
};

export function Shell({
  title,
  backTo,
  children,
  contentWidth = 980,
  scroll = true,
}: {
  title?: string;
  /** Set on detail screens: shows a back header on mobile, keeps the sidebar on desktop. */
  backTo?: string;
  children: React.ReactNode;
  contentWidth?: number;
  /** Detail screens that manage their own scrolling (a chat thread) pass false. */
  scroll?: boolean;
}) {
  const { isWide } = useBreakpoint();
  const { user, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const items = NAV[user?.role ?? 'worker'] ?? [];

  if (!isWide) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        {!!backTo && <ScreenHeader title={title ?? ''} backTo={backTo} />}
        <View style={styles.flex}>{children}</View>
        {items.length > 0 && (
          <View style={styles.tabBar}>
            {items.slice(0, 4).map((item) => {
              const active = pathname === item.href;
              return (
                <Pressable
                  key={item.href}
                  onPress={() => router.replace(item.href as never)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={item.label}
                  style={styles.tab}
                >
                  <View style={[styles.tabDot, active && styles.tabDotActive]} />
                  <Text style={[styles.tabLabel, active && styles.tabLabelActive]} numberOfLines={1}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.desktop}>
        <View style={styles.sidebar}>
          <Pressable
            onPress={() => router.replace('/jobs')}
            accessibilityRole="button"
            accessibilityLabel="TempWage home"
            style={styles.brand}
          >
            <Image
              source={require('../../assets/Images/tempwage-welcome-screen.png')}
              style={styles.brandLogo}
              resizeMode="contain"
            />
          </Pressable>

          <View style={styles.navList}>
            {items.map((item) => {
              const active = pathname === item.href;
              return (
                <Pressable
                  key={item.href}
                  onPress={() => router.replace(item.href as never)}
                  accessibilityRole="link"
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [
                    styles.navItem,
                    active && styles.navItemActive,
                    pressed && styles.navItemPressed,
                  ]}
                >
                  <Text style={[styles.navLabel, active && styles.navLabelActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {user && (
            <View style={styles.sidebarFooter}>
              <Text style={styles.userName} numberOfLines={1}>{user.name}</Text>
              <Text style={styles.userRole}>
                {user.role === 'admin' ? 'Operations admin' : user.role}
                {user.city ? ` · ${user.city}` : ''}
              </Text>
              <Pressable
                onPress={signOut}
                hitSlop={HIT_SLOP}
                accessibilityRole="button"
                style={styles.signOut}
              >
                <Text style={styles.signOutText}>Sign out</Text>
              </Pressable>
            </View>
          )}
        </View>

        <View style={styles.main}>
          {!!title && (
            <View style={styles.topBar}>
              <Text style={styles.topBarTitle}>{title}</Text>
            </View>
          )}
          {scroll ? (
            <ScrollView
              style={styles.flex}
              contentContainerStyle={styles.mainScroll}
              showsVerticalScrollIndicator={false}
            >
              <View style={[styles.contentColumn, { maxWidth: contentWidth }]}>{children}</View>
            </ScrollView>
          ) : (
            <View style={[styles.mainFixed, { maxWidth: contentWidth }]}>{children}</View>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: color.bg },
  flex: { flex: 1 },

  // Mobile tab bar
  tabBar: {
    flexDirection: 'row',
    backgroundColor: color.surface,
    borderTopWidth: 1,
    borderTopColor: color.border,
    paddingTop: space.sm,
    paddingBottom: space.xs,
  },
  tab: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: space.xs },
  tabDot: { width: 18, height: 3, borderRadius: 2, backgroundColor: 'transparent' },
  tabDotActive: { backgroundColor: color.orange },
  tabLabel: { ...t.caption, fontSize: 11, color: color.textSecondary },
  tabLabelActive: { color: color.textPrimary, fontWeight: '700' },

  // Desktop
  desktop: { flex: 1, flexDirection: 'row' },
  sidebar: {
    width: 248,
    backgroundColor: color.navy,
    paddingVertical: space.xl,
    paddingHorizontal: space.lg,
  },
  brand: { paddingHorizontal: space.sm, marginBottom: space['2xl'] },
  brandLogo: { width: 150, height: 40 },
  navList: { flex: 1, gap: 2 },
  navItem: { paddingVertical: space.md, paddingHorizontal: space.md, borderRadius: radius.sm },
  navItemActive: { backgroundColor: 'rgba(255,121,0,0.16)' },
  navItemPressed: { backgroundColor: 'rgba(255,255,255,0.07)' },
  navLabel: { ...t.label, color: '#A9B4C4' },
  navLabelActive: { color: color.orange, fontWeight: '800' },

  sidebarFooter: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
    paddingTop: space.lg,
    paddingHorizontal: space.md,
  },
  userName: { ...t.label, color: color.textOnNavy },
  userRole: { ...t.caption, fontSize: 11, color: '#8D99AB', marginTop: 2, textTransform: 'capitalize' },
  signOut: { marginTop: space.md },
  signOutText: { ...t.caption, color: '#A9B4C4', fontWeight: '700' },

  main: { flex: 1 },
  topBar: {
    height: 64,
    justifyContent: 'center',
    paddingHorizontal: space['3xl'],
    backgroundColor: color.surface,
    borderBottomWidth: 1,
    borderBottomColor: color.border,
  },
  topBarTitle: { ...t.title, color: color.textPrimary },
  mainScroll: { padding: space['3xl'], alignItems: 'center' },
  mainFixed: { flex: 1, width: '100%', alignSelf: 'center' },
  contentColumn: { width: '100%' },
});
