export interface Account {
    id: string;
    name: string;
    startingBalance: number;
    currentBalance: number;
    color: string;
  }
  
  export interface IncomeExpense {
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
  
  export interface OneOffTransaction {
    id: string;
    description: string;
    type: 'expense' | 'income';
    amount: number;
    accountId: string;
    category: string;
    date: string;
  }
  
  export interface Transfer {
    id: string;
    fromAccountId: string;
    toAccountId: string;
    amount: number;
    description: string;
    date: string;
  }
  
  export interface Category {
    id: string;
    name: string;
    icon: string;
  }
  
  export type TabName = 'accounts' | 'setup' | 'transactions' | 'debts';