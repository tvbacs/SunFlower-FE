import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import { Text } from "../../components/common/CustomText";
import { View, Image, StyleSheet, TouchableOpacity, Platform, KeyboardAvoidingView, ScrollView } from 'react-native';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { SocialButton } from '../../components/common/SocialButton';
import axios from 'axios';
import { useAlert } from '../../contexts/AlertContext';
import { ENDPOINTS } from '../../constants/endpoints';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';
import { useLoading } from '../../contexts/LoadingContext';

export const RegisterScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { showAlert } = useAlert();
  const { setIsLoading } = useLoading();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (password !== confirmPassword) {
      return showAlert('Lỗi', 'Passwords do not match', 'error');
    }

    setLoading(true);
    setIsLoading(true);
    try {
      const response = await axios.post(`${ENDPOINTS.API_URL}/auth/register`, {
        username: name,
        email: email,
        password: password, 
      });

      if (response.data.success) {
        showAlert('Thành công', 'Account created! Please login.', 'success', () => {
          navigation.navigate('Login');
        });
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Registration failed';
      showAlert('Lỗi', message, 'error');
    } finally {
      setLoading(false);
      setIsLoading(false);
    }
  };
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 40 : 0}
        style={{ flex: 1 }}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
              <Text style={styles.backIcon}>‹</Text>
            </TouchableOpacity>
          </View>

          {/* Logo Area */}
          <View style={styles.logoContainer}>
            <Ionicons name="flower" size={80} color="#FFA000" />
            <Text style={{ fontSize: 24, color: Colors.text, fontWeight: '800', marginTop: 15 }}>SunFlower</Text>
            <Text style={{ fontSize: 16, color: Colors.textSecondary }}>Học & Kết nối</Text>
          </View>



          {/* Form */}
          <View style={styles.formContainer}>
            <Input
              icon="person-outline"
              placeholder="Name"
              value={name}
              onChangeText={setName}
            />

            <Input
              icon="mail-outline"
              placeholder="Email address"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            
            <Input
              icon="lock-closed-outline"
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              isPassword
            />

            <Input
              icon="lock-closed-outline"
              placeholder="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              isPassword
            />

           <Button
            title={loading ? "Creating..." : "Create Account"}
            onPress={handleRegister}
            disabled={loading}
            style={styles.registerButton}
          />

            <View style={styles.signinContainer}>
              <Text style={styles.signinText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.signinLink}>Sign In here</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.divider} />

          <SocialButton />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  header: {
    marginTop: 20,
    marginBottom: 10,
  },
  logoContainer: {
    alignItems: 'center',
    marginVertical: 30,
  },
  logo: {
    width: 120,
    height: 120,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 24,
    color: Colors.text,
    lineHeight: 24,
    marginLeft: -2,
  },
  titleContainer: {
    marginBottom: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 10,
  },
  formContainer: {
    width: '100%',
  },
  registerButton: {
    marginTop: 24,
    marginBottom: 24,
  },
  signinContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signinText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  signinLink: {
    color: Colors.primaryDark,
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 16,
    marginHorizontal: 32,
  },
});
