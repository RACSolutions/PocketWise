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

import { CATEGORIES } from '../../constants';
import { sharedStyles } from '../../styles/shared';
import { Account, OneOffTransaction } from '../../types';

interface OneOffModalProps {
  visible: boolean;
  onClose: () => void;
  accounts: Account[];
  oneOffTransactions: OneOffTransaction[];
  setOneOffTransactions: React.Dispatch<React.SetStateAction<OneOffTransaction[]>>;
}

export default function OneOffModal({
  visible,
  onClose,
  accounts,
  oneOffTransactions,
  setOneOffTransactions,
}: OneOffModalProps) {
  const [newOneOff, setNewOneOff] = useState({
    description: '',
    type: 'expense' as 'expense' | 'income',
    amount: '',
    accountId: accounts[0]?.id || '',
    category: 'other',
    date: new Date().toISOString().split('T')[0],
  });

  const addOneOff = () => {
    if (!newOneOff.description.trim() || !newOneOff.amount || !newOneOff.accountId) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    const transaction: OneOffTransaction = {
      id: Date.now().toString(),
      description: newOneOff.description.trim(),
      type: newOneOff.type,
      amount: parseFloat(newOneOff.amount),
      accountId: newOneOff.accountId,
      category: newOneOff.category,
      date: newOneOff.date,
    };

    setOneOffTransactions([...oneOffTransactions, transaction]);
    resetForm();
    onClose();
  };

  const resetForm = () => {
    setNewOneOff({
      description: '',
      type: 'expense',
      amount: '',
      accountId: accounts[0]?.id || '',
      category: 'other',
      date: new Date().toISOString().split('T')[0],
    });
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={sharedStyles.modalOverlay}>
        <View style={sharedStyles.modalContent}>
          <Text style={sharedStyles.modalTitle}>Quick Transaction</Text>
          
          {/* Type Selector */}
          <View style={styles.typeSelector}>
            <TouchableOpacity
              style={[styles.typeButton, newOneOff.type === 'income' && styles.selectedType]}
              onPress={() => setNewOneOff({...newOneOff, type: 'income'})}
            >
              <Text style={[styles.typeButtonText, newOneOff.type === 'income' && styles.selectedTypeText]}>
                💰 Income
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.typeButton, newOneOff.type === 'expense' && styles.selectedType]}
              onPress={() => setNewOneOff({...newOneOff, type: 'expense'})}
            >
              <Text style={[styles.typeButtonText, newOneOff.type === 'expense' && styles.selectedTypeText]}>
                💸 Expense
              </Text>
            </TouchableOpacity>
          </View>

          <TextInput
            style={sharedStyles.input}
            placeholder="Description"
            value={newOneOff.description}
            onChangeText={text => setNewOneOff({...newOneOff, description: text})}
          />
          
          <TextInput
            style={sharedStyles.input}
            placeholder="Amount"
            value={newOneOff.amount}
            onChangeText={text => setNewOneOff({...newOneOff, amount: text})}
            keyboardType="numeric"
          />
          
          {/* Account Selector */}
          <Text style={sharedStyles.inputLabel}>Account</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.selector}>
            {accounts.map(account => (
              <TouchableOpacity
                key={account.id}
                style={[
                  styles.accountButton,
                  { borderColor: account.color },
                  newOneOff.accountId === account.id && { backgroundColor: account.color }
                ]}
                onPress={() => setNewOneOff({...newOneOff, accountId: account.id})}
              >
                <Text style={[
                  styles.accountButtonText,
                  newOneOff.accountId === account.id && { color: '#fff' }
                ]}>
                  {account.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Category Selector */}
          <Text style={sharedStyles.inputLabel}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.selector}>
            {CATEGORIES.map(category => (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryButton,
                  newOneOff.category === category.id && styles.selectedCategory
                ]}
                onPress={() => setNewOneOff({...newOneOff, category: category.id})}
              >
                <Text style={styles.categoryIcon}>{category.icon}</Text>
                <Text style={styles.categoryName}>{category.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          
          <View style={sharedStyles.modalButtons}>
            <TouchableOpacity style={sharedStyles.cancelButton} onPress={handleClose}>
              <Text style={sharedStyles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={sharedStyles.saveButton} onPress={addOneOff}>
              <Text style={sharedStyles.saveButtonText}>Add Transaction</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  typeSelector: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 8,
  },
  typeButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  selectedType: {
    backgroundColor: '#328e6e',
    borderColor: '#328e6e',
  },
  typeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  selectedTypeText: {
    color: '#fff',
  },
  selector: {
    marginBottom: 16,
  },
  accountButton: {
    padding: 8,
    borderRadius: 8,
    borderWidth: 2,
    marginRight: 8,
    backgroundColor: '#f8f9fa',
  },
  accountButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
  },
  categoryButton: {
    alignItems: 'center',
    padding: 8,
    marginRight: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
    backgroundColor: '#f8f9fa',
    minWidth: 70,
  },
  selectedCategory: {
    borderColor: '#328e6e',
    backgroundColor: '#e8f5e8',
  },
  categoryIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  categoryName: {
    fontSize: 10,
    textAlign: 'center',
    color: '#2c3e50',
  },
});