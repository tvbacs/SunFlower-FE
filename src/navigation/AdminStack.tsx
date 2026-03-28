import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AdminDashboard } from '../screens/admin/AdminDashboard';
import { AdminUsersScreen } from '../screens/admin/AdminUsersScreen';
import { AdminReportsScreen } from '../screens/admin/AdminReportsScreen';
import { AdminFeedbacksScreen } from '../screens/admin/AdminFeedbacksScreen';
import { AdminSynonymsScreen } from '../screens/admin/AdminSynonymsScreen';

const Stack = createNativeStackNavigator();

export const AdminStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AdminDashboard" component={AdminDashboard} />
      <Stack.Screen name="AdminUsers" component={AdminUsersScreen} />
      <Stack.Screen name="AdminReports" component={AdminReportsScreen} />
      <Stack.Screen name="AdminFeedbacks" component={AdminFeedbacksScreen} />
      <Stack.Screen name="AdminSynonyms" component={AdminSynonymsScreen} />
    </Stack.Navigator>
  );
};
