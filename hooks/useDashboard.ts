import { useEffect, useState } from 'react';
import { getDatabase } from '../lib/database';
import { events, REFRESH_EVENTS } from '../lib/events';
import { DashboardStats, Document } from '../types';

export function useDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentDocs, setRecentDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();

    // Subscribe to refresh events
    const unsubscribe = events.on(REFRESH_EVENTS.DASHBOARD, loadDashboard);
    return () => unsubscribe();
  }, []);

  const loadDashboard = async () => {
    try {
      const db = await getDatabase();

      // Get current month/year
      const now = new Date();
      const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
      const currentYear = now.getFullYear();
      const monthStart = `${currentYear}-${currentMonth}-01`;

      // Calculate stats
      // Calculate stats sequentially to avoid NativeDatabase errors
      const salesResult = await db.getFirstAsync<{ total: number }>(
        `SELECT COALESCE(SUM(total), 0) as total 
         FROM documents 
         WHERE status = 'paid' 
         AND issue_date >= ?`,
        monthStart
      );

      const pendingResult = await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count 
         FROM documents 
         WHERE status IN ('sent', 'overdue')`
      );

      const lowStockResult = await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count 
         FROM items 
         WHERE stock <= low_stock_threshold`
      );

      const itemsResult = await db.getFirstAsync<{ count: number }>(
        'SELECT COUNT(*) as count FROM items'
      );

      setStats({
        total_sales_month: salesResult?.total || 0,
        pending_invoices: pendingResult?.count || 0,
        low_stock_items: lowStockResult?.count || 0,
        total_items: itemsResult?.count || 0,
      });

      // Get recent documents
      const docs = await db.getAllAsync<Document>(
        'SELECT * FROM documents ORDER BY created_at DESC LIMIT 5'
      );
      setRecentDocs(docs);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  return {
    stats,
    recentDocs,
    loading,
    refresh: loadDashboard,
  };
}