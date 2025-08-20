import React, { useState } from 'react';
import {
    Alert,
    Modal,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

import { ACCOUNT_COLORS } from '../../constants';
import { sharedStyles } from '../../styles/shared';
import { Account } from '../../types';

interface AccountModalProps {
  visible: boolean;
  onClose: () => void;
  accounts: Account[];
  setAccounts: React.Dispatch<React.SetStateAction<Account[]>>;
}

export default function AccountModal({
  visible,
  onClose,
  accounts,
  setAccounts,
}: AccountModalProps) {
  const [newAccount, setNewAccount] = useState({
    name: '',
    startingBalance: '',
    color: ACCOUNT_COLORS[0],
  });

  const addAccount = () => {
    if (!newAccount.name.trim() || !newAccount.startingBalance) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    const account: Account = {
      id: Date.now().toString(),
      name: newAccount.name.trim(),
      startingBalance: parseFloat(newAccount.startingBalance),
      currentBalance: parseFloat(newAccount.startingBalance),
      color: newAccount.color,
    };

    setAccounts([...accounts, account]);
    resetForm();
    onClose();
  };

  const resetForm = () => {
    setNewAccount({ name: '', startingBalance: '', color: ACCOUNT_COLORS[0] });
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={sharedStyles.modalOverlay}>
        <View style={sharedStyles.modalContent}>
          <Text style={sharedStyles.modalTitle}>Add Account</Text>
          
          <TextInput
            style={sharedStyles.input}
            placeholder="Account Name (e.g., Everyday, Savings)"
            value={newAccount.name}
            onChangeText={text => setNewAccount({...newAccount, name: text})}
          />
          
          <TextInput
            style={sharedStyles.input}
            placeholder="Starting Balance"
            value={newAccount.startingBalance}
            onChangeText={text => setNewAccount({...newAccount, startingBalance: text})}
            keyboardType="numeric"
          />
          
          <Text style={sharedStyles.inputLabel}>Account Color</Text>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false} 
            style={styles.colorPicker}
          >
            {ACCOUNT_COLORS.map(color => (
              <TouchableOpacity
                key={color}
                style={[
                  styles.colorOption, 
                  { backgroundColor: color }, 
                  newAccount.color === color && styles.selectedColor
                ]}
                onPress={() => setNewAccount({...newAccount, color})}
              />
            ))}
          </ScrollView>
          
          <View style={sharedStyles.modalButtons}>
            <TouchableOpacity style={sharedStyles.cancelButton} onPress={handleClose}>
              <Text style={sharedStyles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={sharedStyles.saveButton} onPress={addAccount}>
              <Text style={sharedStyles.saveButtonText}>Add Account</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = {
  colorPicker: {
    marginBottom: 16,
  },
  colorOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedColor: {
    borderColor: '#2c3e50',
    borderWidth: 3,
  },
};