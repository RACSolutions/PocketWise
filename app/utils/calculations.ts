import { Account, IncomeExpense, OneOffTransaction, Transfer } from '../types';

export const convertToMonthly = (amount: number, frequency: string): number => {
  switch (frequency) {
    case 'weekly': return amount * 4.33;
    case 'fortnightly': return amount * 2.17;
    case 'monthly': return amount;
    case 'one-off': return 0;
    default: return 0;
  }
};

export const calculateAccountBalance = (
  account: Account,
  incomeExpenses: IncomeExpense[],
  oneOffTransactions: OneOffTransaction[],
  transfers: Transfer[]
): number => {
  let balance = account.startingBalance;

  // Add/subtract recurring income/expenses (simplified for demo)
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

export const getTotalBalance = (accounts: Account[]): number => {
  return accounts.reduce((sum, acc) => sum + acc.currentBalance, 0);
};