import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import {
  GoogleSignin,
  statusCodes,
} from '@react-native-google-signin/google-signin';

const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '';

interface UseGoogleAuthOptions {
  onSuccess: (idToken: string) => void | Promise<void>;
  onError?: (message: string) => void;
}

export function useGoogleAuth({ onSuccess, onError }: UseGoogleAuthOptions) {
  const [isReady, setIsReady] = useState(Platform.OS !== 'web');

  useEffect(() => {
    if (Platform.OS === 'web') return;
    GoogleSignin.configure({
      webClientId: WEB_CLIENT_ID,
      offlineAccess: false,
    });
    setIsReady(true);
  }, []);

  const promptGoogleSignIn = async () => {
    if (Platform.OS === 'web') {
      onError?.('On Web, please use Google Sign-In on the UK RentServe website.');
      return;
    }

    if (!WEB_CLIENT_ID) {
      onError?.('Google Sign-In is not configured (missing EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID).');
      return;
    }

    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      const idToken = response.data?.idToken;
      if (idToken) {
        await onSuccess(idToken);
      } else {
        onError?.('Google Sign-In did not return an ID token.');
      }
    } catch (error: any) {
      if (error?.code === statusCodes.SIGN_IN_CANCELLED) {
        return;
      }
      if (error?.code === statusCodes.IN_PROGRESS) {
        onError?.('Google Sign-In is already in progress.');
        return;
      }
      if (error?.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        onError?.('Google Play Services is not available or outdated.');
        return;
      }
      onError?.(error?.message || 'Google Sign-In failed. Please try again.');
    }
  };

  return {
    isReady,
    promptGoogleSignIn,
  };
}
