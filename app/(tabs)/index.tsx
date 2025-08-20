import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';

// Types
interface Account {
  id: string;
  name: string;
  startingBalance: number;
  currentBalance: number;
  color: string;
}

interface IncomeExpense {
  id: string;
  description: string;
  type: 'income' | 'expense';
  amount: number;
  frequency: 'weekly' | 'fortnightly' | 'monthly' | 'one-off';
  accountId: string;
  category: string;
  date: string;
  isActive: boolean;
}

interface OneOffTransaction {
  id: string;
  description: string;
  type: 'expense' | 'income';
  amount: number;
  accountId: string;
  category: string;
  date: string;
}

interface Transfer {
  id: string;
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  description: string;
  date: string;
}

// Constants
const ACCOUNT_COLORS = [
  '#328e6e', '#67ae6e', '#90c67c', '#e1eebc', 
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4'
];

const CATEGORIES = [
  { id: 'housing', name: 'Housing & Rent', icon: '🏠' },
  { id: 'food', name: 'Food & Groceries', icon: '🍽️' },
  { id: 'transport', name: 'Transport', icon: '🚗' },
  { id: 'utilities', name: 'Utilities', icon: '💡' },
  { id: 'entertainment', name: 'Entertainment', icon: '🎬' },
  { id: 'health', name: 'Healthcare', icon: '🏥' },
  { id: 'shopping', name: 'Shopping', icon: '🛍️' },
  { id: 'income', name: 'Income', icon: '💰' },
  { id: 'debt', name: 'Debt Payments', icon: '💳' },
  { id: 'savings', name: 'Savings', icon: '🏦' },
  { id: 'other', name: 'Other', icon: '📦' },
];

// User settings
const FREE_ACCOUNT_LIMIT = 1;
const PREMIUM_ACCOUNT_LIMIT = 10;

// Utility functions
const convertToMonthly = (amount: number, frequency: string): number => {
  switch (frequency) {
    case 'weekly': return amount * 4.33;
    case 'fortnightly': return amount * 2.17;
    case 'monthly': return amount;
    case 'one-off': return 0;
    default: return 0;
  }
};

const calculateAccountBalance = (
  account: Account,
  incomeExpenses: IncomeExpense[],
  oneOffTransactions: OneOffTransaction[],
  transfers: Transfer[]
): number => {
  let balance = account.startingBalance;

  // Add/subtract recurring income/expenses
  incomeExpenses
    .filter(item => item.accountId === account.id && item.isActive)
    .forEach(item => {
      const monthlyAmount = convertToMonthly(item.amount, item.frequency);
      if (item.type === 'income') {
        balance += monthlyAmount;
      } else {
        balance -= monthlyAmount;
      }
    });

  // Add/subtract one-off transactions
  oneOffTransactions
    .filter(transaction => transaction.accountId === account.id)
    .forEach(transaction => {
      if (transaction.type === 'income') {
        balance += transaction.amount;
      } else {
        balance -= transaction.amount;
      }
    });

  // Add/subtract transfers
  transfers.forEach(transfer => {
    if (transfer.fromAccountId === account.id) {
      balance -= transfer.amount;
    } else if (transfer.toAccountId === account.id) {
      balance += transfer.amount;
    }
  });

  return balance;
};

const getTotalBalance = (accounts: Account[]): number => {
  return accounts.reduce((sum, acc) => sum + acc.currentBalance, 0);
};

export default function AccountsTab() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [incomeExpenses, setIncomeExpenses] = useState<IncomeExpense[]>([]);
  const [oneOffTransactions, setOneOffTransactions] = useState<OneOffTransaction[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [isPremium, setIsPremium] = useState(false); // For demo, this would come from user subscription
  
  const [accountModalVisible, setAccountModalVisible] = useState(false);
  const [oneOffModalVisible, setOneOffModalVisible] = useState(false);
  const [transferModalVisible, setTransferModalVisible] = useState(false);
  const [upgradeModalVisible, setUpgradeModalVisible] = useState(false);

  // Form states
  const [newAccount, setNewAccount] = useState({
    name: '',
    startingBalance: '',
    color: ACCOUNT_COLORS[0],
  });

  const [newOneOff, setNewOneOff] = useState({
    description: '',
    type: 'expense' as 'expense' | 'income',
    amount: '',
    accountId: '',
    category: 'other',
    date: new Date().toISOString().split('T')[0],
  });

  const [newTransfer, setNewTransfer] = useState({
    fromAccountId: '',
    toAccountId: '',
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
  });

  // Load data
  useEffect(() => {
    loadData();
  }, []);

  // Save data when state changes
  useEffect(() => {
    saveData();
  }, [accounts, incomeExpenses, oneOffTransactions, transfers]);

  // Update account balances when data changes
  useEffect(() => {
    updateAccountBalances();
  }, [incomeExpenses, oneOffTransactions, transfers]);

  // Set default account for new transactions
  useEffect(() => {
    if (accounts.length > 0 && !newOneOff.accountId) {
      setNewOneOff(prev => ({ ...prev, accountId: accounts[0].id }));
    }
  }, [accounts]);

  const loadData = async () => {
    try {
      const savedAccounts = await AsyncStorage.getItem('pocketwise_accounts');
      const savedIncomeExpenses = await AsyncStorage.getItem('pocketwise_incomeExpenses');
      const savedOneOffs = await AsyncStorage.getItem('pocketwise_oneOffTransactions');
      const savedTransfers = await AsyncStorage.getItem('pocketwise_transfers');
      const savedPremium = await AsyncStorage.getItem('pocketwise_isPremium');
      
      if (savedAccounts) setAccounts(JSON.parse(savedAccounts));
      if (savedIncomeExpenses) setIncomeExpenses(JSON.parse(savedIncomeExpenses));
      if (savedOneOffs) setOneOffTransactions(JSON.parse(savedOneOffs));
      if (savedTransfers) setTransfers(JSON.parse(savedTransfers));
      if (savedPremium) setIsPremium(JSON.parse(savedPremium));
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const saveData = async () => {
    try {
      await AsyncStorage.setItem('pocketwise_accounts', JSON.stringify(accounts));
      await AsyncStorage.setItem('pocketwise_incomeExpenses', JSON.stringify(incomeExpenses));
      await AsyncStorage.setItem('pocketwise_oneOffTransactions', JSON.stringify(oneOffTransactions));
      await AsyncStorage.setItem('pocketwise_transfers', JSON.stringify(transfers));
      await AsyncStorage.setItem('pocketwise_isPremium', JSON.stringify(isPremium));
    } catch (error) {
      console.error('Error saving data:', error);
    }
  };

  const updateAccountBalances = () => {
    setAccounts(prevAccounts => 
      prevAccounts.map(account => ({
        ...account,
        currentBalance: calculateAccountBalance(account, incomeExpenses, oneOffTransactions, transfers)
      }))
    );
  };

  // Check if user can add more accounts
  const canAddAccount = () => {
    const limit = isPremium ? PREMIUM_ACCOUNT_LIMIT : FREE_ACCOUNT_LIMIT;
    return accounts.length < limit;
  };

  const handleAddAccountPress = () => {
    if (canAddAccount()) {
      setAccountModalVisible(true);
    } else {
      setUpgradeModalVisible(true);
    }
  };

  // Account functions
  const addAccount = () => {
    if (!newAccount.name.trim() || !newAccount.startingBalance) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (!canAddAccount()) {
      Alert.alert('Account Limit Reached', 'Upgrade to Premium to add more accounts');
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
    setNewAccount({ name: '', startingBalance: '', color: ACCOUNT_COLORS[0] });
    setAccountModalVisible(false);
  };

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
    setNewOneOff({
      description: '',
      type: 'expense',
      amount: '',
      accountId: accounts[0]?.id || '',
      category: 'other',
      date: new Date().toISOString().split('T')[0],
    });
    setOneOffModalVisible(false);
  };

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
    setNewTransfer({
      fromAccountId: '',
      toAccountId: '',
      amount: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
    });
    setTransferModalVisible(false);
  };

  const handleUpgradeToPremium = () => {
    // In a real app, this would trigger payment flow
    Alert.alert(
      'Upgrade to Premium',
      'This would open the payment flow in a real app',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Demo Upgrade', 
          onPress: () => {
            setIsPremium(true);
            setUpgradeModalVisible(false);
            Alert.alert('Success!', 'Premium activated! You can now add up to 10 accounts.');
          }
        }
      ]
    );
  };

  const navigateToAccount = (account: Account) => {
    router.push(`/account/${account.id}`);
  };

  // Show welcome message for new users
  const renderWelcomeMessage = () => {
    if (accounts.length === 0) {
      return (
        <View style={styles.welcomeCard}>
          <Text style={styles.welcomeTitle}>Welcome to PocketWise! 👋</Text>
          <Text style={styles.welcomeText}>
            Let's start by creating your first account. You can add things like:
          </Text>
          <Text style={styles.welcomeExamples}>
            • Everyday spending account{'\n'}
            • Savings account{'\n'}
            • Emergency fund
          </Text>
          <TouchableOpacity style={styles.welcomeButton} onPress={handleAddAccountPress}>
            <Text style={styles.welcomeButtonText}>Create Your First Account</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return null;
  };

  return (
    <ScrollView style={styles.content}>
      {/* Total Balance Header */}
      <View style={styles.totalBalanceCard}>
        <Text style={styles.totalLabel}>Total Balance</Text>
        <Text style={styles.totalAmount}>${getTotalBalance(accounts).toFixed(2)}</Text>
        {!isPremium && (
          <Text style={styles.freeUserBadge}>
            Free Plan ({accounts.length}/{FREE_ACCOUNT_LIMIT} accounts)
          </Text>
        )}
      </View>

      {/* Welcome Message for New Users */}
      {renderWelcomeMessage()}

      {/* Accounts Grid */}
      {accounts.length > 0 && (
        <View style={styles.accountsGrid}>
          {accounts.map(account => {
            const balanceChange = account.currentBalance - account.startingBalance;
            return (
              <TouchableOpacity 
                key={account.id} 
                style={[styles.accountCard, { borderLeftColor: account.color }]}
                onPress={() => navigateToAccount(account)}
              >
                <Text style={styles.accountName}>{account.name}</Text>
                <Text style={styles.accountBalance}>${account.currentBalance.toFixed(2)}</Text>
                <View style={styles.accountMeta}>
                  <Text style={styles.accountStarting}>Started: ${account.startingBalance.toFixed(2)}</Text>
                  <Text style={[styles.balanceChange, { 
                    color: balanceChange >= 0 ? '#2ecc71' : '#e74c3c' 
                  }]}>
                    {balanceChange >= 0 ? '+' : ''}${balanceChange.toFixed(2)}
                  </Text>
                </View>
                <Text style={styles.tapToManage}>Tap to manage →</Text>
              </TouchableOpacity>
            );
          })}
          
          {canAddAccount() ? (
            <TouchableOpacity style={styles.addAccountCard} onPress={handleAddAccountPress}>
              <Text style={styles.addAccountIcon}>+</Text>
              <Text style={styles.addAccountText}>Add Account</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.upgradeAccountCard} onPress={() => setUpgradeModalVisible(true)}>
              <Text style={styles.upgradeIcon}>⭐</Text>
              <Text style={styles.upgradeText}>Upgrade to Premium</Text>
              <Text style={styles.upgradeSubtext}>Add more accounts</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Premium Transfer Feature */}
      {accounts.length > 1 && isPremium && (
        <View style={styles.premiumSection}>
          <Text style={styles.premiumSectionTitle}>💎 Premium Features</Text>
          <TouchableOpacity 
            style={styles.transferButton} 
            onPress={() => setTransferModalVisible(true)}
          >
            <Text style={styles.transferIcon}>🔄</Text>
            <Text style={styles.transferText}>Transfer Between Accounts</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Account Summary - Only show if user has accounts */}
      {accounts.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Summary</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Accounts:</Text>
            <Text style={styles.summaryValue}>{accounts.length}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Balance:</Text>
            <Text style={[styles.summaryValue, { color: '#328e6e', fontSize: 18 }]}>
              ${getTotalBalance(accounts).toFixed(2)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Starting:</Text>
            <Text style={styles.summaryValue}>
              ${accounts.reduce((sum, acc) => sum + acc.startingBalance, 0).toFixed(2)}
            </Text>
          </View>
        </View>
      )}

      {/* Account Modal */}
      <Modal visible={accountModalVisible} transparent animationType="slide">
        <KeyboardAvoidingView 
          style={styles.modalContainer} 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.modalContainer}>
              <TouchableWithoutFeedback onPress={() => {}}>
                <View style={styles.modalContent}>
                  <Text style={styles.modalTitle}>Add Account</Text>
                  
                  <ScrollView 
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.modalScrollContent}
                  >
                    <TextInput
                      style={styles.input}
                      placeholder="Account Name (e.g., Everyday, Savings)"
                      placeholderTextColor="#999"
                      value={newAccount.name}
                      onChangeText={text => setNewAccount({...newAccount, name: text})}
                      returnKeyType="next"
                      blurOnSubmit={false}
                    />
                    
                    <TextInput
                      style={styles.input}
                      placeholder="Starting Balance"
                      placeholderTextColor="#999"
                      value={newAccount.startingBalance}
                      onChangeText={text => setNewAccount({...newAccount, startingBalance: text})}
                      keyboardType="numeric"
                      returnKeyType="done"
                    />
                    
                    <Text style={styles.inputLabel}>Account Color</Text>
                    <ScrollView 
                      horizontal 
                      showsHorizontalScrollIndicator={false} 
                      style={styles.colorPicker}
                      keyboardShouldPersistTaps="handled"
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
                  </ScrollView>
                  
                  <View style={styles.modalButtons}>
                    <TouchableOpacity style={styles.cancelButton} onPress={() => setAccountModalVisible(false)}>
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.saveButton} onPress={addAccount}>
                      <Text style={styles.saveButtonText}>Add</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>

      {/* One-Off Modal */}
      <Modal visible={oneOffModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Quick Transaction</Text>
            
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
              style={styles.input}
              placeholder="Description"
              placeholderTextColor="#999"
              value={newOneOff.description}
              onChangeText={text => setNewOneOff({...newOneOff, description: text})}
            />
            
            <TextInput
              style={styles.input}
              placeholder="Amount"
              placeholderTextColor="#999"
              value={newOneOff.amount}
              onChangeText={text => setNewOneOff({...newOneOff, amount: text})}
              keyboardType="numeric"
            />
            
            <Text style={styles.inputLabel}>Account</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.accountSelector}>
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
            
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setOneOffModalVisible(false)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={addOneOff}>
                <Text style={styles.saveButtonText}>Add Transaction</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Transfer Modal */}
      <Modal visible={transferModalVisible} transparent animationType="slide">
        <KeyboardAvoidingView 
          style={styles.modalContainer} 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.modalContainer}>
              <TouchableWithoutFeedback onPress={() => {}}>
                <View style={styles.modalContent}>
                  <Text style={styles.modalTitle}>Transfer Money</Text>
                  
                  <ScrollView 
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.modalScrollContent}
                  >
                    <Text style={styles.inputLabel}>From Account</Text>
                    <ScrollView 
                      horizontal 
                      showsHorizontalScrollIndicator={false} 
                      style={styles.accountSelector}
                      keyboardShouldPersistTaps="handled"
                    >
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
                        </TouchableOpacity>
                      ))}
                    </ScrollView>

                    <Text style={styles.inputLabel}>To Account</Text>
                    <ScrollView 
                      horizontal 
                      showsHorizontalScrollIndicator={false} 
                      style={styles.accountSelector}
                      keyboardShouldPersistTaps="handled"
                    >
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
                        </TouchableOpacity>
                      ))}
                    </ScrollView>

                    <TextInput
                      style={styles.input}
                      placeholder="Amount"
                      placeholderTextColor="#999"
                      value={newTransfer.amount}
                      onChangeText={text => setNewTransfer({...newTransfer, amount: text})}
                      keyboardType="numeric"
                      returnKeyType="next"
                      blurOnSubmit={false}
                    />
                    
                    <TextInput
                      style={styles.input}
                      placeholder="Description (optional)"
                      placeholderTextColor="#999"
                      value={newTransfer.description}
                      onChangeText={text => setNewTransfer({...newTransfer, description: text})}
                      returnKeyType="done"
                    />
                  </ScrollView>
                  
                  <View style={styles.modalButtons}>
                    <TouchableOpacity style={styles.cancelButton} onPress={() => setTransferModalVisible(false)}>
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.saveButton} onPress={addTransfer}>
                      <Text style={styles.saveButtonText}>Add</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>

      {/* Upgrade Modal */}
      <Modal visible={upgradeModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>⭐ Upgrade to Premium</Text>
            
            <View style={styles.featuresList}>
              <View style={styles.featureItem}>
                <Text style={styles.featureIcon}>💳</Text>
                <Text style={styles.featureText}>Up to 10 accounts</Text>
              </View>
              <View style={styles.featureItem}>
                <Text style={styles.featureIcon}>📊</Text>
                <Text style={styles.featureText}>Advanced analytics</Text>
              </View>
              <View style={styles.featureItem}>
                <Text style={styles.featureIcon}>📱</Text>
                <Text style={styles.featureText}>Export to Excel</Text>
              </View>
              <View style={styles.featureItem}>
                <Text style={styles.featureIcon}>☁️</Text>
                <Text style={styles.featureText}>Cloud backup</Text>
              </View>
            </View>

            <View style={styles.pricingCard}>
              <Text style={styles.priceText}>$4.99/month</Text>
              <Text style={styles.priceSubtext}>Cancel anytime</Text>
            </View>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setUpgradeModalVisible(false)}>
                <Text style={styles.cancelButtonText}>Maybe Later</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.upgradeButton} onPress={handleUpgradeToPremium}>
                <Text style={styles.upgradeButtonText}>Upgrade Now</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    padding: 16,
    backgroundColor: '#ffffff',
  },
  totalBalanceCard: {
    backgroundColor: '#328e6e',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  totalLabel: {
    color: '#fff',
    fontSize: 16,
    opacity: 0.9,
    marginBottom: 4,
  },
  totalAmount: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
  },
  freeUserBadge: {
    color: '#fff',
    fontSize: 12,
    opacity: 0.8,
    marginTop: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  welcomeCard: {
    backgroundColor: '#f8fdf9',
    borderRadius: 16,
    padding: 24,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#328e6e',
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 12,
    textAlign: 'center',
  },
  welcomeText: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 22,
  },
  welcomeExamples: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'left',
    marginBottom: 20,
    lineHeight: 20,
  },
  welcomeButton: {
    backgroundColor: '#328e6e',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  welcomeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  accountsGrid: {
    marginBottom: 20,
  },
  accountCard: {
    backgroundColor: '#f8fdf9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: '#e8f5e8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  accountName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  accountBalance: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#328e6e',
    marginBottom: 8,
  },
  accountMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  accountStarting: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  balanceChange: {
    fontSize: 14,
    fontWeight: '600',
  },
  addAccountCard: {
    backgroundColor: '#f8fdf9',
    borderRadius: 12,
    padding: 20,
    borderWidth: 2,
    borderColor: '#328e6e',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 120,
  },
  addAccountIcon: {
    fontSize: 32,
    color: '#328e6e',
    marginBottom: 8,
  },
  addAccountText: {
    color: '#328e6e',
    fontSize: 16,
    fontWeight: '600',
  },
  upgradeAccountCard: {
    backgroundColor: '#fff3e0',
    borderRadius: 12,
    padding: 20,
    borderWidth: 2,
    borderColor: '#ff9800',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 120,
  },
  upgradeIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  upgradeText: {
    color: '#ff9800',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  upgradeSubtext: {
    color: '#ff9800',
    fontSize: 12,
    opacity: 0.8,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  premiumSection: {
    backgroundColor: '#fff3e0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ff9800',
  },
  premiumSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 12,
    textAlign: 'center',
  },
  transferButton: {
    backgroundColor: '#ff9800',
    borderRadius: 8,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  transferIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  transferText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  tapToManage: {
    fontSize: 12,
    color: '#328e6e',
    textAlign: 'center',
    marginTop: 8,
    fontWeight: '500',
  },
  quickButton: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  expenseButton: {
    backgroundColor: '#328e6e',
  },
  transferButton: {
    backgroundColor: '#67ae6e',
  },
  disabledButton: {
    backgroundColor: '#bdc3c7',
  },
  quickButtonIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  quickButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  disabledText: {
    color: '#ecf0f1',
  },
  section: {
    backgroundColor: '#f8fdf9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e8f5e8',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f2f6',
  },
  summaryLabel: {
    fontSize: 16,
    color: '#2c3e50',
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#7f8c8d',
  },
  
  // Modal styles
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    width: '90%',
    minHeight: '50%',
    maxHeight: '80%',
    borderWidth: 1,
    borderColor: '#e8f5e8',
    alignSelf: 'center',
  },
  modalScrollContent: {
    paddingBottom: 10,
    flexGrow: 1,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#2c3e50',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
    backgroundColor: '#fff',
    color: '#2c3e50', // Ensure text is dark
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#2c3e50',
  },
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
  accountSelector: {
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
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#dee2e6',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#328e6e',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#6c757d',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  
  // Upgrade modal specific styles
  featuresList: {
    marginBottom: 20,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureIcon: {
    fontSize: 20,
    marginRight: 12,
    width: 30,
  },
  featureText: {
    fontSize: 16,
    color: '#2c3e50',
  },
  pricingCard: {
    backgroundColor: '#f8fdf9',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e8f5e8',
  },
  priceText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#328e6e',
  },
  priceSubtext: {
    fontSize: 14,
    color: '#7f8c8d',
    marginTop: 4,
  },
  upgradeButton: {
    flex: 1,
    backgroundColor: '#ff9800',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  upgradeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});