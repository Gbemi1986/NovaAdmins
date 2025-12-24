// screens/LoginScreen.js

import React, { useState } from 'react';
import { 
  View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, Alert 
} from 'react-native';
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase/firebaseConfig";

const COLORS = {
  primary: '#4a4e69',
  background: '#ffffff',
  text: '#222222',
  inputBg: '#f5f5f5',
  border: '#dddddd'
};
const SPACING = { small: 8, medium: 16, large: 24, xLarge: 48 };

// Input Component
const CustomInput = ({ placeholder, value, onChangeText, secureTextEntry, keyboardType }) => (
  <TextInput
    style={inputStyles.input}
    placeholder={placeholder}
    value={value}
    onChangeText={onChangeText}
    secureTextEntry={secureTextEntry}
    keyboardType={keyboardType}
    placeholderTextColor="#999"
  />
);

const inputStyles = StyleSheet.create({
  input: {
    height: 50,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: SPACING.medium,
    marginBottom: SPACING.medium,
    backgroundColor: COLORS.inputBg,
    fontSize: 16,
  },
});

// Button Component
const CustomButton = ({ title, onPress, disabled }) => (
  <TouchableOpacity 
    style={[buttonStyles.button, disabled && { backgroundColor: '#999' }]} 
    onPress={onPress} 
    disabled={disabled}
  >
    <Text style={buttonStyles.buttonText}>{title}</Text>
  </TouchableOpacity>
);

const buttonStyles = StyleSheet.create({
  button: {
    height: 50,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
  buttonText: {
    color: COLORS.background,
    fontSize: 18,
    fontWeight: 'bold',
  },
});

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    setError('');

    if (!email || !password) {
      setError("Please enter email & password");
      return;
    }

    setLoading(true);

    try {
      // Firebase login
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      Alert.alert("Success", `Welcome back, ${user.email}`);

      // 🚫 ❌ DO NOT NAVIGATE
      // Firebase auth automatically redirects to Dashboard via App.js

    } catch (err) {
      console.error("Login Error:", err);
      setError("Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome Back</Text>
      <Text style={styles.subtitle}>Sign in to continue</Text>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <CustomInput 
        placeholder="Email" 
        value={email} 
        onChangeText={setEmail} 
        keyboardType="email-address" 
      />

      <View style={{ position: 'relative' }}>
        <CustomInput 
          placeholder="Password" 
          value={password} 
          onChangeText={setPassword} 
          secureTextEntry={!showPassword} 
        />
        <TouchableOpacity
          style={styles.showPasswordButton}
          onPress={() => setShowPassword(!showPassword)}
        >
          <Text style={{ color: COLORS.primary, fontWeight: 'bold' }}>
            {showPassword ? 'Hide' : 'Show'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={{ marginBottom: SPACING.large }} />

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} />
      ) : (
        <CustomButton title="Login" onPress={handleLogin} disabled={loading} />
      )}

      <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
        <Text style={styles.signupText}>
          Don't have an account? <Text style={{ color: COLORS.primary, fontWeight: 'bold' }}>Sign Up</Text>
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: SPACING.large,
    backgroundColor: COLORS.background,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.small,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: '#666',
    marginBottom: SPACING.xLarge,
    textAlign: 'center',
  },
  signupText: {
    marginTop: SPACING.large,
    textAlign: 'center',
    color: COLORS.text,
  },
  errorText: {
    color: 'red',
    textAlign: 'center',
    marginBottom: SPACING.medium,
  },
  showPasswordButton: {
    position: 'absolute',
    right: SPACING.medium,
    top: 15,
  },
});

export default LoginScreen;
