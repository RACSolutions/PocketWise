import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function DebtsTab() {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Debt Tracking</Text>
        <Text style={styles.subtitle}>🚧 Coming Soon!</Text>
        <Text style={styles.description}>
          This tab will help you track all your debts, payment schedules, 
          and payoff strategies - just like your Excel Debts sheet.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  content: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#328e6e',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 24,
    marginBottom: 20,
  },
  description: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
    lineHeight: 24,
  },
});