// screens/SignupScreen.js

import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert } from 'react-native';

// Firebase
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase/firebaseConfig";

// UI Values
const COLORS = { primary: '#4a4e69', secondary: '#ff6b6b', background: '#ffffff', text: '#222222', inputBg: '#f5f5f5', border: '#dddddd' };
const SPACING = { small: 8, medium: 16, large: 24, xLarge: 48 };

// Custom Input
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
const CustomButton = ({ title, onPress }) => (
  <TouchableOpacity style={buttonStyles.button} onPress={onPress}>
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
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  buttonText: {
    color: COLORS.background,
    fontSize: 18,
    fontWeight: 'bold',
  },
});

const SignupScreen = ({ navigation }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSignup = async () => {
    setError('');

    if (!name || !email || !password) {
      setError("All fields are required");
      return;
    }

    try {
      // 1. Create Firebase user
      const user = await createUserWithEmailAndPassword(auth, email, password);
      const adminID = user.user.uid; // Firebase UID

      // 2. Generate a custom admin code: FirstName-XXXX
      const firstName = name.split(' ')[0]; // take first part of name
      const randomNumber = Math.floor(1000 + Math.random() * 9000); // 4-digit number
      const adminCode = `${firstName}-${randomNumber}`;

      // 3. Save admin profile in Firestore
      await setDoc(doc(db, "admins", adminID), {
        name,
        email,
        role: "admin",
        adminID,
        adminCode,
        createdAt: serverTimestamp(),
      });

      Alert.alert("Success", `Account created!\nAdmin Code: ${adminCode}`);
      navigation.navigate('Login');

    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create Account</Text>
      <Text style={styles.subtitle}>Join NovaApp today</Text>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <CustomInput placeholder="Full Name" value={name} onChangeText={setName} />
      <CustomInput placeholder="Email Address" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <CustomInput placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />

      <View style={{ marginBottom: SPACING.large }} />

      <CustomButton title="Sign Up" onPress={handleSignup} />

      <TouchableOpacity onPress={() => navigation.navigate('Login')}>
        <Text style={styles.loginText}>
          Already have an account? <Text style={{ color: COLORS.primary, fontWeight: 'bold' }}>Login</Text>
        </Text>
      </TouchableOpacity>
    </View>
  );
};

// Styles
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
  loginText: {
    marginTop: SPACING.large,
    textAlign: 'center',
    color: COLORS.text,
  },
  errorText: {
    color: 'red',
    textAlign: 'center',
    marginBottom: SPACING.medium,
  },
});

export default SignupScreen;
