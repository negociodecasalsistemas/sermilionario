import { initializeApp } from "firebase/app";
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? "AIzaSyCteJ1h1iLR-OmenBOtPjn4zdmkQRQKdyU",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? "sermilionario.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? "sermilionario",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? "sermilionario.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "585708357455",
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? "1:585708357455:web:b38f5a2be591d96e63673a",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

setPersistence(auth, browserLocalPersistence).catch(() => undefined);

export type FirebaseTask = {
  id: string;
  title: string;
  area: string;
  time: string;
  priority: "Importante" | "Circunstancial" | "Urgente";
  done: boolean;
  date: string;
};

export type ModuleRecord = {
  module: "Agenda" | "Finanças" | "Estudos" | "Leitura" | "Caderno";
  title: string;
  description?: string;
  amount?: number;
  date?: string;
  status?: string;
  type?: "event" | "finance" | "study" | "book" | "note";
  category?: string;
  kind?: "income" | "expense" | "debt";
  fileUrl?: string;
  fileData?: string;
  fileName?: string;
  currentPage?: number;
  totalPages?: number;
};

export type FirebaseModuleRecord = ModuleRecord & { id: string };

export function observeAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function loginWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}

export async function registerWithEmail(email: string, password: string) {
  return createUserWithEmailAndPassword(auth, email, password);
}

export async function loginWithGoogle() {
  return signInWithPopup(auth, new GoogleAuthProvider());
}

export async function logoutFirebase() {
  return signOut(auth);
}

function taskCollection(uid: string) {
  return collection(db, "users", uid, "tasks");
}

export function observeTasks(uid: string, callback: (tasks: FirebaseTask[]) => void, onError?: (error: Error) => void): Unsubscribe {
  const tasksQuery = query(taskCollection(uid), orderBy("createdAt", "asc"));
  return onSnapshot(tasksQuery, snapshot => {
    callback(snapshot.docs.map(item => ({ id: item.id, ...(item.data() as Omit<FirebaseTask, "id">) })));
  }, error => onError?.(error));
}

export async function createTask(uid: string, task: Omit<FirebaseTask, "id">) {
  return addDoc(taskCollection(uid), { ...task, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
}

export async function updateTask(uid: string, taskId: string, data: Partial<Omit<FirebaseTask, "id">>) {
  return updateDoc(doc(db, "users", uid, "tasks", taskId), { ...data, updatedAt: serverTimestamp() });
}

export async function removeTask(uid: string, taskId: string) {
  return deleteDoc(doc(db, "users", uid, "tasks", taskId));
}

export async function createModuleRecord(uid: string, record: ModuleRecord) {
  return addDoc(collection(db, "users", uid, "records"), {
    ...record,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function uploadBookPdf(uid: string, file: File) {
  if (file.type !== "application/pdf") throw new Error("Selecione um arquivo PDF.");
  const safeLimit = 700 * 1024;
  if (file.size > safeLimit) {
    throw new Error("Este PDF é maior que 700 KB. Para salvar como Base64 no Firestore, use um arquivo menor.");
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Não foi possível converter o PDF para Base64."));
    reader.readAsDataURL(file);
  });
}

export function observeModuleRecords(uid: string, callback: (records: FirebaseModuleRecord[]) => void, onError?: (error: Error) => void): Unsubscribe {
  const recordsQuery = query(collection(db, "users", uid, "records"), orderBy("createdAt", "asc"));
  return onSnapshot(recordsQuery, snapshot => {
    callback(snapshot.docs.map(item => ({ id: item.id, ...(item.data() as ModuleRecord) })));
  }, error => onError?.(error));
}
