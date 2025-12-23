import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Image,
  RefreshControl,
  Alert,
} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { useItems } from '../../hooks/useItems';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Item } from '../../types';

export default function Inventory() {
  const { colors } = useTheme();
  const { items, loading, deleteItem, refreshItems } = useItems();
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const filteredItems = items.filter(
    (item) =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.sku?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshItems();
    setRefreshing(false);
  };

  const handleDeleteItem = (item: Item) => {
    Alert.alert(
      'Delete Item',
      `Are you sure you want to delete "${item.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteItem(item.id);
            } catch (error: any) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: Item }) => {
    const isLowStock = item.stock <= item.low_stock_threshold;

    return (
      <TouchableOpacity
        style={styles.itemCard}
        onPress={() => router.push(`/item/${item.id}`)}
      >
        <View style={styles.itemLeft}>
          {item.image_path ? (
            <Image source={{ uri: item.image_path }} style={styles.itemImage} />
          ) : (
            <View style={[styles.itemImagePlaceholder, { backgroundColor: colors.primary + '20' }]}>
              <Ionicons name="cube-outline" size={24} color={colors.primary} />
            </View>
          )}
          <View style={styles.itemInfo}>
            <Text style={styles.itemName}>{item.name}</Text>
            {item.sku && <Text style={styles.itemSku}>SKU: {item.sku}</Text>}
            {item.category && (
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryText}>{item.category}</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.itemRight}>
          <Text style={styles.itemPrice}>${item.price.toFixed(2)}</Text>
          <View
            style={[
              styles.stockBadge,
              {
                backgroundColor: isLowStock
                  ? colors.error + '20'
                  : colors.success + '20',
              },
            ]}
          >
            <Text
              style={[
                styles.stockText,
                { color: isLowStock ? colors.error : colors.success },
              ]}
            >
              {item.stock} in stock
            </Text>
          </View>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDeleteItem(item)}
          >
            <Ionicons name="trash-outline" size={20} color={colors.error} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const styles = createStyles(colors);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search items..."
            placeholderTextColor={colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/add-item')}
        >
          <Ionicons name="add" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {filteredItems.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="cube-outline" size={64} color={colors.textSecondary} />
          <Text style={styles.emptyText}>
            {searchQuery ? 'No items found' : 'No items yet'}
          </Text>
          <Text style={styles.emptySubtext}>
            {searchQuery
              ? 'Try a different search term'
              : 'Add your first inventory item'}
          </Text>
          {!searchQuery && (
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => router.push('/add-item')}
            >
              <Text style={styles.emptyButtonText}>Add Item</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
        />
      )}
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.border,
    height: 48,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    padding: 16,
  },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemLeft: {
    flex: 1,
    flexDirection: 'row',
    gap: 12,
  },
  itemImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  itemImagePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  itemSku: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primary + '20',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '600',
  },
  itemRight: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  itemPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  stockBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  stockText: {
    fontSize: 12,
    fontWeight: '600',
  },
  deleteButton: {
    padding: 4,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 8,
    textAlign: 'center',
  },
  emptyButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 24,
  },
  emptyButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});

// import { useTheme } from '@/contexts/ThemeContext';
// import { useItems } from '@/hooks/useItems';
// import { Item } from '@/types';
// import { Ionicons } from '@expo/vector-icons';
// import { useRouter } from 'expo-router';
// import React, { useState } from 'react';
// import {
//   Alert,
//   FlatList,
//   Image,
//   RefreshControl,
//   StyleSheet,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   View,
// } from 'react-native';

// export default function Inventory() {
//   const { colors } = useTheme();
//   const { items, loading, deleteItem, refreshItems } = useItems();
//   const router = useRouter();
//   const [searchQuery, setSearchQuery] = useState('');
//   const [refreshing, setRefreshing] = useState(false);


//   const filteredItems = items.filter(
//     (item) =>
//       item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
//       item.sku?.toLowerCase().includes(searchQuery.toLowerCase()) ||
//       item.category?.toLowerCase().includes(searchQuery.toLowerCase())
//   );

//   const onRefresh = async () => {
//     setRefreshing(true);
//     await refreshItems();
//     setRefreshing(false);
//   };

//   const handleDeleteItem = (item: Item) => {
//     Alert.alert(
//       'Delete Item',
//       `Are you sure you want to delete "${item.name}"?`,
//       [
//         { text: 'Cancel', style: 'cancel' },
//         {
//           text: 'Delete',
//           style: 'destructive',
//           onPress: async () => {
//             try {
//               await deleteItem(item.id);
//             } catch (error: any) {
//               Alert.alert('Error', error.message);
//             }
//           },
//         },
//       ]
//     );
//   };
//   const renderItem = ({ item }: { item: Item }) => {
//     const isLowStock = item.stock <= item.low_stock_threshold;

//     return (
//       <TouchableOpacity
//         style={styles.itemCard}
//         onPress={() => router.push(`/item/${item.id}`)}

//       >
//         <View style={styles.itemLeft}>
//           {item.image_url ? (
//             <Image src={item.image_url} style={styles.itemImage} />
//           ) : (
//             <View style={[styles.itemImagePlaceholder, { backgroundColor: colors.primary + '20' }]}>
//               <Ionicons name="cube-outline" size={24} color={colors.primary} />
//             </View>
//           )}
//           <View style={styles.itemInfo}>
//             <Text style={styles.itemName}>{item.name}</Text>
//             {item.sku && <Text style={styles.itemSku}>SKU: {item.sku}</Text>}
//             {item.category && (
//               <View style={styles.categoryBadge}>
//                 <Text style={styles.categoryText}>{item.category}</Text>
//               </View>
//             )}
//           </View>
//         </View>

//         <View style={styles.itemRight}>
//           <Text style={styles.itemPrice}>${item.price.toFixed(2)}</Text>
//           <View
//             style={[
//               styles.stockBadge,
//               {
//                 backgroundColor: isLowStock
//                   ? colors.error + '20'
//                   : colors.success + '20',
//               },
//             ]}
//           >
//             <Text
//               style={[
//                 styles.stockText,
//                 { color: isLowStock ? colors.error : colors.success },
//               ]}
//             >
//               {item.stock} in stock
//             </Text>
//           </View>
//           <TouchableOpacity
//             style={styles.deleteButton}
//             onPress={() => handleDeleteItem(item)}
//           >
//             <Ionicons name="trash-outline" size={20} color={colors.error} />
//           </TouchableOpacity>
//         </View>
//       </TouchableOpacity>
//     );
//   };

//   const styles = createStyles(colors);

//   return (
//     <View style={styles.container}>
//       <View style={styles.header}>
//         <View style={styles.searchContainer}>
//           <Ionicons name="search" size={20} color={colors.textSecondary} />
//           <TextInput
//             style={styles.searchInput}
//             placeholder="Search items..."
//             placeholderTextColor={colors.textSecondary}
//             value={searchQuery}
//             onChangeText={setSearchQuery}
//           />
//           {searchQuery.length > 0 && (
//             <TouchableOpacity onPress={() => setSearchQuery('')}>
//               <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
//             </TouchableOpacity>
//           )}
//         </View>
//         <TouchableOpacity
//           style={styles.addButton}
//           onPress={() => router.push('/add-item')}
//         >
//           <Ionicons name="add" size={24} color="#ffffff" />
//         </TouchableOpacity>
//       </View>

//       {filteredItems.length === 0 ? (
//         <View style={styles.emptyState}>
//           <Ionicons name="cube-outline" size={64} color={colors.textSecondary} />
//           <Text style={styles.emptyText}>
//             {searchQuery ? 'No items found' : 'No items yet'}
//           </Text>
//           <Text style={styles.emptySubtext}>
//             {searchQuery
//               ? 'Try a different search term'
//               : 'Add your first inventory item'}
//           </Text>
//           {!searchQuery && (
//             <TouchableOpacity
//               style={styles.emptyButton}
//               onPress={() => router.push('/add-item')}
//             >
//               <Text style={styles.emptyButtonText}>Add Item</Text>
//             </TouchableOpacity>
//           )}
//         </View>
//       ) : (
//         <FlatList
//           data={filteredItems}
//           renderItem={renderItem}
//           keyExtractor={(item) => item.id}
//           contentContainerStyle={styles.list}
//           refreshControl={
//             <RefreshControl
//               refreshing={refreshing}
//               onRefresh={onRefresh}
//               tintColor={colors.primary}
//             />
//           }
//         />
//       )}
//     </View>
//   );
// }

// const createStyles = (colors: any) => StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: colors.background,
//   },
//   header: {
//     flexDirection: 'row',
//     padding: 16,
//     gap: 12,
//   },
//   searchContainer: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: colors.card,
//     borderRadius: 12,
//     paddingHorizontal: 16,
//     borderWidth: 1,
//     borderColor: colors.border,
//     height: 48,
//     gap: 8,
//   },
//   searchInput: {
//     flex: 1,
//     fontSize: 16,
//     color: colors.text,
//   },
//   addButton: {
//     width: 48,
//     height: 48,
//     borderRadius: 24,
//     backgroundColor: colors.primary,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   list: {
//     padding: 16,
//   },
//   itemCard: {
//     flexDirection: 'row',
//     backgroundColor: colors.card,
//     padding: 16,
//     borderRadius: 12,
//     marginBottom: 12,
//     borderWidth: 1,
//     borderColor: colors.border,
//   },
//   itemLeft: {
//     flex: 1,
//     flexDirection: 'row',
//     gap: 12,
//   },
//   itemImage: {
//     width: 70,
//     height: 70,
//     borderRadius: 8,
//     objectFit: 'cover',
//   },
//   itemImagePlaceholder: {
//     width: 70,
//     height: 70,
//     borderRadius: 8,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   itemInfo: {
//     flex: 1,
//     justifyContent: 'center',
//   },
//   itemName: {
//     fontSize: 16,
//     fontWeight: '600',
//     color: colors.text,
//     marginBottom: 4,
//   },
//   itemSku: {
//     fontSize: 12,
//     color: colors.textSecondary,
//     marginBottom: 4,
//   },
//   categoryBadge: {
//     alignSelf: 'flex-start',
//     backgroundColor: colors.primary + '20',
//     paddingHorizontal: 8,
//     paddingVertical: 2,
//     borderRadius: 8,
//   },
//   categoryText: {
//     fontSize: 11,
//     color: colors.primary,
//     fontWeight: '600',
//   },
//   itemRight: {
//     alignItems: 'flex-end',
//     justifyContent: 'space-between',
//   },
//   itemPrice: {
//     fontSize: 18,
//     fontWeight: '700',
//     color: colors.text,
//   },
//   stockBadge: {
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//     borderRadius: 8,
//   },
//   stockText: {
//     fontSize: 12,
//     fontWeight: '600',
//   },
//   deleteButton: {
//     padding: 4,
//   },
//   emptyState: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     padding: 32,
//   },
//   emptyText: {
//     fontSize: 18,
//     fontWeight: '600',
//     color: colors.text,
//     marginTop: 16,
//   },
//   emptySubtext: {
//     fontSize: 14,
//     color: colors.textSecondary,
//     marginTop: 8,
//     textAlign: 'center',
//   },
//   emptyButton: {
//     backgroundColor: colors.primary,
//     paddingHorizontal: 24,
//     paddingVertical: 12,
//     borderRadius: 12,
//     marginTop: 24,
//   },
//   emptyButtonText: {
//     color: '#ffffff',
//     fontSize: 16,
//     fontWeight: '600',
//   },
// });