import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { db } from "../firebase/firebaseConfig";
import { collection, getDocs, query, where } from "firebase/firestore";

const AgentsScreen = ({ navigation }) => {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAgents = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "agents"));
      const list = [];

      for (const docSnap of snap.docs) {
        const agentData = { id: docSnap.id, ...docSnap.data() };

        // Count clients for this agent
        const clientsQuery = query(collection(db, "clients"), where("addedBy", "==", docSnap.id));
        const clientsSnap = await getDocs(clientsQuery);
        const clientsCount = clientsSnap.size; // number of clients

        list.push({ ...agentData, clients: clientsCount });
      }

      setAgents(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAgents(); }, []);

  if (loading) return (
    <View style={{ flex:1, justifyContent:'center', alignItems:'center' }}>
      <ActivityIndicator size="large" color="#4e54c8" />
    </View>
  );

  return (
    <View style={{ flex:1, padding:20, backgroundColor:'#f4f5f7' }}>
      <FlatList
        data={agents}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.agentCard}
            onPress={() => navigation.navigate('AgentDetails', { agentId: item.id })}
          >
            <Text style={styles.agentName}>{item.name}</Text>
            <Text>Clients: {item.clients}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  agentCard: {
    backgroundColor:'#fff', padding:15, borderRadius:12, marginBottom:10,
    shadowColor:'#000', shadowOpacity:0.1, shadowOffset:{width:0,height:2}, elevation:2
  },
  agentName: { fontWeight:'bold', marginBottom:5 }
});

export default AgentsScreen;
