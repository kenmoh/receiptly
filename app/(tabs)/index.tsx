import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Dimensions,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { useDashboard } from '../../hooks/useDashboard';
import { useProfile } from '../../hooks/useProfile';

const { width } = Dimensions.get('window');

export default function Dashboard() {
  const { colors } = useTheme();
  const { profile } = useProfile();
  const { stats, recentDocs, loading, refresh } = useDashboard();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return colors.success;
      case 'sent':
        return colors.info;
      case 'overdue':
        return colors.error;
      case 'draft':
        return colors.textSecondary;
      default:
        return colors.textSecondary;
    }
  };

  const styles = createStyles(colors);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.businessName}>{profile?.business_name || 'My Business'}</Text>
        </View>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/create-invoice')}
        >
          <Ionicons name="add" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        <View style={[styles.statCard, { backgroundColor: colors.primary + '20' }]}>
          <View style={styles.statIconContainer}>
            <Ionicons name="cash-outline" size={24} color={colors.primary} />
          </View>
          <Text style={styles.statValue}>
            {profile?.currency || 'USD'} {stats?.total_sales_month?.toFixed(2) || '0.00'}
          </Text>
          <Text style={styles.statLabel}>Sales This Month</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: colors.warning + '20' }]}>
          <View style={styles.statIconContainer}>
            <Ionicons name="time-outline" size={24} color={colors.warning} />
          </View>
          <Text style={styles.statValue}>{stats?.pending_invoices || 0}</Text>
          <Text style={styles.statLabel}>Pending Invoices</Text>
        </View>
      </View>

      <View style={styles.statsContainer}>
        <View style={[styles.statCard, { backgroundColor: colors.error + '20' }]}>
          <View style={styles.statIconContainer}>
            <Ionicons name="alert-circle-outline" size={24} color={colors.error} />
          </View>
          <Text style={styles.statValue}>{stats?.low_stock_items || 0}</Text>
          <Text style={styles.statLabel}>Low Stock Items</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: colors.success + '20' }]}>
          <View style={styles.statIconContainer}>
            <Ionicons name="cube-outline" size={24} color={colors.success} />
          </View>
          <Text style={styles.statValue}>{stats?.total_items || 0}</Text>
          <Text style={styles.statLabel}>Total Items</Text>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/create-invoice')}
          >
            <View style={[styles.actionIcon, { backgroundColor: colors.primary + '20' }]}>
              <Ionicons name="document-text-outline" size={24} color={colors.primary} />
            </View>
            <Text style={styles.actionText}>New Invoice</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/create-invoice')}
          >
            <View style={[styles.actionIcon, { backgroundColor: colors.success + '20' }]}>
              <Ionicons name="receipt-outline" size={24} color={colors.success} />
            </View>
            <Text style={styles.actionText}>New Receipt</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/add-item')}
          >
            <View style={[styles.actionIcon, { backgroundColor: colors.info + '20' }]}>
              <Ionicons name="add-circle-outline" size={24} color={colors.info} />
            </View>
            <Text style={styles.actionText}>Add Item</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Recent Documents */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Documents</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/invoices')}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        {recentDocs.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="document-outline" size={48} color={colors.textSecondary} />
            <Text style={styles.emptyText}>No documents yet</Text>
            <Text style={styles.emptySubtext}>Create your first invoice or receipt</Text>
          </View>
        ) : (
          recentDocs.map((doc) => (
            <TouchableOpacity
              key={doc.id}
              style={styles.docCard}
              onPress={() => router.push(`/document/${doc.id}`)}
            >
              <View style={styles.docIcon}>
                <Ionicons
                  name={doc.type === 'invoice' ? 'document-text' : 'receipt'}
                  size={20}
                  color={colors.primary}
                />
              </View>
              <View style={styles.docInfo}>
                <Text style={styles.docNumber}>{doc.doc_number}</Text>
                <Text style={styles.docCustomer}>{doc.customer_name}</Text>
                <Text style={styles.docDate}>
                  {format(new Date(doc.issue_date), 'MMM d, yyyy')}
                </Text>
              </View>
              <View style={styles.docRight}>
                <Text style={styles.docAmount}>
                  {profile?.currency || 'USD'} {doc.total.toFixed(2)}
                </Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(doc.status) + '20' }]}>
                  <Text style={[styles.statusText, { color: getStatusColor(doc.status) }]}>
                    {doc.status}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 16,
  },
  greeting: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  businessName: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginTop: 4,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  statIconContainer: {
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  section: {
    padding: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
  seeAll: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
  },
  actionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionText: {
    fontSize: 12,
    color: colors.text,
    textAlign: 'center',
  },
  docCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  docIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  docInfo: {
    flex: 1,
  },
  docNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  docCustomer: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  docDate: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  docRight: {
    alignItems: 'flex-end',
  },
  docAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
});


// import { useAuth } from '@/contexts/AuthContext';
// import { useTheme } from '@/contexts/ThemeContext';
// import { supabase } from '@/lib/supabase';
// import { DashboardStats, Document } from '@/types';
// import { Ionicons } from '@expo/vector-icons';
// import { format } from 'date-fns';
// import { useRouter } from 'expo-router';
// import React, { useEffect, useState } from 'react';
// import {
//   Dimensions,
//   RefreshControl,
//   ScrollView,
//   StyleSheet,
//   Text,
//   TouchableOpacity,
//   View,
// } from 'react-native';

// const { width } = Dimensions.get('window');

// export default function Dashboard() {
//   const { colors } = useTheme();
//   const { profile } = useAuth();
//   const router = useRouter();
//   const [stats, setStats] = useState<DashboardStats | null>(null);
//   const [recentDocs, setRecentDocs] = useState<Document[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);

//   useEffect(() => {
//     loadDashboard();
//   }, []);

//   const loadDashboard = async () => {
//     try {
//       // Fetch stats using RPC
//       const { data: statsData } = await supabase.rpc('get_dashboard_stats', {
//         seller_uuid: profile?.id,
//       });

//       if (statsData) setStats(statsData);

//       // Fetch recent documents
//       const { data: docs } = await supabase
//         .from('documents')
//         .select('*')
//         .order('created_at', { ascending: false })
//         .limit(5);

//       if (docs) setRecentDocs(docs);
//     } catch (error) {
//       console.error('Error loading dashboard:', error);
//     } finally {
//       setLoading(false);
//       setRefreshing(false);
//     }
//   };

//   const onRefresh = () => {
//     setRefreshing(true);
//     loadDashboard();
//   };

//   const getStatusColor = (status: string) => {
//     switch (status) {
//       case 'paid':
//         return colors.success;
//       case 'sent':
//         return colors.info;
//       case 'overdue':
//         return colors.error;
//       case 'draft':
//         return colors.textSecondary;
//       default:
//         return colors.textSecondary;
//     }
//   };

//   const styles = createStyles(colors);

//   return (
//     <ScrollView
//       style={styles.container}
//       refreshControl={
//         <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
//       }
//     >
//       <View style={styles.header}>
//         <View>
//           <Text style={styles.greeting}>Welcome back,</Text>
//           <Text style={styles.businessName}>{profile?.business_name}</Text>
//         </View>
//         <TouchableOpacity
//           style={styles.addButton}
//           onPress={() => router.push('/create-invoice')}
//         >
//           <Ionicons name="add" size={24} color="#ffffff" />
//         </TouchableOpacity>
//       </View>

//       {/* Stats Cards */}
//       <View style={styles.statsContainer}>
//         <View style={[styles.statCard, { backgroundColor: colors.primary + '20' }]}>
//           <View style={styles.statIconContainer}>
//             <Ionicons name="cash-outline" size={24} color={colors.primary} />
//           </View>
//           <Text style={styles.statValue}>
//             {profile?.currency} {stats?.total_sales_month?.toFixed(2) || '0.00'}
//           </Text>
//           <Text style={styles.statLabel}>Sales This Month</Text>
//         </View>

//         <View style={[styles.statCard, { backgroundColor: colors.warning + '20' }]}>
//           <View style={styles.statIconContainer}>
//             <Ionicons name="time-outline" size={24} color={colors.warning} />
//           </View>
//           <Text style={styles.statValue}>{stats?.pending_invoices || 0}</Text>
//           <Text style={styles.statLabel}>Pending Invoices</Text>
//         </View>
//       </View>

//       <View style={styles.statsContainer}>
//         <View style={[styles.statCard, { backgroundColor: colors.error + '20' }]}>
//           <View style={styles.statIconContainer}>
//             <Ionicons name="alert-circle-outline" size={24} color={colors.error} />
//           </View>
//           <Text style={styles.statValue}>{stats?.low_stock_items || 0}</Text>
//           <Text style={styles.statLabel}>Low Stock Items</Text>
//         </View>

//         <View style={[styles.statCard, { backgroundColor: colors.success + '20' }]}>
//           <View style={styles.statIconContainer}>
//             <Ionicons name="cube-outline" size={24} color={colors.success} />
//           </View>
//           <Text style={styles.statValue}>{stats?.total_items || 0}</Text>
//           <Text style={styles.statLabel}>Total Items</Text>
//         </View>
//       </View>

//       {/* Quick Actions */}
//       <View style={styles.section}>
//         <Text style={styles.sectionTitle}>Quick Actions</Text>
//         <View style={styles.actionsContainer}>
//           <TouchableOpacity
//             style={styles.actionButton}
//             onPress={() => router.push('/create-invoice')}
//           >
//             <View style={[styles.actionIcon, { backgroundColor: colors.primary + '20' }]}>
//               <Ionicons name="document-text-outline" size={24} color={colors.primary} />
//             </View>
//             <Text style={styles.actionText}>New Invoice</Text>
//           </TouchableOpacity>

//           <TouchableOpacity
//             style={styles.actionButton}
//             onPress={() => router.push('/create-receipt')}
//           >
//             <View style={[styles.actionIcon, { backgroundColor: colors.success + '20' }]}>
//               <Ionicons name="receipt-outline" size={24} color={colors.success} />
//             </View>
//             <Text style={styles.actionText}>New Receipt</Text>
//           </TouchableOpacity>

//           <TouchableOpacity
//             style={styles.actionButton}
//             onPress={() => router.push('/add-item')}
//           >
//             <View style={[styles.actionIcon, { backgroundColor: colors.info + '20' }]}>
//               <Ionicons name="add-circle-outline" size={24} color={colors.info} />
//             </View>
//             <Text style={styles.actionText}>Add Item</Text>
//           </TouchableOpacity>
//         </View>
//       </View>

//       {/* Recent Documents */}
//       <View style={styles.section}>
//         <View style={styles.sectionHeader}>
//           <Text style={styles.sectionTitle}>Recent Documents</Text>
//           <TouchableOpacity onPress={() => router.push('/(tabs)/invoices')}>
//             <Text style={styles.seeAll}>See All</Text>
//           </TouchableOpacity>
//         </View>

//         {recentDocs.length === 0 ? (
//           <View style={styles.emptyState}>
//             <Ionicons name="document-outline" size={48} color={colors.textSecondary} />
//             <Text style={styles.emptyText}>No documents yet</Text>
//             <Text style={styles.emptySubtext}>Create your first invoice or receipt</Text>
//           </View>
//         ) : (
//           recentDocs.map((doc) => (
//             <TouchableOpacity
//               key={doc.id}
//               style={styles.docCard}
//               onPress={() => router.push(`/document/${doc.id}`)}
//             >
//               <View style={styles.docIcon}>
//                 <Ionicons
//                   name={doc.type === 'invoice' ? 'document-text' : 'receipt'}
//                   size={20}
//                   color={colors.primary}
//                 />
//               </View>
//               <View style={styles.docInfo}>
//                 <Text style={styles.docNumber}>{doc.doc_number}</Text>
//                 <Text style={styles.docCustomer}>{doc.customer_name}</Text>
//                 <Text style={styles.docDate}>
//                   {format(new Date(doc.issue_date), 'MMM d, yyyy')}
//                 </Text>
//               </View>
//               <View style={styles.docRight}>
//                 <Text style={styles.docAmount}>
//                   {profile?.currency} {doc.total.toFixed(2)}
//                 </Text>
//                 <View style={[styles.statusBadge, { backgroundColor: getStatusColor(doc.status) + '20' }]}>
//                   <Text style={[styles.statusText, { color: getStatusColor(doc.status) }]}>
//                     {doc.status}
//                   </Text>
//                 </View>
//               </View>
//             </TouchableOpacity>
//           ))
//         )}
//       </View>
//     </ScrollView>
//   );
// }

// const createStyles = (colors: any) => StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: colors.background,
//   },
//   header: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     padding: 20,
//     paddingTop: 16,
//   },
//   greeting: {
//     fontSize: 14,
//     color: colors.textSecondary,
//   },
//   businessName: {
//     fontSize: 24,
//     fontWeight: '700',
//     color: colors.text,
//     marginTop: 4,
//   },
//   addButton: {
//     width: 48,
//     height: 48,
//     borderRadius: 24,
//     backgroundColor: colors.primary,
//     justifyContent: 'center',
//     alignItems: 'center',
//     shadowColor: colors.primary,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.3,
//     shadowRadius: 8,
//     elevation: 4,
//   },
//   statsContainer: {
//     flexDirection: 'row',
//     paddingHorizontal: 20,
//     gap: 12,
//     marginBottom: 12,
//   },
//   statCard: {
//     flex: 1,
//     padding: 16,
//     borderRadius: 16,
//     alignItems: 'center',
//   },
//   statIconContainer: {
//     marginBottom: 8,
//   },
//   statValue: {
//     fontSize: 24,
//     fontWeight: '700',
//     color: colors.text,
//     marginBottom: 4,
//   },
//   statLabel: {
//     fontSize: 12,
//     color: colors.textSecondary,
//     textAlign: 'center',
//   },
//   section: {
//     padding: 20,
//   },
//   sectionHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 16,
//   },
//   sectionTitle: {
//     fontSize: 18,
//     fontWeight: '600',
//     color: colors.text,
//   },
//   seeAll: {
//     fontSize: 14,
//     color: colors.primary,
//     fontWeight: '600',
//   },

//   actionsContainer: {
//     flexDirection: 'row',
//     gap: 12,
//   },
//   actionButton: {
//     flex: 1,
//     alignItems: 'center',
//   },
//   actionIcon: {
//     width: 56,
//     height: 56,
//     borderRadius: 28,
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: 8,
//   },
//   actionText: {
//     fontSize: 12,
//     color: colors.text,
//     textAlign: 'center',
//   },
//   docCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: colors.card,
//     padding: 16,
//     borderRadius: 12,
//     marginBottom: 12,
//     borderWidth: 1,
//     borderColor: colors.border,
//   },
//   docIcon: {
//     width: 40,
//     height: 40,
//     borderRadius: 20,
//     backgroundColor: colors.primary + '20',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: 12,
//   },
//   docInfo: {
//     flex: 1,
//   },
//   docNumber: {
//     fontSize: 16,
//     fontWeight: '600',
//     color: colors.text,
//     marginBottom: 2,
//   },
//   docCustomer: {
//     fontSize: 14,
//     color: colors.textSecondary,
//     marginBottom: 2,
//   },
//   docDate: {
//     fontSize: 12,
//     color: colors.textSecondary,
//   },
//   docRight: {
//     alignItems: 'flex-end',
//   },
//   docAmount: {
//     fontSize: 16,
//     fontWeight: '600',
//     color: colors.text,
//     marginBottom: 4,
//   },
//   statusBadge: {
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//     borderRadius: 8,
//   },
//   statusText: {
//     fontSize: 12,
//     fontWeight: '600',
//     textTransform: 'capitalize',
//   },
//   emptyState: {
//     alignItems: 'center',
//     paddingVertical: 40,
//   },
//   emptyText: {
//     fontSize: 16,
//     fontWeight: '600',
//     color: colors.text,
//     marginTop: 12,
//   },
//   emptySubtext: {
//     fontSize: 14,
//     color: colors.textSecondary,
//     marginTop: 4,
//   },
// });
