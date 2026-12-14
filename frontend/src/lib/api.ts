import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token');
    }
    return Promise.reject(error);
  }
);

// ---- Types ----

export interface User {
  id: number;
  email: string;
  full_name?: string;
  is_active: boolean;
  role: string;
}

export interface Category {
  id: number;
  user_id: number;
  name: string;
  type: 'income' | 'expense';
  description?: string;
}

export interface Transaction {
  id: number;
  user_id: number;
  date: string;
  amount: number;
  description: string;
  merchant?: string;
  transaction_type: 'income' | 'expense';
  category_id?: number;
  category_name?: string;
  category_type?: string;
  raw_description?: string;
  reference_id?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface TransactionCreate {
  date: string;
  amount: number;
  description: string;
  merchant?: string;
  transaction_type: 'income' | 'expense';
  category_id?: number;
  raw_description?: string;
  reference_id?: string;
  notes?: string;
}

export interface Budget {
  id: number;
  user_id: number;
  name: string;
  category_id: number;
  category_name?: string;
  category_type?: string;
  amount: number;
  period: 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  start_date: string;
  end_date: string;
  alert_threshold?: number;
  is_active: boolean;
  is_current?: boolean;
  spent_amount: number;
  remaining_amount: number;
  percentage_used: number;
  created_at: string;
  updated_at: string;
}

interface BudgetFormData {
  category_id: number;
  amount: number;
  period: string;
  start_date: string;
  end_date?: string;
}

export interface Alert {
  id: number;
  user_id: number;
  title: string;
  message: string;
  alert_type: string;
  priority: string;
  status: 'unread' | 'read' | 'dismissed';
  is_read: boolean;
  action_url?: string;
  transaction_id?: number;
  budget_id?: number;
  category_id?: number;
  transaction_amount?: number;
  budget_name?: string;
  category_name?: string;
  created_at: string;
  read_at?: string;
  dismissed_at?: string;
}

export interface DashboardOverview {
  period: { start_date: string; end_date: string; days: number };
  financial_summary: {
    total_income: number;
    total_expenses: number;
    net_amount: number;
    savings_rate: number;
    transaction_count: number;
  };
  budget_summary: {
    total_budgets: number;
    active_budgets: number;
    exceeded_budgets: number;
    warning_budgets: number;
    budget_utilization: number;
  };
  alert_summary: {
    total_alerts: number;
    unread_alerts: number;
    critical_alerts: number;
  };
  spending_by_category: Array<{
    category_name: string;
    category_type: string;
    amount: number;
    transaction_count: number;
  }>;
  recent_transactions: Array<{
    id: number;
    date: string;
    amount: number;
    description: string;
    merchant?: string;
    transaction_type: string;
    category_name?: string;
  }>;
}

// ---- Mappers & helpers: backend field names -> what the UI components expect ----

export interface RawBudget extends Omit<Budget, 'amount' | 'spent_amount' | 'remaining_amount' | 'percentage_used'> {
  limit_amount: number | string;
  spent_amount?: number | string | null;
  remaining_amount?: number | string | null;
  percentage_used?: number | string | null;
}

export interface RawAlert extends Omit<Alert, 'is_read'> {
  status: 'unread' | 'read' | 'dismissed';
}

interface RawCategorySpending {
  category_name: string;
  category_type: string;
  total_amount: number;
  amount?: number;
  transaction_count: number;
}

export function extractErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (Array.isArray(detail)) {
      return detail
        .map((err: { msg?: string; message?: string }) => err.msg || err.message || String(err))
        .join(', ');
    }
    if (typeof detail === 'string' && detail.trim()) {
      return detail;
    }
    if (error.message) {
      return error.message;
    }
  } else if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export function mapBudget(raw: RawBudget): Budget {
  return {
    ...raw,
    amount: Number(raw.limit_amount),
    spent_amount: Number(raw.spent_amount ?? 0),
    remaining_amount: Number(raw.remaining_amount ?? raw.limit_amount),
    percentage_used: Number(raw.percentage_used ?? 0),
  };
}

export function mapAlert(raw: RawAlert): Alert {
  return {
    ...raw,
    is_read: raw.status !== 'unread',
  };
}

function defaultBudgetEndDate(startDate: string): string {
  const d = new Date(startDate);
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString();
}

// ---- API modules ----

export const authAPI = {
  login: (data: { email: string; password: string }) =>
    api.post<{ access_token: string; token_type: string }>('/auth/login', data),
  getCurrentUser: () => api.get<User>('/users/me'),
};

export const categoriesAPI = {
  getAll: () => api.get<Category[]>('/categories/'),
  create: (data: { name: string; type: string; description?: string }) =>
    api.post<Category>('/categories/', { name: data.name, type: data.type }),
  update: (id: number, data: Partial<{ name: string; type: string; description?: string }>) =>
    api.put<Category>(`/categories/${id}`, { name: data.name, type: data.type }),
  delete: (id: number) => api.delete(`/categories/${id}`),
};

export const transactionsAPI = {
  getAll: (params?: Record<string, unknown>) => api.get<Transaction[]>('/transactions/', { params }),
  create: (data: TransactionCreate) => api.post<Transaction>('/transactions/', data),
  update: (id: number, data: Partial<TransactionCreate>) =>
    api.put<Transaction>(`/transactions/${id}`, data),
  delete: (id: number) => api.delete(`/transactions/${id}`),
};

export const budgetsAPI = {
  getAll: () => api.get<RawBudget[]>('/budgets/').then((res) => ({ ...res, data: res.data.map(mapBudget) })),
  create: (data: BudgetFormData) =>
    api
      .post<RawBudget>('/budgets/', {
        name: `${data.period.charAt(0).toUpperCase()}${data.period.slice(1)} Budget`,
        category_id: data.category_id,
        limit_amount: data.amount,
        period: data.period,
        start_date: data.start_date,
        end_date: data.end_date || defaultBudgetEndDate(data.start_date),
      })
      .then((res) => ({ ...res, data: mapBudget(res.data) })),
  update: (id: number, data: Partial<BudgetFormData>) =>
    api
      .put<RawBudget>(`/budgets/${id}`, {
        ...(data.category_id !== undefined && { category_id: data.category_id }),
        ...(data.amount !== undefined && { limit_amount: data.amount }),
        ...(data.period !== undefined && { period: data.period }),
        ...(data.start_date !== undefined && { start_date: data.start_date }),
        ...(data.end_date !== undefined && { end_date: data.end_date }),
      })
      .then((res) => ({ ...res, data: mapBudget(res.data) })),
  delete: (id: number) => api.delete(`/budgets/${id}`),
};

export const alertsAPI = {
  getAll: (params?: { limit?: number }) =>
    api.get<RawAlert[]>('/alerts/', { params }).then((res) => ({ ...res, data: res.data.map(mapAlert) })),
  markAsRead: (id: number) => api.post('/alerts/mark-read', { alert_ids: [id] }),
  delete: (id: number) => api.delete(`/alerts/${id}`),
};

export const dashboardAPI = {
  getOverview: (params?: { period_days?: number }) =>
    api.get<DashboardOverview>('/dashboard/overview', { params }).then((res) => ({
      ...res,
      data: {
        ...res.data,
        spending_by_category: ((res.data.spending_by_category || []) as unknown as RawCategorySpending[]).map((item) => ({
          ...item,
          amount: item.total_amount,
        })),
      },
    })),
};

export default api;
