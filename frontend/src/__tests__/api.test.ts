import { describe, it, expect } from 'vitest';
import { mapBudget, mapAlert, RawBudget, RawAlert } from '../lib/api';

describe('API data mappers', () => {
  it('mapBudget maps limit_amount and numeric fields to UI Budget shape', () => {
    const raw: RawBudget = {
      id: 1,
      user_id: 10,
      name: 'Monthly Food Budget',
      category_id: 2,
      category_name: 'Food',
      category_type: 'expense',
      limit_amount: '5000.00',
      period: 'monthly',
      start_date: '2026-12-01T00:00:00',
      end_date: '2026-12-31T23:59:59',
      alert_threshold: 80,
      is_active: true,
      is_current: true,
      spent_amount: '1250.50',
      remaining_amount: '3749.50',
      percentage_used: 25.01,
      created_at: '2026-12-01T00:00:00',
      updated_at: '2026-12-01T00:00:00',
    };

    const mapped = mapBudget(raw);
    expect(mapped.amount).toBe(5000);
    expect(mapped.spent_amount).toBe(1250.5);
    expect(mapped.remaining_amount).toBe(3749.5);
    expect(mapped.percentage_used).toBe(25.01);
  });

  it('mapBudget provides sensible defaults when progress fields are omitted', () => {
    const raw: RawBudget = {
      id: 2,
      user_id: 10,
      name: 'Weekly Travel',
      category_id: 3,
      limit_amount: 1000,
      period: 'weekly',
      start_date: '2026-12-01T00:00:00',
      end_date: '2026-12-07T23:59:59',
      is_active: true,
      created_at: '2026-12-01T00:00:00',
      updated_at: '2026-12-01T00:00:00',
    };

    const mapped = mapBudget(raw);
    expect(mapped.amount).toBe(1000);
    expect(mapped.spent_amount).toBe(0);
    expect(mapped.remaining_amount).toBe(1000);
    expect(mapped.percentage_used).toBe(0);
  });

  it('mapAlert sets is_read based on alert status', () => {
    const base: Omit<RawAlert, 'status'> = {
      id: 1,
      user_id: 10,
      title: 'Budget Warning',
      message: 'You reached 80% of your budget',
      alert_type: 'budget_warning',
      priority: 'medium',
      created_at: '2026-12-01T00:00:00',
    };

    expect(mapAlert({ ...base, status: 'unread' }).is_read).toBe(false);
    expect(mapAlert({ ...base, status: 'read' }).is_read).toBe(true);
    expect(mapAlert({ ...base, status: 'dismissed' }).is_read).toBe(true);
  });
});
