import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Item } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

export function useItems() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchItems();
      subscribeToItems();
    }
  }, [user]);

  const fetchItems = async () => {
    try {
      const { data, error } = await supabase
        .from('items')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setItems(data || []);
    } catch (error) {
      console.error('Error fetching items:', error);
    } finally {
      setLoading(false);
    }
  };

  const subscribeToItems = () => {
    const subscription = supabase
      .channel('items_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'items',
        },
        () => {
          fetchItems();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  };

  const createItem = async (item: Omit<Item, 'id' | 'seller_id' | 'created_at' | 'updated_at'>) => {
    if (!user?.id) throw new Error('User not authenticated');
    
    const { data, error } = await supabase
      .from('items')
      .insert([{ ...item, seller_id: user.id }])
      .select()
      .single();

    if (error) throw error;
    return data;
  };

  const updateItem = async (id: string, updates: Partial<Item>) => {
    const { error } = await supabase
      .from('items')
      .update(updates)
      .eq('id', id);

    if (error) throw error;
  };

  const deleteItem = async (id: string) => {
    const { error } = await supabase
      .from('items')
      .delete()
      .eq('id', id);

    if (error) throw error;
  };

  return {
    items,
    loading,
    createItem,
    updateItem,
    deleteItem,
    refreshItems: fetchItems,
  };
}