import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useItems } from '../hooks/useItems';

export default function AddItem() {
  const { colors } = useTheme();
  const { createItem } = useItems();
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [category, setCategory] = useState('');
  const [stock, setStock] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });

  if (!result.canceled) {
    const uri = result.assets[0].uri;
    const fileName = `item_${Date.now()}.jpg`;
    const destUri = `${FileSystem.documentDirectory}${fileName}`;

    try {
      await FileSystem.copyAsync({ from: uri, to: destUri });
      setImagePath(destUri);
    } catch (error) {
      console.error('Error saving image:', error);
      Alert.alert('Error', 'Failed to save image');
    }
  }
};

  const handleSave = async () => {
    if (!name.trim() || !price || !stock) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    const priceNum = parseFloat(price);
    const stockNum = parseInt(stock);
    const costPriceNum = costPrice ? parseFloat(costPrice) : null;
    const thresholdNum = parseInt(lowStockThreshold);

    if (isNaN(priceNum) || priceNum < 0) {
      Alert.alert('Error', 'Invalid price');
      return;
    }

    if (isNaN(stockNum) || stockNum < 0) {
      Alert.alert('Error', 'Invalid stock quantity');
      return;
    }

    setLoading(true);
    try {
      await createItem({
        name: name.trim(),
        sku: sku.trim() || null,
        description: description.trim() || null,
        price: priceNum,
        cost_price: costPriceNum,
        category: category.trim() || null,
        image_path: imagePath,
        stock: stockNum,
        
        low_stock_threshold: thresholdNum,
      });

      Alert.alert('Success', 'Item added successfully', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const styles = createStyles(colors);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
       <Stack.Screen options={{
        headerRight: ()=>(
           <TouchableOpacity
          onPress={handleSave}
          disabled={loading}
          style={styles.saveButton}
        >
          <Text style={[styles.saveButtonText, loading && styles.saveButtonTextDisabled]}>
            {loading ? 'Saving...' : 'Save'}
          </Text>
        </TouchableOpacity>)
      }}/>
      
          <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
        {/* Image Picker */}
        <TouchableOpacity style={styles.imageContainer} onPress={pickImage}>
          {imagePath ? (
            <Image source={{ uri: imagePath }} style={styles.image} />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="camera" size={32} color={colors.textSecondary} />
              <Text style={styles.imageText}>Add Photo</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Name */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Name *</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Item name"
            placeholderTextColor={colors.textSecondary}
          />
        </View>

        {/* SKU */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>SKU</Text>
          <TextInput
            style={styles.input}
            value={sku}
            onChangeText={setSku}
            placeholder="Stock keeping unit"
            placeholderTextColor={colors.textSecondary}
          />
        </View>

        {/* Category */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Category</Text>
          <TextInput
            style={styles.input}
            value={category}
            onChangeText={setCategory}
            placeholder="e.g., Electronics, Clothing"
            placeholderTextColor={colors.textSecondary}
          />
        </View>

        {/* Description */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Item description"
            placeholderTextColor={colors.textSecondary}
            multiline
            numberOfLines={4}
          />
        </View>

        {/* Price */}
        <View style={styles.row}>
          <View style={[styles.inputGroup, styles.halfWidth]}>
            <Text style={styles.label}>Price *</Text>
            <TextInput
              style={styles.input}
              value={price}
              onChangeText={setPrice}
              placeholder="0.00"
              placeholderTextColor={colors.textSecondary}
              keyboardType="decimal-pad"
            />
          </View>

          <View style={[styles.inputGroup, styles.halfWidth]}>
            <Text style={styles.label}>Cost Price</Text>
            <TextInput
              style={styles.input}
              value={costPrice}
              onChangeText={setCostPrice}
              placeholder="0.00"
              placeholderTextColor={colors.textSecondary}
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        {/* Stock */}
        <View style={styles.row}>
          <View style={[styles.inputGroup, styles.halfWidth]}>
            <Text style={styles.label}>Stock Quantity *</Text>
            <TextInput
              style={styles.input}
              value={stock}
              onChangeText={setStock}
              placeholder="0"
              placeholderTextColor={colors.textSecondary}
              keyboardType="number-pad"
            />
          </View>

          <View style={[styles.inputGroup, styles.halfWidth]}>
            <Text style={styles.label}>Low Stock Alert</Text>
            <TextInput
              style={styles.input}
              value={lowStockThreshold}
              onChangeText={setLowStockThreshold}
              placeholder="5"
              placeholderTextColor={colors.textSecondary}
              keyboardType="number-pad"
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
  saveButton: {
    padding: 4,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
  },
  saveButtonTextDisabled: {
    opacity: 0.5,
  },
  form: {
    flex: 1,
  },
  formContent: {
    padding: 20,
  },
  imageContainer: {
    alignSelf: 'center',
    marginBottom: 24,
  },
  image: {
    width: 120,
    height: 120,
    borderRadius: 12,
  },
  imagePlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageText: {
    marginTop: 8,
    fontSize: 12,
    color: colors.textSecondary,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: colors.text,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfWidth: {
    flex: 1,
  },
});

// import React, { useState } from 'react';
// import {
//   View,
//   Text,
//   StyleSheet,
//   ScrollView,
//   TextInput,
//   TouchableOpacity,
//   KeyboardAvoidingView,
//   Platform,
//   Alert,
//   Image,
// } from 'react-native';
// import { useTheme } from '../contexts/ThemeContext';
// import { useItems } from '../hooks/useItems';
// import { Ionicons } from '@expo/vector-icons';
// import { useRouter } from 'expo-router';
// import * as ImagePicker from 'expo-image-picker';
// import * as FileSystem from 'expo-file-system';

// export default function AddItem() {
//   const { colors } = useTheme();
//   const { createItem } = useItems();
//   const router = useRouter();

//   const [name, setName] = useState('');
//   const [sku, setSku] = useState('');
//   const [description, setDescription] = useState('');
//   const [price, setPrice] = useState('');
//   const [costPrice, setCostPrice] = useState('');
//   const [category, setCategory] = useState('');
//   const [stock, setStock] = useState('');
//   const [lowStockThreshold, setLowStockThreshold] = useState('5');
//   const [imagePath, setImagePath] = useState<string | null>(null);
//   const [loading, setLoading] = useState(false);

//   const pickImage = async () => {
//     const result = await ImagePicker.launchImageLibraryAsync({
//       mediaTypes: ImagePicker.MediaTypeOptions.Images,
//       allowsEditing: true,
//       aspect: [1, 1],
//       quality: 0.8,
//     });

//     if (!result.canceled) {
//       const uri = result.assets[0].uri;
      
//       // Copy image to app's document directory
//       const fileName = `item_${Date.now()}.jpg`;
//       const newPath = `${FileSystem.documentDirectory}${fileName}`;
      
//       try {
//         await FileSystem.copyAsync({
//           from: uri,
//           to: newPath,
//         });
//         setImagePath(newPath);
//       } catch (error) {
//         console.error('Error saving image:', error);
//         Alert.alert('Error', 'Failed to save image');
//       }
//     }
//   };

//   const handleSave = async () => {
//     if (!name.trim() || !price || !stock) {
//       Alert.alert('Error', 'Please fill in all required fields');
//       return;
//     }

//     const priceNum = parseFloat(price);
//     const stockNum = parseInt(stock);
//     const costPriceNum = costPrice ? parseFloat(costPrice) : null;
//     const thresholdNum = parseInt(lowStockThreshold);

//     if (isNaN(priceNum) || priceNum < 0) {
//       Alert.alert('Error', 'Invalid price');
//       return;
//     }

//     if (isNaN(stockNum) || stockNum < 0) {
//       Alert.alert('Error', 'Invalid stock quantity');
//       return;
//     }

//     setLoading(true);
//     try {
//       await createItem({
//         name: name.trim(),
//         sku: sku.trim() || null,
//         description: description.trim() || null,
//         price: priceNum,
//         cost_price: costPriceNum,
//         category: category.trim() || null,
//         image_path: imagePath,
//         stock: stockNum,
//         low_stock_threshold: thresholdNum,
//       });

//       Alert.alert('Success', 'Item added successfully', [
//         { text: 'OK', onPress: () => router.back() },
//       ]);
//     } catch (error: any) {
//       Alert.alert('Error', error.message);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const styles = createStyles(colors);

//   return (
//     <KeyboardAvoidingView
//       style={styles.container}
//       behavior={Platform.OS === 'ios' ? 'padding' : undefined}
//     >
//       <View style={styles.header}>
//         <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
//           <Ionicons name="close" size={28} color={colors.text} />
//         </TouchableOpacity>
//         <Text style={styles.headerTitle}>Add Item</Text>
//         <TouchableOpacity
//           onPress={handleSave}
//           disabled={loading}
//           style={styles.saveButton}
//         >
//           <Text style={[styles.saveButtonText, loading && styles.saveButtonTextDisabled]}>
//             {loading ? 'Saving...' : 'Save'}
//           </Text>
//         </TouchableOpacity>
//       </View>

//       <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
//         {/* Image Picker */}
//         <TouchableOpacity style={styles.imageContainer} onPress={pickImage}>
//           {imagePath ? (
//             <Image source={{ uri: imagePath }} style={styles.image} />
//           ) : (
//             <View style={styles.imagePlaceholder}>
//               <Ionicons name="camera" size={32} color={colors.textSecondary} />
//               <Text style={styles.imageText}>Add Photo</Text>
//             </View>
//           )}
//         </TouchableOpacity>

//         {/* Name */}
//         <View style={styles.inputGroup}>
//           <Text style={styles.label}>Name *</Text>
//           <TextInput
//             style={styles.input}
//             value={name}
//             onChangeText={setName}
//             placeholder="Item name"
//             placeholderTextColor={colors.textSecondary}
//           />
//         </View>

//         {/* SKU */}
//         <View style={styles.inputGroup}>
//           <Text style={styles.label}>SKU</Text>
//           <TextInput
//             style={styles.input}
//             value={sku}
//             onChangeText={setSku}
//             placeholder="Stock keeping unit"
//             placeholderTextColor={colors.textSecondary}
//           />
//         </View>

//         {/* Category */}
//         <View style={styles.inputGroup}>
//           <Text style={styles.label}>Category</Text>
//           <TextInput
//             style={styles.input}
//             value={category}
//             onChangeText={setCategory}
//             placeholder="e.g., Electronics, Clothing"
//             placeholderTextColor={colors.textSecondary}
//           />
//         </View>

//         {/* Description */}
//         <View style={styles.inputGroup}>
//           <Text style={styles.label}>Description</Text>
//           <TextInput
//             style={[styles.input, styles.textArea]}
//             value={description}
//             onChangeText={setDescription}
//             placeholder="Item description"
//             placeholderTextColor={colors.textSecondary}
//             multiline
//             numberOfLines={4}
//           />
//         </View>

//         {/* Price */}
//         <View style={styles.row}>
//           <View style={[styles.inputGroup, styles.halfWidth]}>
//             <Text style={styles.label}>Price *</Text>
//             <TextInput
//               style={styles.input}
//               value={price}
//               onChangeText={setPrice}
//               placeholder="0.00"
//               placeholderTextColor={colors.textSecondary}
//               keyboardType="decimal-pad"
//             />
//           </View>

//           <View style={[styles.inputGroup, styles.halfWidth]}>
//             <Text style={styles.label}>Cost Price</Text>
//             <TextInput
//               style={styles.input}
//               value={costPrice}
//               onChangeText={setCostPrice}
//               placeholder="0.00"
//               placeholderTextColor={colors.textSecondary}
//               keyboardType="decimal-pad"
//             />
//           </View>
//         </View>

//         {/* Stock */}
//         <View style={styles.row}>
//           <View style={[styles.inputGroup, styles.halfWidth]}>
//             <Text style={styles.label}>Stock Quantity *</Text>
//             <TextInput
//               style={styles.input}
//               value={stock}
//               onChangeText={setStock}
//               placeholder="0"
//               placeholderTextColor={colors.textSecondary}
//               keyboardType="number-pad"
//             />
//           </View>

//           <View style={[styles.inputGroup, styles.halfWidth]}>
//             <Text style={styles.label}>Low Stock Alert</Text>
//             <TextInput
//               style={styles.input}
//               value={lowStockThreshold}
//               onChangeText={setLowStockThreshold}
//               placeholder="5"
//               placeholderTextColor={colors.textSecondary}
//               keyboardType="number-pad"
//             />
//           </View>
//         </View>
//       </ScrollView>
//     </KeyboardAvoidingView>
//   );
// }

// const createStyles = (colors: any) => StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: colors.background,
//   },
//   header: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     padding: 16,
//     borderBottomWidth: 1,
//     borderBottomColor: colors.border,
//     backgroundColor: colors.card,
//   },
//   backButton: {
//     padding: 4,
//   },
//   headerTitle: {
//     fontSize: 18,
//     fontWeight: '600',
//     color: colors.text,
//   },
//   saveButton: {
//     padding: 4,
//   },
//   saveButtonText: {
//     fontSize: 16,
//     fontWeight: '600',
//     color: colors.primary,
//   },
//   saveButtonTextDisabled: {
//     opacity: 0.5,
//   },
//   form: {
//     flex: 1,
//   },
//   formContent: {
//     padding: 20,
//   },
//   imageContainer: {
//     alignSelf: 'center',
//     marginBottom: 24,
//   },
//   image: {
//     width: 120,
//     height: 120,
//     borderRadius: 12,
//   },
//   imagePlaceholder: {
//     width: 120,
//     height: 120,
//     borderRadius: 12,
//     backgroundColor: colors.card,
//     borderWidth: 2,
//     borderStyle: 'dashed',
//     borderColor: colors.border,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   imageText: {
//     marginTop: 8,
//     fontSize: 12,
//     color: colors.textSecondary,
//   },
//   inputGroup: {
//     marginBottom: 20,
//   },
//   label: {
//     fontSize: 14,
//     fontWeight: '600',
//     color: colors.text,
//     marginBottom: 8,
//   },
//   input: {
//     backgroundColor: colors.card,
//     borderWidth: 1,
//     borderColor: colors.border,
//     borderRadius: 12,
//     padding: 16,
//     fontSize: 16,
//     color: colors.text,
//   },
//   textArea: {
//     height: 100,
//     textAlignVertical: 'top',
//   },
//   row: {
//     flexDirection: 'row',
//     gap: 12,
//   },
//   halfWidth: {
//     flex: 1,
//   },
// });

