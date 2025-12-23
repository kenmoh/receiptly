import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { useProfile } from '../../hooks/useProfile';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function Settings() {
  const { colors, mode, setThemeMode } = useTheme();
  const { profile } = useProfile();
  const router = useRouter();

  const handleExportData = () => {
    Alert.alert('Export Data', 'Export functionality coming soon!');
  };

  const handleClearData = () => {
    Alert.alert(
      'Clear All Data',
      'This will delete all invoices, items, and settings. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Data',
          style: 'destructive',
          onPress: async () => {
            // TODO: Implement database clear
            Alert.alert('Success', 'All data cleared');
          },
        },
      ]
    );
  };

  const styles = createStyles(colors);

  return (
    <ScrollView style={styles.container}>
      {/* Profile Section */}
      <View style={styles.profileSection}>
        {profile?.logo_path ? (
          <Image source={{ uri: profile.logo_path }} style={styles.profileImage} />
        ) : (
          <View style={styles.profileImagePlaceholder}>
            <Ionicons name="business" size={40} color={colors.primary} />
          </View>
        )}
        <Text style={styles.businessName}>{profile?.business_name || 'My Business'}</Text>
        <Text style={styles.email}>{profile?.email || 'No email set'}</Text>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => router.push('/edit-profile')}
        >
          <Text style={styles.editButtonText}>Edit Profile</Text>
        </TouchableOpacity>
      </View>

      {/* Theme Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Appearance</Text>
        <View style={styles.settingCard}>
          <View style={styles.settingLeft}>
            <Ionicons name="moon-outline" size={24} color={colors.text} />
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Dark Mode</Text>
              <Text style={styles.settingDescription}>
                {mode === 'system' ? 'Auto (System)' : mode === 'dark' ? 'On' : 'Off'}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.settingRight}
            onPress={() => {
              const nextMode = mode === 'light' ? 'dark' : mode === 'dark' ? 'system' : 'light';
              setThemeMode(nextMode);
            }}
          >
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Business Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Business</Text>
        
        <TouchableOpacity
          style={styles.settingCard}
          onPress={() => router.push('/business-settings')}
        >
          <View style={styles.settingLeft}>
            <Ionicons name="settings-outline" size={24} color={colors.text} />
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Business Information</Text>
              <Text style={styles.settingDescription}>Address, tax ID, currency</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Data Management */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Data</Text>
        
        <TouchableOpacity
          style={styles.settingCard}
          onPress={handleExportData}
        >
          <View style={styles.settingLeft}>
            <Ionicons name="download-outline" size={24} color={colors.text} />
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Export Data</Text>
              <Text style={styles.settingDescription}>Download your data as CSV</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingCard}
          onPress={handleClearData}
        >
          <View style={styles.settingLeft}>
            <Ionicons name="trash-outline" size={24} color={colors.error} />
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: colors.error }]}>Clear All Data</Text>
              <Text style={styles.settingDescription}>Delete all invoices and items</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* About */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        
        <TouchableOpacity style={styles.settingCard}>
          <View style={styles.settingLeft}>
            <Ionicons name="information-circle-outline" size={24} color={colors.text} />
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Version</Text>
              <Text style={styles.settingDescription}>1.0.0</Text>
            </View>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingCard}
          onPress={() => Alert.alert('Help', 'Help documentation coming soon')}
        >
          <View style={styles.settingLeft}>
            <Ionicons name="help-circle-outline" size={24} color={colors.text} />
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Help & Support</Text>
              <Text style={styles.settingDescription}>Get help using the app</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>DocketIt - Local</Text>
        <Text style={styles.footerSubtext}>All data stored locally on your device</Text>
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  profileSection: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 16,
  },
  profileImagePlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  businessName: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  editButton: {
    backgroundColor: colors.primary + '20',
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 20,
  },
  editButtonText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
    paddingLeft: 4,
  },
  settingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  settingInfo: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  settingRight: {
    padding: 4,
  },
  footer: {
    alignItems: 'center',
    padding: 32,
  },
  footerText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  footerSubtext: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
});

// import { Ionicons } from '@expo/vector-icons';
// import { Stack, useRouter } from 'expo-router';
// import React from 'react';
// import {
//   Alert,
//   Image,
//   ScrollView,
//   StyleSheet,
//   Text,
//   TouchableOpacity,
//   View
// } from 'react-native';
// import { useAuth } from '../../contexts/AuthContext';
// import { useTheme } from '../../contexts/ThemeContext';

// export default function Settings() {
//   const { colors, isDark, mode, setThemeMode } = useTheme();
//   const { profile, signOut } = useAuth();
//   const router = useRouter();

//   const handleSignOut = () => {
//     Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
//       { text: 'Cancel', style: 'cancel' },
//       {
//         text: 'Sign Out',
//         style: 'destructive',
//         onPress: async () => {
//           try {
//             await signOut();
//           } catch (error: any) {
//             Alert.alert('Error', error.message);
//           }
//         },
//       },
//     ]);
//   };

//   const styles = createStyles(colors);

//   return (
//     <ScrollView style={styles.container}>
//       {/* Profile Section */}
//       <Stack.Screen options={{
//         title: 'Edit Profile',
//         headerStyle: { backgroundColor: colors.card },
//         headerRight: () => (<TouchableOpacity onPress={() => router.push('/edit-profile')}>
//           <Text style={styles.editButtonText}>Edit Profile</Text>
//         </TouchableOpacity>)

//       }} />
//       <View style={styles.profileSection}>
//         {profile?.logo_url ? (
//           <Image source={{ uri: profile.logo_url }} style={styles.profileImage} />
//         ) : (
//           <View style={styles.profileImagePlaceholder}>
//             <Ionicons name="business" size={40} color={colors.primary} />
//           </View>
//         )}
//         <Text style={styles.businessName}>{profile?.business_name}</Text>
//         <Text style={styles.email}>{profile?.email}</Text>

//       </View>

//       {/* Theme Settings */}
//       <View style={styles.section}>
//         <Text style={styles.sectionTitle}>Appearance</Text>
//         <View style={styles.settingCard}>
//           <View style={styles.settingLeft}>
//             <Ionicons name="moon-outline" size={24} color={colors.text} />
//             <View style={styles.settingInfo}>
//               <Text style={styles.settingLabel}>Dark Mode</Text>
//               <Text style={styles.settingDescription}>
//                 {mode === 'system' ? 'Auto (System)' : mode === 'dark' ? 'On' : 'Off'}
//               </Text>
//             </View>
//           </View>
//           <TouchableOpacity
//             style={styles.settingRight}
//             onPress={() => {
//               const nextMode = mode === 'light' ? 'dark' : mode === 'dark' ? 'system' : 'light';
//               setThemeMode(nextMode);
//             }}
//           >
//             <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
//           </TouchableOpacity>
//         </View>
//       </View>

//       {/* Business Settings */}
//       <View style={styles.section}>
//         <Text style={styles.sectionTitle}>Business</Text>

//         <TouchableOpacity
//           style={styles.settingCard}
//           onPress={() => router.push('/business-settings')}
//         >
//           <View style={styles.settingLeft}>
//             <Ionicons name="settings-outline" size={24} color={colors.text} />
//             <View style={styles.settingInfo}>
//               <Text style={styles.settingLabel}>Business Information</Text>
//               <Text style={styles.settingDescription}>Address, tax ID, currency</Text>
//             </View>
//           </View>
//           <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
//         </TouchableOpacity>

//         <TouchableOpacity
//           style={styles.settingCard}
//           onPress={() => router.push('/invoice-settings')}
//         >
//           <View style={styles.settingLeft}>
//             <Ionicons name="document-text-outline" size={24} color={colors.text} />
//             <View style={styles.settingInfo}>
//               <Text style={styles.settingLabel}>Invoice Settings</Text>
//               <Text style={styles.settingDescription}>Tax rate, templates, numbering</Text>
//             </View>
//           </View>
//           <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
//         </TouchableOpacity>
//       </View>

//       {/* Data & Storage */}
//       <View style={styles.section}>
//         <Text style={styles.sectionTitle}>Data</Text>

//         <TouchableOpacity
//           style={styles.settingCard}
//           onPress={() => Alert.alert('Export Data', 'Export functionality coming soon')}
//         >
//           <View style={styles.settingLeft}>
//             <Ionicons name="download-outline" size={24} color={colors.text} />
//             <View style={styles.settingInfo}>
//               <Text style={styles.settingLabel}>Export Data</Text>
//               <Text style={styles.settingDescription}>Download your data as CSV</Text>
//             </View>
//           </View>
//           <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
//         </TouchableOpacity>

//         <TouchableOpacity
//           style={styles.settingCard}
//           onPress={() => router.push('/backup-restore')}
//         >
//           <View style={styles.settingLeft}>
//             <Ionicons name="cloud-upload-outline" size={24} color={colors.text} />
//             <View style={styles.settingInfo}>
//               <Text style={styles.settingLabel}>Backup & Restore</Text>
//               <Text style={styles.settingDescription}>Manage your backups</Text>
//             </View>
//           </View>
//           <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
//         </TouchableOpacity>
//       </View>

//       {/* About */}
//       <View style={styles.section}>
//         <Text style={styles.sectionTitle}>About</Text>

//         <TouchableOpacity style={styles.settingCard}>
//           <View style={styles.settingLeft}>
//             <Ionicons name="information-circle-outline" size={24} color={colors.text} />
//             <View style={styles.settingInfo}>
//               <Text style={styles.settingLabel}>Version</Text>
//               <Text style={styles.settingDescription}>1.0.0</Text>
//             </View>
//           </View>
//         </TouchableOpacity>

//         <TouchableOpacity
//           style={styles.settingCard}
//           onPress={() => Alert.alert('Help', 'Help documentation coming soon')}
//         >
//           <View style={styles.settingLeft}>
//             <Ionicons name="help-circle-outline" size={24} color={colors.text} />
//             <View style={styles.settingInfo}>
//               <Text style={styles.settingLabel}>Help & Support</Text>
//               <Text style={styles.settingDescription}>Get help using the app</Text>
//             </View>
//           </View>
//           <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
//         </TouchableOpacity>
//       </View>

//       {/* Sign Out */}
//       <View style={styles.section}>
//         <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
//           <Ionicons name="log-out-outline" size={24} color={colors.error} />
//           <Text style={styles.signOutText}>Sign Out</Text>
//         </TouchableOpacity>
//       </View>

//       <View style={styles.footer}>
//         <Text style={styles.footerText}>Receiptly</Text>
//         <Text style={styles.footerSubtext}>Made with ❤️ for business owners</Text>
//       </View>
//     </ScrollView>
//   );
// }

// const createStyles = (colors: any) => StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: colors.background,
//   },
//   profileSection: {
//     alignItems: 'center',
//     padding: 24,
//     backgroundColor: colors.card,
//     borderBottomWidth: 1,
//     borderBottomColor: colors.border,
//   },
//   profileImage: {
//     width: 100,
//     height: 100,
//     borderRadius: 50,
//     marginBottom: 16,
//   },
//   profileImagePlaceholder: {
//     width: 100,
//     height: 100,
//     borderRadius: 50,
//     backgroundColor: colors.primary + '20',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: 16,
//   },
//   businessName: {
//     fontSize: 24,
//     fontWeight: '700',
//     color: colors.text,
//     marginBottom: 4,
//   },
//   email: {
//     fontSize: 14,
//     color: colors.textSecondary,
//     marginBottom: 16,
//   },
//   editButton: {
//     backgroundColor: colors.primary + '20',
//     paddingHorizontal: 24,
//     paddingVertical: 8,
//     borderRadius: 20,
//   },
//   editButtonText: {
//     color: colors.primary,
//     fontSize: 14,
//     fontWeight: '600',
//   },
//   section: {
//     padding: 16,
//   },
//   sectionTitle: {
//     fontSize: 16,
//     fontWeight: '600',
//     color: colors.text,
//     marginBottom: 12,
//     paddingLeft: 4,
//   },
//   settingCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     backgroundColor: colors.card,
//     padding: 16,
//     borderRadius: 12,
//     marginBottom: 8,
//     borderWidth: 1,
//     borderColor: colors.border,
//   },
//   settingLeft: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     flex: 1,
//     gap: 12,
//   },
//   settingInfo: {
//     flex: 1,
//   },
//   settingLabel: {
//     fontSize: 16,
//     fontWeight: '600',
//     color: colors.text,
//     marginBottom: 2,
//   },
//   settingDescription: {
//     fontSize: 13,
//     color: colors.textSecondary,
//   },
//   settingRight: {
//     padding: 4,
//   },
//   signOutButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     backgroundColor: colors.error + '10',
//     padding: 16,
//     borderRadius: 12,
//     gap: 8,
//   },
//   signOutText: {
//     fontSize: 16,
//     fontWeight: '600',
//     color: colors.error,
//   },
//   footer: {
//     alignItems: 'center',
//     padding: 32,
//   },
//   footerText: {
//     fontSize: 14,
//     fontWeight: '600',
//     color: colors.textSecondary,
//   },
//   footerSubtext: {
//     fontSize: 12,
//     color: colors.textSecondary,
//     marginTop: 4,
//   },
// });