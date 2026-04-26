import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AuthProvider } from './src/hooks/useAuth';
import AppNavigator from './src/navigation/AppNavigator';
import './src/services/firebase';

// Catch any unhandled errors and show them on screen
import { View, Text, ScrollView } from 'react-native';

interface ErrorBoundaryState { error: string | null; }

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state = { error: null };
  componentDidCatch(error: any) {
    this.setState({ error: error.toString() });
  }
  render() {
    if (this.state.error) {
      return (
        <ScrollView style={{ flex: 1, backgroundColor: '#000', padding: 20, paddingTop: 60 }}>
          <Text style={{ color: 'red', fontSize: 16, fontWeight: 'bold', marginBottom: 10 }}>App crashed:</Text>
          <Text style={{ color: 'white', fontSize: 12 }}>{this.state.error}</Text>
        </ScrollView>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <AuthProvider>
          <StatusBar style="light" backgroundColor="#0A0F0D" />
          <AppNavigator />
        </AuthProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}