import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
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

interface Account {
  id: string;
  name: string;
  startingBalance: number;
  currentBalance: number;
  color: string;
}

interface Transaction {
  id: string;
  accountId: string;
  description: string;
  type: 'expense' | 'income';
  amount: number;
  category: string;
  date: string;
  frequency?: 'weekly' | 'fortnightly' | 'monthly' | 'one-off';
  isRecurring: boolean;
}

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

export default function AccountDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [account, setAccount] = useState<Account | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState<'expense' | 'income'>('expense');
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [calendarDate, setCalendarDate] = useState(new Date());

  const [newTransaction, setNewTransaction] = useState({
    description: '',
    amount: '',
    category: 'other',
    date: new Date().toISOString().split('T')[0],
    frequency: 'one-off' as 'weekly' | 'fortnightly' | 'monthly' | 'one-off',
    isRecurring: false,
  });

  useEffect(() => {
    loadAccountData();
    loadTransactions();
  }, [id]);

  const loadAccountData = async () => {
    try {
      const savedAccounts = await AsyncStorage.getItem('pocketwise_accounts');
      if (savedAccounts) {
        const accounts: Account[] = JSON.parse(savedAccounts);
        const foundAccount = accounts.find(acc => acc.id === id);
        if (foundAccount) {
          setAccount(foundAccount);
        } else {
          Alert.alert('Error', 'Account not found');
          router.back();
        }
      }
    } catch (error) {
      console.error('Error loading account:', error);
    }
  };

  const loadTransactions = async () => {
    try {
      const savedTransactions = await AsyncStorage.getItem('pocketwise_transactions');
      if (savedTransactions) {
        const allTransactions: Transaction[] = JSON.parse(savedTransactions);
        const accountTransactions = allTransactions.filter(t => t.accountId === id);
        setTransactions(accountTransactions);
      }
    } catch (error) {
      console.error('Error loading transactions:', error);
    }
  };

  const saveTransactions = async (updatedTransactions: Transaction[]) => {
    try {
      // Get all transactions first
      const savedTransactions = await AsyncStorage.getItem('pocketwise_transactions');
      let allTransactions: Transaction[] = savedTransactions ? JSON.parse(savedTransactions) : [];
      
      // Remove existing transactions for this account
      allTransactions = allTransactions.filter(t => t.accountId !== id);
      
      // Add updated transactions for this account
      allTransactions = [...allTransactions, ...updatedTransactions];
      
      await AsyncStorage.setItem('pocketwise_transactions', JSON.stringify(allTransactions));
    } catch (error) {
      console.error('Error saving transactions:', error);
    }
  };

  const formatDateForDisplay = (dateString: string) => {
    try {
      const date = new Date(dateString);
      // Use the user's locale for date formatting
      return date.toLocaleDateString();
    } catch {
      return dateString;
    }
  };

  const formatDateForInput = (date: Date) => {
    // Always store in ISO format (YYYY-MM-DD) for consistency
    return date.toISOString().split('T')[0];
  };

  const getCalendarDays = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    
    // First day of the month
    const firstDay = new Date(year, month, 1);
    // Last day of the month
    const lastDay = new Date(year, month + 1, 0);
    // Start of calendar (might include days from previous month)
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());
    
    const days = [];
    const currentDate = new Date(startDate);
    
    // Generate 6 weeks (42 days) to ensure we cover the full month
    for (let i = 0; i < 42; i++) {
      days.push(new Date(currentDate));
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return { days, firstDay, lastDay };
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(calendarDate);
    if (direction === 'prev') {
      newDate.setMonth(newDate.getMonth() - 1);
    } else {
      newDate.setMonth(newDate.getMonth() + 1);
    }
    setCalendarDate(newDate);
  };

  const handleDateSelect = (selectedDate: Date) => {
    setNewTransaction({
      ...newTransaction,
      date: formatDateForInput(selectedDate)
    });
    setDatePickerVisible(false);
  };

  const openDatePicker = () => {
    console.log('Date picker opening...'); // Debug log
    console.log('Current modalVisible state:', modalVisible); // Check if main modal is open
    console.log('Current datePickerVisible state:', datePickerVisible);
    
    // Set calendar to show the currently selected date's month
    const currentDate = new Date(newTransaction.date);
    setCalendarDate(currentDate);
    setDatePickerVisible(true);
    
    console.log('Date picker should now be visible'); // Debug log
  };

  const openModal = (type: 'expense' | 'income') => {
    console.log('Opening modal for:', type);
    setModalType(type);
    setNewTransaction({
      ...newTransaction,
      category: type === 'income' ? 'income' : 'other'
    });
    setModalVisible(true);
    console.log('Modal should now be visible, modalVisible:', true);
  };

  const addTransaction = async () => {
    if (!newTransaction.description.trim() || !newTransaction.amount) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    const transaction: Transaction = {
      id: Date.now().toString(),
      accountId: id!,
      description: newTransaction.description.trim(),
      type: modalType,
      amount: parseFloat(newTransaction.amount),
      category: newTransaction.category,
      date: newTransaction.date,
      frequency: newTransaction.isRecurring ? newTransaction.frequency : undefined,
      isRecurring: newTransaction.isRecurring,
    };

    const updatedTransactions = [transaction, ...transactions];
    setTransactions(updatedTransactions);
    await saveTransactions(updatedTransactions);
    
    resetForm();
    setModalVisible(false);
  };

  const resetForm = () => {
    setNewTransaction({
      description: '',
      amount: '',
      category: 'other',
      date: new Date().toISOString().split('T')[0],
      frequency: 'one-off',
      isRecurring: false,
    });
  };

  const handleClose = () => {
    console.log('Closing transaction modal');
    resetForm();
    setModalVisible(false);
    setDatePickerVisible(false); // Also close date picker if open
  };

  const getCategoryInfo = (categoryId: string) => {
    return CATEGORIES.find(cat => cat.id === categoryId) || CATEGORIES.find(cat => cat.id === 'other')!;
  };

  const formatAmount = (amount: number, type: 'expense' | 'income') => {
    const sign = type === 'expense' ? '-' : '+';
    const color = type === 'expense' ? '#e74c3c' : '#27ae60';
    return { text: `${sign}$${amount.toFixed(2)}`, color };
  };

  const getFrequencyDisplay = (frequency?: string) => {
    if (!frequency || frequency === 'one-off') return '';
    return ` • ${frequency}`;
  };

  const calculateBalance = () => {
    if (!account) return { currentBalance: 0, netChange: 0 };
    
    const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const currentBalance = account.startingBalance + totalIncome - totalExpenses;
    const netChange = currentBalance - account.startingBalance;
    
    return { currentBalance, netChange, totalIncome, totalExpenses };
  };

  if (!account) {
    return (
      <View style={styles.container}>
        <Text>Loading...</Text>
      </View>
    );
  }

  const { currentBalance, netChange, totalIncome, totalExpenses } = calculateBalance();

  return (
    <View style={styles.container}>
      {/* Compact Header */}
      <View style={[styles.header, { backgroundColor: account.color }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.accountName}>{account.name}</Text>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {/* Transactions List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          
          {transactions.length === 0 ? (
            <Text style={styles.emptyText}>
              No transactions yet. Add your first income or expense below!
            </Text>
          ) : (
            transactions.map(transaction => {
              const category = getCategoryInfo(transaction.category);
              const amount = formatAmount(transaction.amount, transaction.type);
              
              return (
                <View key={transaction.id} style={styles.transactionCard}>
                  <View style={styles.transactionLeft}>
                    <Text style={styles.categoryIcon}>{category.icon}</Text>
                    <View style={styles.transactionDetails}>
                      <Text style={styles.transactionDescription}>
                        {transaction.description}
                      </Text>
                      <Text style={styles.transactionMeta}>
                        {transaction.date}{getFrequencyDisplay(transaction.frequency)}
                        {transaction.isRecurring && (
                          <Text style={styles.recurringBadge}> • Recurring</Text>
                        )}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.transactionAmount, { color: amount.color }]}>
                    {amount.text}
                  </Text>
                </View>
              );
            })
          )}
        </View>

        {/* Account Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Summary</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Income:</Text>
            <Text style={[styles.summaryValue, { color: '#27ae60' }]}>
              +${totalIncome.toFixed(2)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Expenses:</Text>
            <Text style={[styles.summaryValue, { color: '#e74c3c' }]}>
              -${totalExpenses.toFixed(2)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Net Change:</Text>
            <Text style={[styles.summaryValue, { 
              color: netChange >= 0 ? '#27ae60' : '#e74c3c',
              fontSize: 18,
              fontWeight: 'bold'
            }]}>
              {netChange >= 0 ? '+' : ''}${netChange.toFixed(2)}
            </Text>
          </View>
        </View>
        
        {/* Add some bottom padding so content doesn't get hidden behind fixed buttons */}
        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Fixed Action Buttons at Bottom */}
      <View style={styles.fixedActionButtons}>
        <TouchableOpacity 
          style={[styles.actionButton, styles.expenseButton]} 
          onPress={() => {
            console.log('Expense button pressed');
            openModal('expense');
          }}
        >
          <Text style={styles.actionText}>Add Expense</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.actionButton, styles.incomeButton]} 
          onPress={() => {
            console.log('Income button pressed');
            openModal('income');
          }}
        >
          <Text style={styles.actionText}>Add Income</Text>
        </TouchableOpacity>
      </View>

      {/* Date Picker Modal - Render with higher zIndex */}
      <Modal 
        visible={datePickerVisible} 
        transparent 
        animationType="slide"
      >
        <View style={styles.datePickerOverlay}>
          <View style={styles.datePickerContent}>
            <Text style={styles.datePickerTitle}>Select Date</Text>
            
            {/* Calendar Header */}
            <View style={styles.calendarHeader}>
              <TouchableOpacity 
                style={styles.calendarNavButton}
                onPress={() => navigateMonth('prev')}
              >
                <Text style={styles.calendarNavText}>←</Text>
              </TouchableOpacity>
              
              <Text style={styles.calendarMonth}>
                {calendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </Text>
              
              <TouchableOpacity 
                style={styles.calendarNavButton}
                onPress={() => navigateMonth('next')}
              >
                <Text style={styles.calendarNavText}>→</Text>
              </TouchableOpacity>
            </View>

            {/* Days of week header */}
            <View style={styles.calendarWeekHeader}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                <Text key={day} style={styles.calendarWeekDay}>{day}</Text>
              ))}
            </View>

            {/* Calendar Grid */}
            <View style={styles.calendarGrid}>
              {getCalendarDays(calendarDate).days.map((day, index) => {
                const isCurrentMonth = day.getMonth() === calendarDate.getMonth();
                const isSelected = formatDateForInput(day) === newTransaction.date;
                const isToday = formatDateForInput(day) === formatDateForInput(new Date());
                
                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.calendarDay,
                      !isCurrentMonth && styles.calendarDayOtherMonth,
                      isSelected && styles.calendarDaySelected,
                      isToday && styles.calendarDayToday
                    ]}
                    onPress={() => {
                      console.log('Date selected:', day);
                      handleDateSelect(day);
                    }}
                  >
                    <Text style={[
                      styles.calendarDayText,
                      !isCurrentMonth && styles.calendarDayTextOtherMonth,
                      isSelected && styles.calendarDayTextSelected,
                      isToday && styles.calendarDayTextToday
                    ]}>
                      {day.getDate()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            
            {/* Action Buttons */}
            <View style={styles.datePickerButtons}>
              <TouchableOpacity 
                style={styles.datePickerCancelButton} 
                onPress={() => {
                  console.log('Date picker cancelled');
                  setDatePickerVisible(false);
                }}
              >
                <Text style={styles.datePickerCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.datePickerTodayButton} 
                onPress={() => {
                  console.log('Today selected');
                  handleDateSelect(new Date());
                }}
              >
                <Text style={styles.datePickerTodayText}>Today</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Transaction Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <KeyboardAvoidingView 
          style={styles.modalContainer} 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.modalContainer}>
              <TouchableWithoutFeedback onPress={() => {}}>
                <View style={styles.modalContent}>
                  <Text style={styles.modalTitle}>
                    Add {modalType === 'expense' ? 'Expense' : 'Income'}
                  </Text>
                  
                  <ScrollView 
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.modalScrollContent}
                  >
                    {/* Date Input - First */}
                    <Text style={styles.inputLabel}>Date</Text>
                    <TouchableOpacity
                      style={styles.dateButton}
                      onPress={openDatePicker}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.dateButtonText}>
                        {formatDateForDisplay(newTransaction.date)}
                      </Text>
                      <Text style={styles.dateButtonIcon}>📅</Text>
                    </TouchableOpacity>

                    {/* Description - Second */}
                    <Text style={styles.inputLabel}>Description</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="What is this for?"
                      placeholderTextColor="#999"
                      value={newTransaction.description}
                      onChangeText={text => setNewTransaction({...newTransaction, description: text})}
                      returnKeyType="next"
                      blurOnSubmit={false}
                    />
                    
                    {/* Amount - Third */}
                    <Text style={styles.inputLabel}>Amount</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="0.00"
                      placeholderTextColor="#999"
                      value={newTransaction.amount}
                      onChangeText={text => setNewTransaction({...newTransaction, amount: text})}
                      keyboardType="numeric"
                      returnKeyType="done"
                    />

                    {/* Category Selector - Fourth */}
                    <Text style={styles.inputLabel}>Category</Text>
                    <ScrollView 
                      horizontal 
                      showsHorizontalScrollIndicator={false} 
                      style={styles.categorySelector}
                      keyboardShouldPersistTaps="handled"
                    >
                      {modalType === 'income' ? (
                        // For income: show only income category + invisible placeholders
                        <>
                          <TouchableOpacity
                            style={[
                              styles.categoryButton,
                              newTransaction.category === 'income' && styles.selectedCategory
                            ]}
                            onPress={() => setNewTransaction({...newTransaction, category: 'income'})}
                          >
                            <Text style={styles.categoryIcon}>💰</Text>
                            <Text style={styles.categoryName}>Income</Text>
                          </TouchableOpacity>
                          {/* Add invisible placeholders to match expense width */}
                          {CATEGORIES.filter(cat => cat.id !== 'income').map(category => (
                            <TouchableOpacity
                              key={category.id}
                              style={[styles.categoryButton, styles.invisibleCategory]}
                              disabled={true}
                            >
                              <Text style={[styles.categoryIcon, styles.invisibleText]}>
                                {category.icon}
                              </Text>
                              <Text style={[styles.categoryName, styles.invisibleText]}>
                                {category.name}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </>
                      ) : (
                        // For expense: show all categories except income
                        CATEGORIES.filter(cat => cat.id !== 'income').map(category => (
                          <TouchableOpacity
                            key={category.id}
                            style={[
                              styles.categoryButton,
                              newTransaction.category === category.id && styles.selectedCategory
                            ]}
                            onPress={() => setNewTransaction({...newTransaction, category: category.id})}
                          >
                            <Text style={styles.categoryIcon}>{category.icon}</Text>
                            <Text style={styles.categoryName}>{category.name}</Text>
                          </TouchableOpacity>
                        ))
                      )}
                    </ScrollView>

                    {/* Recurring Toggle - Fifth */}
                    <View style={styles.recurringSection}>
                      <TouchableOpacity
                        style={styles.recurringToggle}
                        onPress={() => setNewTransaction({
                          ...newTransaction, 
                          isRecurring: !newTransaction.isRecurring
                        })}
                      >
                        <View style={[
                          styles.checkbox, 
                          newTransaction.isRecurring && styles.checkboxChecked
                        ]}>
                          {newTransaction.isRecurring && (
                            <Text style={styles.checkmark}>✓</Text>
                          )}
                        </View>
                        <Text style={styles.recurringLabel}>Recurring transaction</Text>
                      </TouchableOpacity>

                      {newTransaction.isRecurring && (
                        <View style={styles.frequencySelector}>
                          <Text style={styles.inputLabel}>Frequency (starting from selected date)</Text>
                          <View style={styles.frequencyButtons}>
                            {['weekly', 'fortnightly', 'monthly'].map(freq => (
                              <TouchableOpacity
                                key={freq}
                                style={[
                                  styles.frequencyButton,
                                  newTransaction.frequency === freq && styles.selectedFrequency
                                ]}
                                onPress={() => setNewTransaction({...newTransaction, frequency: freq as any})}
                              >
                                <Text style={[
                                  styles.frequencyText,
                                  newTransaction.frequency === freq && styles.selectedFrequencyText
                                ]}>
                                  {freq.charAt(0).toUpperCase() + freq.slice(1)}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </View>
                      )}
                    </View>
                  </ScrollView>
                  
                  <View style={styles.modalButtons}>
                    <TouchableOpacity style={styles.cancelButton} onPress={handleClose}>
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.saveButton} onPress={addTransaction}>
                      <Text style={styles.saveButtonText}>Add</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
        
        {/* Date Picker Modal - Overlay on Transaction Modal */}
        {datePickerVisible && (
          <View style={styles.datePickerOverlayInModal}>
            <View style={styles.datePickerContent}>
              <Text style={styles.datePickerTitle}>Select Date</Text>
              
              {/* Calendar Header */}
              <View style={styles.calendarHeader}>
                <TouchableOpacity 
                  style={styles.calendarNavButton}
                  onPress={() => navigateMonth('prev')}
                >
                  <Text style={styles.calendarNavText}>←</Text>
                </TouchableOpacity>
                
                <Text style={styles.calendarMonth}>
                  {calendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </Text>
                
                <TouchableOpacity 
                  style={styles.calendarNavButton}
                  onPress={() => navigateMonth('next')}
                >
                  <Text style={styles.calendarNavText}>→</Text>
                </TouchableOpacity>
              </View>

              {/* Days of week header */}
              <View style={styles.calendarWeekHeader}>
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <Text key={day} style={styles.calendarWeekDay}>{day}</Text>
                ))}
              </View>

              {/* Calendar Grid */}
              <View style={styles.calendarGrid}>
                {getCalendarDays(calendarDate).days.map((day, index) => {
                  const isCurrentMonth = day.getMonth() === calendarDate.getMonth();
                  const isSelected = formatDateForInput(day) === newTransaction.date;
                  const isToday = formatDateForInput(day) === formatDateForInput(new Date());
                  
                  return (
                    <TouchableOpacity
                      key={index}
                      style={[
                        styles.calendarDay,
                        !isCurrentMonth && styles.calendarDayOtherMonth,
                        isSelected && styles.calendarDaySelected,
                        isToday && styles.calendarDayToday
                      ]}
                      onPress={() => {
                        console.log('Date selected:', day);
                        handleDateSelect(day);
                      }}
                    >
                      <Text style={[
                        styles.calendarDayText,
                        !isCurrentMonth && styles.calendarDayTextOtherMonth,
                        isSelected && styles.calendarDayTextSelected,
                        isToday && styles.calendarDayTextToday
                      ]}>
                        {day.getDate()}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              
              {/* Action Buttons */}
              <View style={styles.datePickerButtons}>
                <TouchableOpacity 
                  style={styles.datePickerCancelButton} 
                  onPress={() => {
                    console.log('Date picker cancelled');
                    setDatePickerVisible(false);
                  }}
                >
                  <Text style={styles.datePickerCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.datePickerTodayButton} 
                  onPress={() => {
                    console.log('Today selected');
                    handleDateSelect(new Date());
                  }}
                >
                  <Text style={styles.datePickerTodayText}>Today</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  backButton: {
    marginBottom: 20,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  headerContent: {
    alignItems: 'center',
  },
  accountName: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  accountBalance: {
    color: '#fff',
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  accountStarting: {
    color: '#fff',
    fontSize: 14,
    opacity: 0.9,
  },
  content: {
    flex: 1,
    padding: 16,
    paddingBottom: 100, // Extra space for fixed buttons
  },
  bottomSpacer: {
    height: 20,
  },
  fixedActionButtons: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e8f5e8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 8,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  actionButton: {
    flex: 1,
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  expenseButton: {
    backgroundColor: '#e74c3c',
  },
  incomeButton: {
    backgroundColor: '#27ae60',
  },
  actionText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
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
  emptyText: {
    textAlign: 'center',
    color: '#7f8c8d',
    fontSize: 16,
    fontStyle: 'italic',
    paddingVertical: 20,
  },
  transactionCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f2f6',
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  categoryIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  transactionDetails: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  transactionMeta: {
    fontSize: 12,
    color: '#7f8c8d',
    marginTop: 2,
  },
  recurringBadge: {
    color: '#328e6e',
    fontWeight: '600',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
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
    minHeight: '65%',
    maxHeight: '85%',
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
    color: '#2c3e50',
    width: '100%',
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#2c3e50',
  },
  categorySelector: {
    marginBottom: 20,
    maxHeight: 120,
    width: '100%',
  },
  categoryButton: {
    alignItems: 'center',
    padding: 8,
    marginRight: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
    backgroundColor: '#f8f9fa',
    minWidth: 80,
    width: 80,
  },
  invisibleCategory: {
    opacity: 0,
    borderColor: 'transparent',
    backgroundColor: 'transparent',
  },
  invisibleText: {
    opacity: 0,
  },
  selectedCategory: {
    borderColor: '#328e6e',
    backgroundColor: '#e8f5e8',
  },
  categoryName: {
    fontSize: 10,
    textAlign: 'center',
    color: '#2c3e50',
    marginTop: 4,
  },
  recurringSection: {
    marginBottom: 20,
    width: '100%',
  },
  recurringToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: '#328e6e',
    borderRadius: 4,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#328e6e',
  },
  checkmark: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  recurringLabel: {
    fontSize: 16,
    color: '#2c3e50',
  },
  frequencySelector: {
    marginTop: 8,
  },
  frequencyButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  frequencyButton: {
    flex: 1,
    padding: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  selectedFrequency: {
    backgroundColor: '#328e6e',
    borderColor: '#328e6e',
  },
  frequencyText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
  },
  selectedFrequencyText: {
    color: '#fff',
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

  // Date picker styles
  dateButton: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    backgroundColor: '#fff',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 48,
  },
  dateButtonText: {
    fontSize: 16,
    color: '#2c3e50',
  },
  dateButtonIcon: {
    fontSize: 18,
  },
  datePickerOverlayInModal: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  datePickerContent: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    width: '90%',
    maxWidth: 350,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 10,
  },
  datePickerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 16,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  calendarNavButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  calendarNavText: {
    fontSize: 18,
    color: '#328e6e',
    fontWeight: 'bold',
  },
  calendarMonth: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  calendarWeekHeader: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  calendarWeekDay: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    color: '#7f8c8d',
    fontWeight: '600',
    paddingVertical: 8,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  calendarDay: {
    width: '14.28%', // 100% / 7 days
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  calendarDaySelected: {
    backgroundColor: '#328e6e',
    borderRadius: 20,
  },
  calendarDayToday: {
    backgroundColor: '#fff3e0',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#ff9800',
  },
  calendarDayOtherMonth: {
    opacity: 0.3,
  },
  calendarDayText: {
    fontSize: 16,
    color: '#2c3e50',
  },
  calendarDayTextSelected: {
    color: '#fff',
    fontWeight: 'bold',
  },
  calendarDayTextToday: {
    color: '#ff9800',
    fontWeight: 'bold',
  },
  calendarDayTextOtherMonth: {
    color: '#bdc3c7',
  },
  datePickerButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  datePickerCancelButton: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#dee2e6',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  datePickerTodayButton: {
    flex: 1,
    backgroundColor: '#328e6e',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  datePickerCancelText: {
    color: '#6c757d',
    fontSize: 16,
    fontWeight: '600',
  },
  datePickerTodayText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});