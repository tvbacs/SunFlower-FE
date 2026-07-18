import React, { useEffect } from 'react';
import {  View, TouchableOpacity, StyleSheet, ActivityIndicator , Platform } from 'react-native';
import { Text } from "./CustomText";
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import * as AuthSession from 'expo-auth-session';
import axios from 'axios';
import { ENDPOINTS } from '../../constants/endpoints';
import { useAuthStore } from '../../store/authStore';
import { useAlert } from '../../contexts/AlertContext';
import { useTheme } from '../../contexts/ThemeContext';

WebBrowser.maybeCompleteAuthSession();

export const SocialButton = () => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { setUser } = useAuthStore();
  const { showAlert } = useAlert();
  const [loading, setLoading] = React.useState(false);

  const redirectUri = AuthSession.makeRedirectUri();

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: '784521404841-3c5d76tdnvatv5vslaievd2pas4i5go0.apps.googleusercontent.com',
    iosClientId: '784521404841-279s3l7gjkreh78hij9f6h3ofd5h0arg.apps.googleusercontent.com',
    androidClientId: '784521404841-l6ghnou5ahpoie588hrrrdcb2n93tnhs.apps.googleusercontent.com',
    redirectUri,
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const { authentication } = response;
      const id_token = (response as any).params?.id_token || authentication?.idToken;
      if (id_token) {
        handleGoogleLoginWithBackend(id_token);
      } else {
        showAlert('Lỗi', 'Không lấy được token từ Google', 'error');
      }
    } else if (response?.type === 'error') {
      showAlert('Lỗi', 'Đăng nhập Google thất bại', 'error');
    }
  }, [response]);

  const handleGoogleLoginWithBackend = async (idToken: string) => {
    setLoading(true);
    try {
      const res = await axios.post(`${ENDPOINTS.API_URL}/auth/google`, { idToken });
      if (res.data.success) {
        const { user, token } = res.data.data;
        setUser(user, token, true);
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Login failed';
      showAlert('Lỗi', message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Or Continue With Account</Text>
      <View style={styles.buttonsRow}>
        <TouchableOpacity 
          style={styles.button} 
          disabled={!request || loading} 
          onPress={() => promptAsync()}
        >
          {loading ? (
            <ActivityIndicator color="#EA4335" />
          ) : (
            <Ionicons name="logo-google" size={26} color="#EA4335" />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    alignItems: 'center',
    marginVertical: 0,
  },
  text: {
    color: Colors.textSecondary,
    fontSize: 14,
    marginBottom: 20,
    fontWeight: '500',
  },
  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
  },
  button: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8 }, default: { elevation: 3, shadowColor: '#000' } }),
  },
});
