import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Text } from 'react-native';

export default function TabLayout() {
  return (
    <>
      <StatusBar style="dark" backgroundColor="#ffffff" />
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: '#328e6e',
          tabBarInactiveTintColor: '#7f8c8d',
          tabBarStyle: {
            backgroundColor: '#f8fdf9',
            borderTopColor: '#e8f5e8',
            borderTopWidth: 1,
            paddingTop: 5,
            height: 80,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '600',
            marginBottom: 5,
          },
          headerStyle: {
            backgroundColor: '#f8fdf9',
            borderBottomColor: '#e8f5e8',
            borderBottomWidth: 1,
          },
          headerTitleStyle: {
            fontSize: 28,
            fontWeight: 'bold',
            color: '#328e6e',
          },
          headerTitleAlign: 'left',
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'PocketWise',
            tabBarLabel: 'Accounts',
            tabBarIcon: ({ color }) => <TabIcon icon="💳" color={color} />,
          }}
        />
        <Tabs.Screen
          name="setup"
          options={{
            title: 'Setup',
            tabBarLabel: 'Setup',
            tabBarIcon: ({ color }) => <TabIcon icon="⚙️" color={color} />,
          }}
        />
        <Tabs.Screen
          name="transactions"
          options={{
            title: 'History',
            tabBarLabel: 'History',
            tabBarIcon: ({ color }) => <TabIcon icon="📊" color={color} />,
          }}
        />
        <Tabs.Screen
          name="debts"
          options={{
            title: 'Debts',
            tabBarLabel: 'Debts',
            tabBarIcon: ({ color }) => <TabIcon icon="💸" color={color} />,
          }}
        />
        {/* Hide the explore tab */}
        <Tabs.Screen
          name="explore"
          options={{
            href: null, // This hides the tab from the tab bar
          }}
        />
      </Tabs>
    </>
  );
}

function TabIcon({ icon, color }: { icon: string; color: string }) {
  return (
    <Text style={{ 
      fontSize: 20, 
      color: color,
      opacity: color === '#328e6e' ? 1 : 0.6 
    }}>
      {icon}
    </Text>
  );
}