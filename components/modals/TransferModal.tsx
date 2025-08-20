import React, { useState } from 'react';
import {
    Alert,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

import { sharedStyles } from '../../styles/shared';
import { Account, Transfer } from '../../types';

interface TransferModalProps {
  visible: boolean;
  onClose: () => void;
  accounts: Account[];
  transfers: Transfer[];
  setTransfers: React.Dispatch<React.SetStateAction<Transfer[]>>;
}

export default function TransferModal({
  visible,
  onClose,
  accounts,
  transfers,
  setTransfers,
}: TransferModalProps) {
  const [newTransfer, setNewTransfer] = useState({
    fromAccountId: '',
    toAccountId: '',
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
  });

  const addTransfer = () => {
    if (!newTransfer.fromAccountId || !newTransfer.toAccountId || !newTransfer.amount) {
      Alert.alert('Error', 'Please select accounts and enter amount');
      return;
    }

    if (newTransfer.fromAccountId === newTransfer.toAccountId) {
      Alert.alert('Error', 'Cannot transfer to the same account');
      return;
    }

    const transfer: Transfer = {
      id: Date.now().toString(),
      fromAccountId: newTransfer.fromAccountId,
      toAccountId: newTransfer.toAccountId,
      amount: parseFloat(newTransfer.amount),
      description: newTransfer.description || 'Transfer',
      date: newTransfer.date,
    };

    setTransfers([...transfers, transfer]);
    resetForm();
    onClose();
  };

  const resetForm = () => {
    setNewTransfer({
      fromAccountId: '',
      toAccountId: '',
      amount: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
    });
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const getAccountName = (accountId: string) => {
    return accounts.find(acc => acc.id === accountId)?.name || 'Select Account';
  };

  const getAccountBalance = (accountId: string) => {
    return accounts.find(acc => acc.id === accountId)?.currentBalance || 0;
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={sharedStyles.modalOverlay}>
        <View style={sharedStyles.modalContent}>
          <Text style={sharedStyles.modalTitle}>Transfer Money</Text>
          
          <Text style={sharedStyles.inputLabel}>From Account</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.accountSelector}>
            {accounts.map(account => (
              <TouchableOpacity
                key={account.id}
                style={[
                  styles.accountButton,
                  { borderColor: account.color },
                  newTransfer.fromAccountId === account.id && { backgroundColor: account.color }
                ]}
                onPress={() => setNewTransfer({...newTransfer, fromAccountId: account.id})}
              >
                <Text style={[
                  styles.accountButtonText,
                  newTransfer.fromAccountId === account.id && { color: '#fff' }
                ]}>
                  {account.name}
                </Text>
                <Text style={[
                  styles.accountBalance,
                  newTransfer.fromAccountId === account.id && { color: '#fff' }
                ]}>
                  ${account.currentBalance.toFixed(2)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={sharedStyles.inputLabel}>To Account</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.accountSelector}>
            {accounts
              .filter(acc => acc.id !== newTransfer.fromAccountId)
              .map(account => (
              <TouchableOpacity
                key={account.id}
                style={[
                  styles.accountButton,
                  { borderColor: account.color },
                  newTransfer.toAccountId === account.id && { backgroundColor: account.color }
                ]}
                onPress={() => setNewTransfer({...newTransfer, toAccountId: account.id})}
              >
                <Text style={[
                  styles.accountButtonText,
                  newTransfer.toAccountId === account.id && { color: '#fff' }
                ]}>
                  {account.name}
                </Text>
                <Text style={[
                  styles.accountBalance,
                  newTransfer.toAccountId === account.id && { color: '#fff' }
                ]}>
                  ${account.currentBalance.toFixed(2)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TextInput
            style={sharedStyles.input}
            placeholder="Amount"
            value={newTransfer.amount}
            onChangeText={text => setNewTransfer({...newTransfer, amount: text})}
            keyboardType="numeric"
          />
          
          <TextInput
            style={sharedStyles.input}
            placeholder="Description (optional)"
            value={newTransfer.description}
            onChangeText={text => setNewTransfer({...newTransfer, description: text})}
          />

          {/* Transfer Summary */}
          {newTransfer.fromAccountId && newTransfer.toAccountId && newTransfer.amount && (
            <View style={styles.transferSummary}>
              <Text style={styles.summaryTitle}>Transfer Summary</Text>
              <Text style={styles.summaryText}>
                From: {getAccountName(newTransfer.fromAccountId)} 
                (${getAccountBalance(newTransfer.fromAccountId).toFixed(2)})
              </Text>
              <Text style={styles.summaryText}>
                To: {getAccountName(newTransfer.toAccountId)} 
                (${getAccountBalance(newTransfer.toAccountId).toFixed(2)})
              </Text>
              <Text style={styles.summaryText}>
                Amount: ${parseFloat(newTransfer.amount || '0').toFixed(2)}
              </Text>
            </View>
          )}
          
          <View style={sharedStyles.modalButtons}>
            <TouchableOpacity style={sharedStyles.cancelButton} onPress={handleClose}>
              <Text style={sharedStyles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={sharedStyles.saveButton} onPress={addTransfer}>
              <Text style={sharedStyles.saveButtonText}>Transfer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  accountSelector: {
    marginBottom: 16,
  },
  accountButton: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    marginRight: 12,
    backgroundColor: '#f8f9fa',
    minWidth: 100,
    alignItems: 'center',
  },
  accountButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  accountBalance: {
    fontSize: 12,
    color: '#7f8c8d',
  },
  transferSummary: {
    backgroundColor: '#f8fdf9',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e8f5e8',
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
  },
  summaryText: {
    fontSize: 14,
    color: '#2c3e50',
    marginBottom: 4,
  },
});