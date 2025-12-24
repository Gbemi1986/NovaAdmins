// screens/DashboardScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, FlatList, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { signOut } from "firebase/auth";
import { auth, db } from "../firebase/firebaseConfig";
import { collection, onSnapshot, query, getDocs } from "firebase/firestore";

const DashboardScreen = ({ navigation }) => {
  const [adminName, setAdminName] = useState('Admin');
  const [agentsData, setAgentsData] = useState([]);
  const [clientsData, setClientsData] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newRegistrationsToday, setNewRegistrationsToday] = useState(0);
  const [totalRemaining, setTotalRemaining] = useState(0);
  const [revenueCollected, setRevenueCollected] = useState(0);

  // Fetch Admin Name from 'admins' collection
  const fetchAdminName = async () => {
    try {
      const adminsSnap = await getDocs(collection(db, "admins"));
      if (!adminsSnap.empty) {
        const adminDoc = adminsSnap.docs[0];
        setAdminName(adminDoc.data().name || "Admin");
      }
    } catch (error) {
      console.error("Error fetching admin name:", error);
    }
  };

  // Fetch clients and agents in real time
  useEffect(() => {
    fetchAdminName();

    setLoading(true);

    // Real-time listener for clients
    const clientsRef = collection(db, "clients");
    const unsubscribeClients = onSnapshot(clientsRef, (snapshot) => {
      const clientsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setClientsData(clientsList);

      // Calculate summary values
      const today = new Date();
      const newToday = clientsList.filter(c => {
        const createdAt = c.createdAt?.toDate ? c.createdAt.toDate() : new Date();
        return createdAt.getDate() === today.getDate() &&
               createdAt.getMonth() === today.getMonth() &&
               createdAt.getFullYear() === today.getFullYear();
      }).length;
      setNewRegistrationsToday(newToday);

      const remainingTotal = clientsList.reduce((total, c) => total + (c.remainingAmount || 0), 0);
      setTotalRemaining(remainingTotal);

      const revenue = clientsList.reduce((total, c) => total + (c.depositedAmount || 0), 0);
      setRevenueCollected(revenue);
    });

    // Real-time listener for agents
    const agentsRef = collection(db, "agents");
    const unsubscribeAgents = onSnapshot(agentsRef, (snapshot) => {
      const agentsList = snapshot.docs.map(agentDoc => {
        const agentData = { id: agentDoc.id, ...agentDoc.data() };
        const agentClients = clientsData.filter(c => c.addedBy === agentDoc.id);
        const totalPayments = agentClients.reduce((sum, c) => sum + (c.depositedAmount || 0), 0);
        const totalRem = agentClients.reduce((sum, c) => sum + (c.remainingAmount || 0), 0);
        return { ...agentData, clients: agentClients.length, totalPayments, totalRemaining: totalRem };
      });
      setAgentsData(agentsList);
      setLoading(false);
    });

    return () => {
      unsubscribeClients();
      unsubscribeAgents();
    };
  }, []);

  // Logout
  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout Error:", error);
    }
  };

  if (loading) {
    return (
      <View style={{ flex:1, justifyContent:'center', alignItems:'center' }}>
        <ActivityIndicator size="large" color="#4e54c8" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <Text style={styles.welcome}>Hello, {adminName} 👋</Text>
      <Text style={styles.subtitle}>Here's what's happening today</Text>

      {/* Register Buttons */}
      <View style={styles.registerButtonsContainer}>
        <TouchableOpacity
          style={[styles.card, { backgroundColor: '#4e54c8' }]}
          onPress={() => navigation.navigate('RegisterAgent')}
        >
          <Text style={[styles.cardTitle, { color: '#fff' }]}>Register Agent</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.card, { backgroundColor: '#2ecc71' }]}
          onPress={() => navigation.navigate('RegisterClient')}
        >
          <Text style={[styles.cardTitle, { color: '#fff' }]}>Register Client</Text>
        </TouchableOpacity>
      </View>

      {/* Dashboard Cards */}
      <View style={styles.cardsContainer}>
        <TouchableOpacity style={[styles.card, { flex: 1, marginRight: 10 }]} onPress={() => navigation.navigate('Agents')}>
          <Ionicons name="people-outline" size={36} color="#4e54c8" />
          <Text style={styles.cardTitle}>Agents</Text>
          <Text style={styles.cardValue}>{agentsData.length}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.card, { flex: 1, marginHorizontal: 5 }]} onPress={() => navigation.navigate('Clients')}>
          <Ionicons name="person-outline" size={36} color="#4e54c8" />
          <Text style={styles.cardTitle}>Clients</Text>
          <Text style={styles.cardValue}>{clientsData.length}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.card, { flex: 1, marginLeft: 10 }]} onPress={() => navigation.navigate('Transactions')}>
          <Ionicons name="cash-outline" size={36} color="#4e54c8" />
          <Text style={styles.cardTitle}>Payments</Text>
          <Text style={styles.cardValue}>₦{revenueCollected.toLocaleString()}</Text>
        </TouchableOpacity>
      </View>

      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>New Registrations Today</Text>
          <Text style={styles.summaryValue}>{newRegistrationsToday}</Text>
        </View>

        <View style={[styles.summaryCard, { backgroundColor: '#ff6b6b' }]}>
          <Text style={styles.summaryTitle}>Pending Payments</Text>
          <Text style={styles.summaryValue}>₦{totalRemaining.toLocaleString()}</Text>
        </View>

        <View style={[styles.summaryCard, { backgroundColor: '#4e54c8' }]}>
          <Text style={styles.summaryTitle}>Revenue Collected</Text>
          <Text style={styles.summaryValue}>₦{revenueCollected.toLocaleString()}</Text>
        </View>
      </View>

      {/* Agents List */}
      <Text style={styles.listTitle}>Agents</Text>
      <FlatList
        data={agentsData}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.agentCard}
            onPress={() => navigation.navigate('AgentDetails', { agentId: item.id })}
          >
            <Text style={styles.agentName}>{item.name}</Text>
            <Text style={styles.agentClients}>Clients: {item.clients || 0}</Text>
            <Text>Total Payments: ₦{item.totalPayments || 0}</Text>
            <Text>Total Remaining: ₦{item.totalRemaining || 0}</Text>
          </TouchableOpacity>
        )}
      />

      {/* Clients List */}
      <Text style={styles.listTitle}>Clients</Text>
      <FlatList
        data={clientsData}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.clientCard}
            onPress={() => navigation.navigate('ClientDetails', { clientId: item.id })}
          >
            <Text style={styles.clientName}>{item.name}</Text>
            <Text>Agent: {item.addedBy}</Text>
            <Text>Status: {item.status}</Text>
            <Text>Deposited: ₦{item.depositedAmount || 0}</Text>
            <Text>Remaining: ₦{item.remainingAmount || 0}</Text>
          </TouchableOpacity>
        )}
      />

      {/* Logout Button */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={20} color="#fff" />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f5f7' },
  welcome: { fontSize: 24, fontWeight: 'bold', marginBottom: 5, color: '#333' },
  subtitle: { fontSize: 16, marginBottom: 20, color: '#555' },
  registerButtonsContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  cardsContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  card: { width: '48%', backgroundColor: '#fff', borderRadius: 12, padding: 15, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.1, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  cardTitle: { fontSize: 16, marginTop: 10, color: '#4a4e69', fontWeight: '500' },
  cardValue: { fontSize: 22, fontWeight: 'bold', marginTop: 5, color: '#4e54c8' },
  summaryContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  summaryCard: { flex: 1, backgroundColor: '#2ecc71', marginHorizontal: 5, borderRadius: 12, padding: 15, alignItems: 'center' },
  summaryTitle: { color: '#fff', fontWeight: 'bold', marginBottom: 5 },
  summaryValue: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  listTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10, color: '#333' },
  agentCard: { backgroundColor: '#fff', padding: 15, borderRadius: 12, marginRight: 10, width: 160, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.1, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  agentName: { fontWeight: 'bold', marginBottom: 5 },
  agentClients: { color: '#555' },
  clientCard: { backgroundColor: '#fff', padding: 15, borderRadius: 12, marginRight: 10, width: 200, shadowColor: '#000', shadowOpacity: 0.1, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  clientName: { fontWeight: 'bold', marginBottom: 5 },
  logoutButton: { flexDirection: 'row', backgroundColor: '#ff6b6b', borderRadius: 12, padding: 12, justifyContent: 'center', alignItems: 'center', marginTop: 20 },
  logoutText: { color: '#fff', fontWeight: 'bold', marginLeft: 8 },
});

export default DashboardScreen;
