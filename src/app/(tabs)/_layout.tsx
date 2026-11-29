/**
 * The three everyday screens behind one bottom bar. The add button in the
 * middle is not a tab: it opens the Add sheet over whatever is showing.
 */

import { Tabs } from 'expo-router';

import { TabBar } from '@/components/tab-bar';
import { useTheme } from '@/theme';

export default function TabsLayout() {
  const { c } = useTheme();
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg } }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="members" />
      <Tabs.Screen name="owner" />
    </Tabs>
  );
}
