// App.js
import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase/firebaseConfig";

// Screens
import LoginScreen from './screens/LoginScreen';
import SignupScreen from './screens/SignupScreen';
import DashboardScreen from './screens/DashboardScreen';
import RegisterAgentScreen from './screens/RegisterAgentScreen';
import RegisterClientScreen from './screens/RegisterClientScreen';
import AgentsScreen from './screens/AgentsScreen';
import ClientsScreen from './screens/ClientsScreen';
import TransactionsScreen from './screens/TransactionsScreen';
import AgentDetailsScreen from './screens/AgentDetailsScreen';
import ClientDetailsScreen from './screens/ClientDetailsScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Auto switch screens based on login state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  if (loading) return null;

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <>
            {/* LOGGED IN SCREENS */}
            <Stack.Screen name="Dashboard" component={DashboardScreen} />

            <Stack.Screen
              name="RegisterAgent"
              component={RegisterAgentScreen}
              options={{ headerShown: true, title: "Register Agent" }}
            />
            <Stack.Screen
              name="RegisterClient"
              component={RegisterClientScreen}
              options={{ headerShown: true, title: "Register Client" }}
            />

            {/* MAIN MANAGEMENT SCREENS */}
            <Stack.Screen
              name="Agents"
              component={AgentsScreen}
              options={{ headerShown: true, title: "Agents" }}
            />
            <Stack.Screen
              name="Clients"
              component={ClientsScreen}
              options={{ headerShown: true, title: "Clients" }}
            />
            <Stack.Screen
              name="Transactions"
              component={TransactionsScreen}
              options={{ headerShown: true, title: "Transactions" }}
            />

            {/* DETAIL SCREENS */}
            <Stack.Screen
  name="AgentDetails"
  component={AgentDetailsScreen}
  options={{ headerShown: true, title: "Agent Details" }}
/>

            <Stack.Screen
              name="ClientDetails"
              component={ClientDetailsScreen}
              options={{ headerShown: true, title: "Client Details" }}
            />
          </>
        ) : (
          <>
            {/* AUTH SCREENS */}
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen
              name="Signup"
              component={SignupScreen}
              options={{ headerShown: true, title: "Create Account" }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
