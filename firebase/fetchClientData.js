// firebase/fetchClientData.js

import { db } from "./firebaseConfig";
import { doc, getDoc } from "firebase/firestore";

// Fetch client by ID (clientId)
export const getClientData = async (clientId) => {
  try {
    const clientRef = doc(db, "clients", clientId);
    const clientSnap = getDoc(clientRef);

    if (!(await clientSnap).exists()) {
      console.warn("Client not found");
      return null;
    }

    return (await clientSnap).data();
  } catch (error) {
    console.error("Error fetching client data:", error);
    return null;
  }
};
