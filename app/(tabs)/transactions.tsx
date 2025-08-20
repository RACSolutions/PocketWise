import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function TransactionsTab() {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Transaction History</Text>
        <Text style={styles.subtitle}>🚧 Coming Soon!</Text>
        <Text style={styles.description}>
          This tab will show all your one-off transactions, transfers, 
          and a complete history of your financial activity.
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