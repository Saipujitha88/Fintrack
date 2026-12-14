import { ReactNode } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../contexts/AuthContext';
import LoginPage from '../pages/LoginPage';
import Dashboard from '../pages/Dashboard';
import Transactions from '../pages/Transactions';
import Budgets from '../pages/Budgets';
import Categories from '../pages/Categories';
import Alerts from '../pages/Alerts';
import Settings from '../pages/Settings';
import * as apiModule from '../lib/api';

vi.mock('react-chartjs-2', () => ({
  Doughnut: () => <div data-testid="mock-doughnut-chart" />,
  Bar: () => <div data-testid="mock-bar-chart" />,
}));

function renderWithProviders(ui: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

describe('Page component smoke tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('renders LoginPage without crashing', () => {
    renderWithProviders(<LoginPage />);
    expect(screen.getByText('Sign in to FinTrack')).toBeInTheDocument();
  });

  it('renders Dashboard with overview data', async () => {
    vi.spyOn(apiModule.dashboardAPI, 'getOverview').mockResolvedValue({
      data: {
        period: { start_date: '2026-11-14', end_date: '2026-12-14', days: 30 },
        financial_summary: {
          total_income: 50000,
          total_expenses: 12000,
          net_amount: 38000,
          savings_rate: 76,
          transaction_count: 5,
        },
        budget_summary: {
          total_budgets: 2,
          active_budgets: 2,
          exceeded_budgets: 0,
          warning_budgets: 1,
          budget_utilization: 50,
        },
        alert_summary: {
          total_alerts: 1,
          unread_alerts: 1,
          critical_alerts: 0,
        },
        spending_by_category: [
          { category_name: 'Food', category_type: 'expense', amount: 4000, transaction_count: 3 },
        ],
        recent_transactions: [],
      },
    } as unknown as Awaited<ReturnType<typeof apiModule.dashboardAPI.getOverview>>);

    renderWithProviders(<Dashboard />);
    expect(await screen.findByText('Dashboard')).toBeInTheDocument();
    expect(await screen.findByText('Total Income')).toBeInTheDocument();
  });

  it('renders Transactions page without crashing', async () => {
    vi.spyOn(apiModule.transactionsAPI, 'getAll').mockResolvedValue({
      data: [],
    } as unknown as Awaited<ReturnType<typeof apiModule.transactionsAPI.getAll>>);
    vi.spyOn(apiModule.categoriesAPI, 'getAll').mockResolvedValue({
      data: [],
    } as unknown as Awaited<ReturnType<typeof apiModule.categoriesAPI.getAll>>);

    renderWithProviders(<Transactions />);
    expect(await screen.findByText('Transactions')).toBeInTheDocument();
    expect(screen.getByText('Add Transaction')).toBeInTheDocument();
  });

  it('renders Budgets page without crashing', async () => {
    vi.spyOn(apiModule.budgetsAPI, 'getAll').mockResolvedValue({
      data: [],
    } as unknown as Awaited<ReturnType<typeof apiModule.budgetsAPI.getAll>>);

    renderWithProviders(<Budgets />);
    expect(await screen.findByText('Budgets')).toBeInTheDocument();
    expect(await screen.findByText('No budgets found')).toBeInTheDocument();
  });

  it('renders Categories page without crashing', async () => {
    vi.spyOn(apiModule.categoriesAPI, 'getAll').mockResolvedValue({
      data: [],
    } as unknown as Awaited<ReturnType<typeof apiModule.categoriesAPI.getAll>>);

    renderWithProviders(<Categories />);
    expect(await screen.findByText('Categories')).toBeInTheDocument();
    expect(screen.getByText('Income Categories')).toBeInTheDocument();
    expect(screen.getByText('Expense Categories')).toBeInTheDocument();
  });

  it('renders Alerts page without crashing', async () => {
    vi.spyOn(apiModule.alertsAPI, 'getAll').mockResolvedValue({
      data: [],
    } as unknown as Awaited<ReturnType<typeof apiModule.alertsAPI.getAll>>);

    renderWithProviders(<Alerts />);
    expect(await screen.findByText('Alerts')).toBeInTheDocument();
    expect(await screen.findByText('No alerts')).toBeInTheDocument();
  });

  it('renders Settings page without crashing', async () => {
    vi.spyOn(apiModule.authAPI, 'getCurrentUser').mockResolvedValue({
      data: {
        id: 1,
        email: 'admin@example.com',
        full_name: 'Admin User',
        is_active: true,
        role: 'user',
      },
    } as unknown as Awaited<ReturnType<typeof apiModule.authAPI.getCurrentUser>>);

    renderWithProviders(<Settings />);
    expect(await screen.findByText('Settings')).toBeInTheDocument();
    expect(screen.getByText('General Settings')).toBeInTheDocument();
  });
});
