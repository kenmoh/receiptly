import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { ThemeProvider } from '../contexts/ThemeContext';
import { getDatabase } from '../lib/database';

export default function RootLayout() {
  const color = useColorScheme();
  const headerColor = color === 'dark' ? '#1e293b' : '#f8fafc';
  useEffect(() => {
    // Initialize database on app start
    initDB();
  }, []);

  const initDB = async () => {
    try {
      await getDatabase();
      console.log('Database initialized');
    } catch (error) {
      console.error('Failed to initialize database:', error);
    }
  };


  return (

    <ThemeProvider>
      <Stack screenOptions={{
        headerShown: false,
        headerShadowVisible: false,
        headerStyle: { backgroundColor: headerColor },
        headerTintColor: color === 'dark' ? '#f8fafc' : '#1e293b',
      }}>

        <Stack.Screen name="(tabs)" />


        <Stack.Screen name="document/[id]"
          options={{
            presentation: 'modal',
            headerShown: true,
            title: '',


          }}
        />
        <Stack.Screen name="item/[id]"
          options={{
            presentation: 'modal',
            headerShown: true,
            title: 'Edit Item',

          }}
        />
        <Stack.Screen
          name="edit-item/[id]"
          options={{
            presentation: 'modal',
            headerShown: true,
            title: 'Edit Item',

          }}
        />
        <Stack.Screen name="add-item"
          options={{
            headerShown: true,
            title: 'Add Item',
          }}
        />
        <Stack.Screen name="create-invoice"
          options={{
            headerShown: true,
            title: 'New Invoice',
          }}
        />
        <Stack.Screen name="create-receipt"
          options={{
            headerShown: true,
            title: 'New Receipt',
          }}
        />
        <Stack.Screen name="edit-profile"
          options={{

            headerShown: true,
            title: 'Edit Profile',

          }}
        />
        <Stack.Screen name="business-settings"
          options={{

            headerShown: true,
            title: 'Business Settings',

          }}
        />
        <Stack.Screen name="invoice-settings"
          options={{

            headerShown: true,
            title: 'Invoice Settings',

          }}
        />
        <Stack.Screen name="backup-restore"
          options={{

            headerShown: true,
            title: 'Backup & Restore',

          }}
        />

      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>


  );
}