import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, Platform } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import * as Device from 'expo-device';
import { auth, db } from '../firebase/firebaseConfig';
import { collection, addDoc, doc, getDoc, serverTimestamp } from 'firebase/firestore';

const occupations = ['Artisan', 'Teacher', 'Farmer', 'Driver', 'Nurse', 'Trader', 'Engineer', 'Student', 'Other'];
const genders = ['Male', 'Female', 'Other'];
const monthOptions = [3,4,5,6,7,8,9,10,11,12];
const frequencies = ['Monthly', 'Weekly', 'Daily'];

const RegisterClientScreen = ({ navigation }) => {
  const [adminName, setAdminName] = useState("Loading...");
  const [adminUid, setAdminUid] = useState(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [product, setProduct] = useState('');
  const [gender, setGender] = useState('');
  const [email, setEmail] = useState('');
  const [occupation, setOccupation] = useState('');
  const [nin, setNin] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [depositedAmount, setDepositedAmount] = useState('');
  const [remainingAmount, setRemainingAmount] = useState('');
  const [imei, setImei] = useState('');
  const [deviceName, setDeviceName] = useState('');
  const [numberOfPeriods, setNumberOfPeriods] = useState('');
  const [paymentFrequency, setPaymentFrequency] = useState('');
  const [installmentAmount, setInstallmentAmount] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [homeAddress, setHomeAddress] = useState('');
  const [officeAddress, setOfficeAddress] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load Admin Info
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (!user) return;
      setAdminUid(user.uid);

      try {
        const adminDoc = await getDoc(doc(db, "admins", user.uid));
        if (adminDoc.exists()) {
          setAdminName(adminDoc.data().name || "Admin");
        } else {
          setAdminName("Admin");
        }
      } catch (error) {
        console.error("Error loading admin info:", error);
        setAdminName("Error");
      }
    });

    return unsubscribe;
  }, []);

  // Auto-generate IMEI / Device ID / Device Name
  useEffect(() => {
    let id = "unknown";
    if (Platform.OS === 'android') id = Device.androidId || "unknown";
    if (Platform.OS === 'ios') id = Device.modelId || "unknown";
    setImei(id);
    setDeviceName(Device.modelName || "unknown");
  }, []);

  // Calculate remaining amount
  useEffect(() => {
    const total = parseFloat(totalAmount) || 0;
    const deposit = parseFloat(depositedAmount) || 0;
    setRemainingAmount((total - deposit).toString());
  }, [totalAmount, depositedAmount]);

  // Calculate installment
  useEffect(() => {
    const remaining = parseFloat(remainingAmount) || 0;
    let periods = parseInt(numberOfPeriods) || 0;

    if (paymentFrequency === 'Weekly') periods *= 4;
    if (paymentFrequency === 'Daily') periods *= 30;

    if (periods > 0) {
      setInstallmentAmount((remaining / periods).toFixed(2));
    } else {
      setInstallmentAmount('');
    }
  }, [remainingAmount, numberOfPeriods, paymentFrequency]);

  const getCountdownHours = () => {
    if (paymentFrequency === 'Daily') return 24;
    if (paymentFrequency === 'Weekly') return 168;
    if (paymentFrequency === 'Monthly') return 720;
    return 0;
  };

  const registerWithPinnacle = async () => {
    const url = "https://pinnacle.ng/registermember.ashx";
    const payload = {
      referral_id: "100",
      full_name: name,
      email_address: email,
      mobile_number: phone,
      product_id: "100",
      buyingby: "sqm",
      payment: "0"
    };

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "PINNACLE_KEY_HASH": "ad6bdbe8-0872-4019-8498-1aa857a6cf18"
        },
        body: JSON.stringify(payload)
      });

      const text = await response.text();
      try { return JSON.parse(text); } catch { return { raw: text }; }
    } catch (error) {
      console.error("Pinnacle API Error:", error);
      Alert.alert("Network Error", "Unable to connect to Pinnacle.");
      return null;
    }
  };

  const handleRegister = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    if (!name || !phone || !product || !password || !confirmPassword) {
      Alert.alert("Error", "Please fill in all required fields.");
      setIsSubmitting(false);
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert("Error", "Passwords do not match.");
      setIsSubmitting(false);
      return;
    }

    const pinnacleData = await registerWithPinnacle();
    if (!pinnacleData) {
      setIsSubmitting(false);
      return;
    }

    const countdownHours = getCountdownHours();
    const countdownEndsAt = Date.now() + countdownHours * 3600 * 1000;
    const clientId = `CLT_ADMIN_${adminUid}_${Date.now()}`;

    const clientData = {
      clientId,
      addedBy: adminUid,
      addedByType: "admin",
      adminName,
      name,
      phone,
      product,
      gender,
      email,
      occupation,
      nin,
      homeAddress,
      officeAddress,
      password,
      totalAmount: parseFloat(totalAmount) || 0,
      depositedAmount: parseFloat(depositedAmount) || 0,
      remainingAmount: parseFloat(totalAmount - depositedAmount) || 0,
      imei: null,
      deviceId: null,
      deviceName: null,
      forceUnlock: false,
      numberOfPeriods: parseInt(numberOfPeriods) || 0,
      paymentFrequency,
      installmentAmount: parseFloat(installmentAmount) || 0,
      countdownHours,
      countdownEndsAt,
      status: "active",
      isLocked: false,
      lockReason: "",
      deviceOwnerActivated: false,
      deviceOwnerReleaseAt: null,
      pinnacleResponse: pinnacleData,
      createdAt: serverTimestamp(),
    };

    try {
      const clientRef = await addDoc(collection(db, "clients"), clientData);

      await addDoc(collection(clientRef, "transactions"), {
        totalAmount: parseFloat(totalAmount) || 0,
        depositedAmount: parseFloat(depositedAmount) || 0,
        remainingAmount: parseFloat(totalAmount - depositedAmount) || 0,
        createdAt: serverTimestamp(),
      });

      Alert.alert("Success", "Client registered successfully!");
      navigation.goBack();
    } catch (error) {
      console.error("Firebase Error:", error);
      Alert.alert("Error", "Failed to save client.");
    }

    setIsSubmitting(false);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Admin – Register New Client</Text>

      <TextInput
        style={[styles.input, { backgroundColor: '#e6e6e6' }]}
        value={adminName}
        editable={false}
      />

      <TextInput style={styles.input} placeholder="Full Name" value={name} onChangeText={setName} />
      <TextInput style={styles.input} placeholder="Phone Number" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
      <TextInput style={styles.input} placeholder="Product Name" value={product} onChangeText={setProduct} />

      <Text style={styles.label}>Gender</Text>
      <View style={styles.pickerContainer}>
        <Picker selectedValue={gender} onValueChange={setGender}>
          <Picker.Item label="Select Gender" value="" />
          {genders.map((g) => <Picker.Item key={g} label={g} value={g} />)}
        </Picker>
      </View>

      <TextInput style={styles.input} placeholder="Email (optional)" value={email} onChangeText={setEmail} />

      <Text style={styles.label}>Occupation</Text>
      <View style={styles.pickerContainer}>
        <Picker selectedValue={occupation} onValueChange={setOccupation}>
          <Picker.Item label="Select Occupation" value="" />
          {occupations.map((o) => <Picker.Item key={o} label={o} value={o} />)}
        </Picker>
      </View>

      <TextInput style={styles.input} placeholder="NIN" value={nin} onChangeText={setNin} />
      <TextInput style={styles.input} placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} />
      <TextInput style={styles.input} placeholder="Confirm Password" secureTextEntry value={confirmPassword} onChangeText={setConfirmPassword} />
      <TextInput style={styles.input} placeholder="Home Address" value={homeAddress} onChangeText={setHomeAddress} />
      <TextInput style={styles.input} placeholder="Office Address (optional)" value={officeAddress} onChangeText={setOfficeAddress} />

      <TextInput style={styles.input} placeholder="Total Amount" keyboardType="numeric" value={totalAmount} onChangeText={setTotalAmount} />
      <TextInput style={styles.input} placeholder="Deposited Amount" keyboardType="numeric" value={depositedAmount} onChangeText={setDepositedAmount} />
      <TextInput style={[styles.input, { backgroundColor: '#e6e6e6' }]} placeholder="Remaining Amount" value={remainingAmount} editable={false} />
      <TextInput style={[styles.input, { backgroundColor: '#e6e6e6' }]} placeholder="IMEI / Device ID" value={imei} editable={false} />
      <TextInput style={[styles.input, { backgroundColor: '#e6e6e6' }]} placeholder="Device Name" value={deviceName} editable={false} />

      <Text style={styles.label}>Payment Frequency</Text>
      <View style={styles.pickerContainer}>
        <Picker selectedValue={paymentFrequency} onValueChange={setPaymentFrequency}>
          <Picker.Item label="Select Frequency" value="" />
          {frequencies.map((f) => <Picker.Item key={f} label={f} value={f} />)}
        </Picker>
      </View>

      <Text style={styles.label}>Number of Months</Text>
      <View style={styles.pickerContainer}>
        <Picker selectedValue={numberOfPeriods} onValueChange={setNumberOfPeriods}>
          <Picker.Item label="Select number of months" value="" />
          {monthOptions.map((m) => <Picker.Item key={m} label={`${m} months`} value={m.toString()} />)}
        </Picker>
      </View>

      <TextInput
        style={[styles.input, { backgroundColor: '#e6e6e6' }]}
        placeholder="Installment Amount"
        value={installmentAmount}
        editable={false}
      />

      <TouchableOpacity
        style={[styles.button, isSubmitting && { backgroundColor: '#999' }]}
        onPress={handleRegister}
        disabled={isSubmitting}
      >
        <Text style={styles.buttonText}>{isSubmitting ? "Registering..." : "Register Client"}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#f4f5f7', flexGrow: 1 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 20, color: '#333', textAlign: 'center' },
  input: { backgroundColor: '#fff', padding: 12, borderRadius: 10, marginBottom: 15, fontSize: 16, borderColor: '#ddd', borderWidth: 1 },
  pickerContainer: { backgroundColor: '#fff', borderRadius: 10, borderColor: '#ddd', borderWidth: 1, marginBottom: 15 },
  label: { marginBottom: 5, fontWeight: 'bold', color: '#555' },
  button: { backgroundColor: '#007bff', padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});

export default RegisterClientScreen;
