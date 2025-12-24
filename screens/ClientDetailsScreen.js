// screens/ClientDetailsScreen.js

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, FlatList } from 'react-native';
import { db } from "../firebase/firebaseConfig";
import { doc, getDoc, collection, getDocs, query, orderBy } from "firebase/firestore";

const ClientDetailsScreen = ({ route }) => {
  const { clientId } = route.params;

  const [clientData, setClientData] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [txLoading, setTxLoading] = useState(true);

  // Fetch client details
  const fetchClientDetails = async () => {
    setLoading(true);
    try {
      const clientRef = doc(db, "clients", clientId);
      const clientSnap = await getDoc(clientRef);

      if (!clientSnap.exists()) {
        console.warn("Client not found");
        setClientData(null);
        setLoading(false);
        return;
      }

      setClientData({ id: clientSnap.id, ...clientSnap.data() });
    } catch (error) {
      console.error("Error fetching client details:", error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch transactions for this client
  const fetchTransactions = async () => {
    setTxLoading(true);
    try {
      const txRef = collection(db, "clients", clientId, "transactions");
      const q = query(txRef, orderBy("createdAt", "desc"));
      const txSnap = await getDocs(q);
      const txList = txSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTransactions(txList);
    } catch (error) {
      console.error("Error fetching transactions:", error);
    } finally {
      setTxLoading(false);
    }
  };

  useEffect(() => {
    fetchClientDetails();
    fetchTransactions();
  }, []);

  if (loading) {
    return (
      <View style={{ flex:1, justifyContent:'center', alignItems:'center' }}>
        <ActivityIndicator size="large" color="#4e54c8" />
      </View>
    );
  }

  if (!clientData) {
    return (
      <View style={{ flex:1, justifyContent:'center', alignItems:'center' }}>
        <Text>Client not found</Text>
      </View>
    );
  }

  const bankInfo = clientData.pinnacleResponse || {};

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding:20 }}>
      <Text style={styles.title}>{clientData.name}</Text>

      {/* Summary Card */}
      <View style={styles.summaryCard}>
        <Text style={styles.label}>Total Amount:</Text>
        <Text style={styles.value}>₦{clientData.totalAmount}</Text>

        <Text style={styles.label}>Installment Amount:</Text>
        <Text style={styles.value}>₦{clientData.installmentAmount}</Text>

        <Text style={styles.label}>Deposited Amount:</Text>
        <Text style={styles.value}>₦{clientData.depositedAmount}</Text>

        <Text style={styles.label}>Remaining Amount:</Text>
        <Text style={styles.value}>₦{clientData.remainingAmount}</Text>

        <Text style={styles.label}>Payment Status:</Text>
        <Text style={styles.value}>{clientData.status}</Text>

        {/* Bank Details */}
        <Text style={styles.label}>Bank:</Text>
        <Text style={styles.value}>{bankInfo.Bank || "N/A"}</Text>

        <Text style={styles.label}>Account Name:</Text>
        <Text style={styles.value}>{bankInfo.Account_name || "N/A"}</Text>

        <Text style={styles.label}>Account Number:</Text>
        <Text style={styles.value}>{bankInfo.Account_number || "N/A"}</Text>
      </View>

      {/* Transactions History */}
      <Text style={styles.sectionTitle}>Transaction History</Text>

      {txLoading ? (
        <ActivityIndicator size="small" color="#4e54c8" />
      ) : transactions.length === 0 ? (
        <Text>No transactions found.</Text>
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <View style={styles.txCard}>
              <Text style={styles.txLabel}>Total Amount:</Text>
              <Text style={styles.txValue}>₦{item.totalAmount}</Text>

              <Text style={styles.txLabel}>Deposited:</Text>
              <Text style={styles.txValue}>₦{item.depositedAmount}</Text>

              <Text style={styles.txLabel}>Remaining:</Text>
              <Text style={styles.txValue}>₦{item.remainingAmount}</Text>

              {item.createdAt?.seconds && (
                <Text style={styles.txDate}>
                  Date: {new Date(item.createdAt.seconds * 1000).toLocaleString()}
                </Text>
              )}
            </View>
          )}
        />
      )}

    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex:1, backgroundColor:'#f4f5f7' },
  title: { fontSize:24, fontWeight:'bold', marginBottom:15 },
  summaryCard: { backgroundColor:'#fff', padding:15, borderRadius:12, marginBottom:20, elevation:2 },
  label: { fontWeight:'bold', marginTop:5 },
  value: { marginBottom:5, color:'#555' },
  sectionTitle: { fontSize:20, fontWeight:'bold', marginBottom:10 },
  txCard: { backgroundColor:'#fff', padding:12, borderRadius:10, marginBottom:10, elevation:1 },
  txLabel: { fontWeight:'bold' },
  txValue: { color:'#555', marginBottom:3 },
  txDate: { fontSize:12, color:'#999' },
});

export default ClientDetailsScreen;
