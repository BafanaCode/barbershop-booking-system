// src/utils/auditLog.js
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db, isFirebaseAvailable } from "../firebase";

export async function recordAuditLog({
  action,
  targetCollection,
  targetId = "",
  summary = "",
}) {
  if (!isFirebaseAvailable || !db || !auth?.currentUser) return;
  try {
    await addDoc(collection(db, "auditLogs"), {
      actorUid: auth.currentUser.uid,
      actorEmail: auth.currentUser.email || "",
      action,
      targetCollection,
      targetId: String(targetId || ""),
      summary,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn("Audit log write skipped:", err?.code || err);
  }
}
