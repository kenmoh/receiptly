// import { useState, useEffect } from 'react';
// import { supabase } from '@/lib/supabase';
// import { Item } from '@/types';
// import { useAuth } from '@/contexts/AuthContext';

// export function useItems() {
//   const [items, setItems] = useState<Item[]>([]);
//   const [loading, setLoading] = useState(true);
//   const { user } = useAuth();

//   useEffect(() => {
//     if (user) {
//       fetchItems();
//       subscribeToItems();
//     }
//   }, [user]);

//   const fetchItems = async () => {
//     try {
//       const { data, error } = await supabase
//         .from('items')
//         .select('*')
//         .order('created_at', { ascending: false });

//       if (error) throw error;
//       setItems(data || []);
//     } catch (error) {
//       console.error('Error fetching items:', error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const subscribeToItems = () => {
//     const subscription = supabase
//       .channel('items_changes')
//       .on(
//         'postgres_changes',
//         {
//           event: '*',
//           schema: 'public',
//           table: 'items',
//         },
//         () => {
//           fetchItems();
//         }
//       )
//       .subscribe();

//     return () => {
//       subscription.unsubscribe();
//     };
//   };

//   const createItem = async (item: Omit<Item, 'id' | 'seller_id' | 'created_at' | 'updated_at'>) => {
//     if (!user?.id) throw new Error('User not authenticated');

//     const { data, error } = await supabase
//       .from('items')
//       .insert([{ ...item, seller_id: user.id }])
//       .select()
//       .single();

//     if (error) throw error;
//     return data;
//   };

//   const updateItem = async (id: string, updates: Partial<Item>) => {
//     const { error } = await supabase
//       .from('items')
//       .update(updates)
//       .eq('id', id);

//     if (error) throw error;
//   };

//   const deleteItem = async (id: string) => {
//     const { error } = await supabase
//       .from('items')
//       .delete()
//       .eq('id', id);

//     if (error) throw error;
//   };

//   return {
//     items,
//     loading,
//     createItem,
//     updateItem,
//     deleteItem,
//     refreshItems: fetchItems,
//   };
// }

import { generateId, getDatabase } from '@/lib/database';
import { events, REFRESH_EVENTS } from '@/lib/events';
import { Item } from '@/types';
import { useEffect, useState } from 'react';

export function useItems() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadItems();

    // Subscribe to refresh events
    const unsubscribe = events.on(REFRESH_EVENTS.ITEMS, loadItems);
    return () => unsubscribe();
  }, []);

  const loadItems = async () => {
    try {
      const db = await getDatabase();
      const results = await db.getAllAsync<Item>(
        'SELECT * FROM items ORDER BY created_at DESC'
      );
      setItems(results);
    } catch (error) {
      console.error('Error loading items:', error);
    } finally {
      setLoading(false);
    }
  };

  const createItem = async (item: Omit<Item, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const db = await getDatabase();
      const id = generateId();

      await db.runAsync(
        `INSERT INTO items (id, name, sku, description, price, cost_price, category, image_path, stock, low_stock_threshold)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        item.name,
        item.sku,
        item.description,
        item.price,
        item.cost_price,
        item.category,
        item.image_path,
        item.stock,
        item.low_stock_threshold
      );

      // Emit refresh events
      events.emit(REFRESH_EVENTS.ITEMS);
      events.emit(REFRESH_EVENTS.DASHBOARD);

      return id;
    } catch (error) {
      console.error('Error creating item:', error);
      throw error;
    }
  };

  const updateItem = async (id: string, updates: Partial<Item>) => {
    try {
      const db = await getDatabase();

      const fields = Object.keys(updates)
        .map(key => `${key} = ?`)
        .join(', ');
      const values = [...Object.values(updates), id];

      await db.runAsync(
        `UPDATE items SET ${fields} WHERE id = ?`,
        ...values
      );

      // Emit refresh events
      events.emit(REFRESH_EVENTS.ITEMS);
      events.emit(REFRESH_EVENTS.DASHBOARD);
    } catch (error) {
      console.error('Error updating item:', error);
      throw error;
    }
  };

  const deleteItem = async (id: string) => {
    try {
      const db = await getDatabase();
      await db.runAsync('DELETE FROM items WHERE id = ?', id);

      // Emit refresh events
      events.emit(REFRESH_EVENTS.ITEMS);
      events.emit(REFRESH_EVENTS.DASHBOARD);
    } catch (error) {
      console.error('Error deleting item:', error);
      throw error;
    }
  };

  const getItemById = async (id: string): Promise<Item | null> => {
    try {
      const db = await getDatabase();
      const result = await db.getFirstAsync<Item>(
        'SELECT * FROM items WHERE id = ?',
        id
      );
      return result || null;
    } catch (error) {
      console.error('Error getting item:', error);
      return null;
    }
  };

  return {
    items,
    loading,
    createItem,
    updateItem,
    deleteItem,
    getItemById,
    refreshItems: loadItems,
  };
}