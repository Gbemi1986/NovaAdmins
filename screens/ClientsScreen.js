import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { db } from "../firebase/firebaseConfig";
import { collection, getDocs } from "firebase/firestore";

const ClientsScreen = ({ navigation }) => {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchClients = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "clients"));
      const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setClients(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchClients(); }, []);

  if (loading) return <ActivityIndicator size="large" color="#4e54c8" style={{ flex:1, justifyContent:'center', alignItems:'center' }} />;

  return (
    <View style={{ flex:1, padding:20, backgroundColor:'#f4f5f7' }}>
      <FlatList
        data={clients}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.clientCard}
            onPress={() => navigation.navigate('ClientDetails', { clientId: item.id })}
          >
            <Text style={styles.clientName}>{item.name}</Text>
            <Text>client: {item.agent}</Text>
            <Text>Status: {item.paymentStatus || item.status}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  clientCard: {
    backgroundColor:'#fff', padding:15, borderRadius:12, marginBottom:10,
    shadowColor:'#000', shadowOpacity:0.1, shadowOffset:{width:0,height:2}, elevation:2
  },
  clientName: { fontWeight:'bold', marginBottom:5 }
});

export default ClientsScreen;
