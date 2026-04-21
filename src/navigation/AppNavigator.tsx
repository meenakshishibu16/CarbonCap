import React from 'react';
import { Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { useAuth } from '../hooks/useAuth';
import LoginScreen from '../screens/LoginScreen';
import { HomeScreen } from '../screens/Screens';
import { ScanResultScreen, CapsuleDetailScreen, RegenWorkflowScreen, HistoryScreen, DashboardScreen, ProfileScreen } from '../screens/Screens';
import ScanScreen from '../screens/ScanScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const screenOptions = {
  headerStyle: { backgroundColor: colors.bg },
  headerTintColor: colors.textPrimary,
  headerShadowVisible: false,
  headerTitleStyle: { fontWeight: '700' as const, fontSize: 17 },
  contentStyle: { backgroundColor: colors.bg },
};

function Tabs() {
  return (
    <Tab.Navigator screenOptions={({ route }) => ({
      ...screenOptions,
      tabBarStyle: { backgroundColor: colors.bgCard, borderTopColor: colors.border, borderTopWidth: 1, paddingBottom: Platform.OS === 'ios' ? 24 : 8, paddingTop: 8, height: Platform.OS === 'ios' ? 80 : 60 },
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.textMuted,
      tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      tabBarIcon: ({ color, size, focused }) => {
        const icons: Record<string, [string, string]> = {
          Home: ['home', 'home-outline'],
          Scan: ['scan-circle', 'scan-circle-outline'],
          Dashboard: ['bar-chart', 'bar-chart-outline'],
          Profile: ['person-circle', 'person-circle-outline'],
        };
        const [active, inactive] = icons[route.name] ?? ['ellipse', 'ellipse-outline'];
        return <Ionicons name={(focused ? active : inactive) as any} size={route.name === 'Scan' ? size + 4 : size} color={color} />;
      },
    })}>
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'CarbonCap' }} />
      <Tab.Screen name="Scan" component={ScanScreen} />
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={screenOptions}>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        ) : (
          <>
            <Stack.Screen name="Main" component={Tabs} options={{ headerShown: false }} />
            <Stack.Screen name="ScanResult" component={ScanResultScreen} options={{ title: 'Scan result' }} />
            <Stack.Screen name="CapsuleDetail" component={CapsuleDetailScreen} options={{ title: 'Capsule detail' }} />
            <Stack.Screen name="RegenWorkflow" component={RegenWorkflowScreen} options={{ title: 'Regeneration', presentation: 'modal' }} />
            <Stack.Screen name="History" component={HistoryScreen} options={{ title: 'History & logs' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
