// import { useState, useEffect } from 'react';
// import { supabase } from '../lib/supabase';
// import { Document, LineItem } from '../types';
// import { useAuth } from '../contexts/AuthContext';

// export function useDocuments() {
//   const [documents, setDocuments] = useState<Document[]>([]);
//   const [loading, setLoading] = useState(true);
//   const { user } = useAuth();

//   useEffect(() => {
//     if (user) {
//       fetchDocuments();
//       subscribeToDocuments();
//     }
//   }, [user]);

//   const fetchDocuments = async () => {
//     try {
//       const { data, error } = await supabase
//         .from('documents')
//         .select(`
//           *,
//           line_items (*)
//         `)
//         .order('created_at', { ascending: false });

//       if (error) throw error;
//       setDocuments(data || []);
//     } catch (error) {
//       console.error('Error fetching documents:', error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const subscribeToDocuments = () => {
//     const subscription = supabase
//       .channel('documents_changes')
//       .on(
//         'postgres_changes',
//         {
//           event: '*',
//           schema: 'public',
//           table: 'documents',
//         },
//         () => {
//           fetchDocuments();
//         }
//       )
//       .subscribe();

//     return () => {
//       subscription.unsubscribe();
//     };
//   };

//   const createDocument = async (
//     doc: Omit<Document, 'id' | 'seller_id' | 'created_at' | 'updated_at' | 'doc_number'>,
//     lineItems: Omit<LineItem, 'id' | 'document_id' | 'created_at'>[]
//   ) => {
//     // Create document
//     const { data: document, error: docError } = await supabase
//       .from('documents')
//       .insert([doc])
//       .select()
//       .single();

//     if (docError) throw docError;

//     // Create line items
//     const itemsToInsert = lineItems.map(item => ({
//       ...item,
//       document_id: document.id,
//     }));

//     const { error: lineError } = await supabase
//       .from('line_items')
//       .insert(itemsToInsert);

//     if (lineError) throw lineError;

//     return document;
//   };

//   const updateDocument = async (
//     id: string,
//     updates: Partial<Document>,
//     lineItems?: Omit<LineItem, 'id' | 'document_id' | 'created_at'>[]
//   ) => {
//     // Update document
//     const { error: docError } = await supabase
//       .from('documents')
//       .update(updates)
//       .eq('id', id);

//     if (docError) throw docError;

//     // Update line items if provided
//     if (lineItems) {
//       // Delete existing line items
//       await supabase
//         .from('line_items')
//         .delete()
//         .eq('document_id', id);

//       // Insert new line items
//       const itemsToInsert = lineItems.map(item => ({
//         ...item,
//         document_id: id,
//       }));

//       const { error: lineError } = await supabase
//         .from('line_items')
//         .insert(itemsToInsert);

//       if (lineError) throw lineError;
//     }
//   };

//   const deleteDocument = async (id: string) => {
//     const { error } = await supabase
//       .from('documents')
//       .delete()
//       .eq('id', id);

//     if (error) throw error;
//   };

//   return {
//     documents,
//     loading,
//     createDocument,
//     updateDocument,
//     deleteDocument,
//     refreshDocuments: fetchDocuments,
//   };
// }

import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Document, LineItem } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { sendDocumentEmail } from '../lib/emailService';
import { useTheme } from '../contexts/ThemeContext';

export function useDocuments() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchDocuments();
      subscribeToDocuments();
    }
  }, [user]);

  const fetchDocuments = async () => {
    try {
      const { data, error } = await supabase
        .from('documents')
        .select(`
          *,
          line_items (*)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDocuments(data || []);
    } catch (error) {
      console.error('Error fetching documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const subscribeToDocuments = () => {
    const subscription = supabase
      .channel('documents_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'documents',
        },
        () => {
          fetchDocuments();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  };

  const createDocument = async (
    doc: Omit<Document, 'id' | 'seller_id' | 'created_at' | 'updated_at' | 'doc_number'>,
    lineItems: Omit<LineItem, 'id' | 'document_id' | 'created_at'>[]
  ) => {
    if (!user) throw new Error('No user logged in');

    // Add seller_id to the document
    const docWithSeller = {
      ...doc,
      seller_id: user.id, // ✅ THIS WAS MISSING!
    };

    // Create document
    const { data: document, error: docError } = await supabase
      .from('documents')
      .insert([docWithSeller])
      .select()
      .single();

    if (docError) throw docError;

    // Create line items
    const itemsToInsert = lineItems.map(item => ({
      ...item,
      document_id: document.id,
    }));

    const { error: lineError } = await supabase
      .from('line_items')
      .insert(itemsToInsert);

    if (lineError) throw lineError;

    return document;
  };

  const updateDocument = async (
    id: string,
    updates: Partial<Document>,
    lineItems?: Omit<LineItem, 'id' | 'document_id' | 'created_at'>[]
  ) => {
    // Update document
    const { error: docError } = await supabase
      .from('documents')
      .update(updates)
      .eq('id', id);

    if (docError) throw docError;

    // Update line items if provided
    if (lineItems) {
      // Delete existing line items
      await supabase
        .from('line_items')
        .delete()
        .eq('document_id', id);

      // Insert new line items
      const itemsToInsert = lineItems.map(item => ({
        ...item,
        document_id: id,
      }));

      const { error: lineError } = await supabase
        .from('line_items')
        .insert(itemsToInsert);

      if (lineError) throw lineError;
    }
  };

  const deleteDocument = async (id: string) => {
    const { error } = await supabase
      .from('documents')
      .delete()
      .eq('id', id);

    if (error) throw error;
  };

  return {
    documents,
    loading,
    createDocument,
    updateDocument,
    deleteDocument,
    refreshDocuments: fetchDocuments,
  };
}