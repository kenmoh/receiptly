import { useAuth } from '@/contexts/AuthContext';
import { Stack, useRouter } from 'expo-router';
import { useEffect } from 'react';

export default function AuthLayout() {
    const { session, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && session) {
            router.replace('/(tabs)');
        }
    }, [session, loading]);

    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="login" />
            <Stack.Screen name="signup" />
            <Stack.Screen name="setup-profile" />
        </Stack>
    );
}
