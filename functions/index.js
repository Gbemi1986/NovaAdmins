const functions = require("firebase-functions");
const admin = require("firebase-admin");

admin.initializeApp();
const db = admin.firestore();

exports.pinnacleWebhook = functions.https.onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") {
      return res.status(405).send({ message: "Method not allowed" });
    }

    console.log("Incoming Webhook:", req.body);

    const { account_number, sourceAccountNumber, amount, transaction_ref, status } = req.body;

    if (!amount || !transaction_ref) {
      return res.status(400).send({ message: "Missing required fields" });
    }

    const bankAccount = account_number || sourceAccountNumber;
    if (!bankAccount) {
      return res.status(400).send({ message: "Bank account not provided" });
    }

    // Find the client
    const clientsRef = db.collection("clients");
    const clientSnapshot = await clientsRef
      .where("pinnacleResponse.Account_number", "==", bankAccount)
      .get();

    if (clientSnapshot.empty) {
      return res.status(404).send({ message: "Client not found for this bank account" });
    }

    const clientDoc = clientSnapshot.docs[0];
    const clientData = clientDoc.data();

    // Prevent duplicate transactions
    const existingTxn = await db.collection("transactions")
      .where("transactionId", "==", transaction_ref)
      .get();

    if (!existingTxn.empty) {
      return res.status(200).send({ message: "Transaction already processed" });
    }

    const paymentAmount = Number(amount);
    const totalAmount = Number(clientData.totalAmount || 0);
    const oldRemaining = Number(clientData.remainingAmount ?? totalAmount);
    const installmentAmount = Number(clientData.installmentAmount ?? 0);
    let installmentRemaining = Number(clientData.installmentRemaining ?? installmentAmount);

    // Calculate new remaining amount
    let newRemaining = oldRemaining - paymentAmount;
    if (newRemaining < 0) newRemaining = 0;

    let depositedAmount = Number(clientData.depositedAmount ?? 0) + paymentAmount;

    // Handle installments
    let leftoverPayment = paymentAmount;

    // Reduce remaining in current installment first
    if (installmentRemaining > 0) {
      if (leftoverPayment >= installmentRemaining) {
        leftoverPayment -= installmentRemaining;
        installmentRemaining = installmentAmount; // reset for next cycle
      } else {
        installmentRemaining -= leftoverPayment;
        leftoverPayment = 0;
      }
    }

    // Pay additional full installments
    if (leftoverPayment >= installmentAmount) {
      const fullInstallments = Math.floor(leftoverPayment / installmentAmount);
      leftoverPayment = leftoverPayment % installmentAmount;
      installmentRemaining = installmentAmount - leftoverPayment;
    }

    // Update countdownEndsAt
    const countdownHours = Number(clientData.countdownHours) || 24;
    let updatedCountdownEndsAt = clientData.countdownEndsAt || Date.now();

    const now = Date.now();
    const fullInstallmentsPaid = Math.floor(paymentAmount / installmentAmount);
    if (fullInstallmentsPaid > 0) {
      const extensionMillis = fullInstallmentsPaid * countdownHours * 60 * 60 * 1000;
      updatedCountdownEndsAt = Math.max(now, updatedCountdownEndsAt) + extensionMillis;
    }

    const paymentStatus = newRemaining === 0 ? "Paid" : "Partial";

    // Update client document atomically
    await clientsRef.doc(clientDoc.id).update({
      depositedAmount,
      remainingAmount: newRemaining,
      installmentRemaining,
      paymentStatus,
      countdownEndsAt: updatedCountdownEndsAt,
      lastPaymentAt: admin.firestore.FieldValue.serverTimestamp()
    });

    // Add transaction to client subcollection
    await clientsRef.doc(clientDoc.id).collection("transactions").add({
      amount: paymentAmount,
      oldRemaining,
      newRemaining,
      transactionId: transaction_ref,
      status,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    // Add global transaction log
    await db.collection("transactions").add({
      clientId: clientData.clientId,
      bankAccount,
      amount: paymentAmount,
      transactionId: transaction_ref,
      status,
      processedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    return res.status(200).send({
      message: "Webhook processed successfully",
      matchedClient: clientData.clientId,
      depositedAmount,
      remainingAmount: newRemaining,
      installmentRemaining,
      countdownEndsAt: updatedCountdownEndsAt
    });

  } catch (error) {
    console.error("Webhook error:", error);
    return res.status(500).send({ message: "Internal server error" });
  }
});
