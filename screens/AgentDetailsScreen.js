// screens/AgentDetailsScreen.js
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { db } from "../firebase/firebaseConfig";
import { collection, getDocs, query, where } from "firebase/firestore";

const AgentDetailsScreen = ({ route, navigation }) => {
  const { agentId } = route.params;

  const [agentData, setAgentData] = useState(null);
  const [clientsData, setClientsData] = useState([]);
  const [totalPayments, setTotalPayments] = useState(0);
  const [totalRemaining, setTotalRemaining] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchAgentDetails = async () => {
    setLoading(true);
    try {
      // Get agent info
      const agentDoc = await getDocs(collection(db, "agents"));
      const agentSnap = agentDoc.docs.find(doc => doc.id === agentId);
      if (!agentSnap) {
        console.warn("Agent not found");
        setAgentData(null);
        setLoading(false);
        return;
      }
      const agent = { id: agentSnap.id, ...agentSnap.data() };
      setAgentData(agent);

      // Fetch clients added by this agent
      const clientsQuery = query(collection(db, "clients"), where("addedBy", "==", agentId));
      const clientsSnap = await getDocs(clientsQuery);
      const clientsList = clientsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      setClientsData(clientsList);

      // Calculate total payments and total remaining amounts
      let paymentsSum = 0;
      let remainingSum = 0;
      clientsList.forEach(client => {
        paymentsSum += Number(client.depositedAmount || 0);
        remainingSum += Number(client.remainingAmount || 0);
      });

      setTotalPayments(paymentsSum);
      setTotalRemaining(remainingSum);

    } catch (error) {
      console.error("Error fetching agent details:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgentDetails();
  }, []);

  if (loading) {
    return (
      <View style={{ flex:1, justifyContent:'center', alignItems:'center' }}>
        <ActivityIndicator size="large" color="#4e54c8" />
      </View>
    );
  }

  if (!agentData) {
    return (
      <View style={{ flex:1, justifyContent:'center', alignItems:'center' }}>
        <Text>Agent not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding:20 }}>
      <Text style={styles.title}>{agentData.name}</Text>

      <View style={styles.summaryCard}>
        <Text style={styles.label}>Total Clients:</Text>
        <Text style={styles.value}>{clientsData.length}</Text>

        <Text style={styles.label}>Total Payments Collected:</Text>
        <Text style={styles.value}>₦{totalPayments}</Text>

        <Text style={styles.label}>Total Remaining Amount:</Text>
        <Text style={styles.value}>₦{totalRemaining}</Text>

        <Text style={styles.label}>Phone:</Text>
        <Text style={styles.value}>{agentData.phone || "N/A"}</Text>

        <Text style={styles.label}>Email:</Text>
        <Text style={styles.value}>{agentData.email || "N/A"}</Text>
      </View>

      <Text style={styles.sectionTitle}>Clients</Text>
      {clientsData.length === 0 ? (
        <Text style={{ textAlign:'center', marginTop:10 }}>No clients assigned yet.</Text>
      ) : (
        <FlatList
          data={clientsData}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.clientCard}
              onPress={() => navigation.navigate('ClientDetails', { clientId: item.id })}
            >
              <Text style={styles.clientName}>{item.name}</Text>
              <Text>Status: {item.status || "N/A"}</Text>
              <Text>Deposited: ₦{item.depositedAmount || 0}</Text>
              <Text>Remaining: ₦{item.remainingAmount || 0}</Text>
            </TouchableOpacity>
          )}
        />
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex:1, backgroundColor:'#f4f5f7' },
  title: { fontSize:24, fontWeight:'bold', marginBottom:15 },
  summaryCard: { backgroundColor:'#fff', padding:15, borderRadius:12, marginBottom:20, shadowColor:'#000', shadowOpacity:0.1, shadowOffset:{width:0,height:2}, elevation:2 },
  label: { fontWeight:'bold', marginTop:5 },
  value: { marginBottom:5, color:'#555' },
  sectionTitle: { fontSize:18, fontWeight:'bold', marginBottom:10 },
  clientCard: { backgroundColor:'#fff', padding:15, borderRadius:12, marginBottom:10, shadowColor:'#000', shadowOpacity:0.1, shadowOffset:{width:0,height:2}, elevation:2 },
  clientName: { fontWeight:'bold', marginBottom:5 },
});

export default AgentDetailsScreen;
