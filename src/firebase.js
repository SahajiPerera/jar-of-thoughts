import { getApp, getApps, initializeApp } from 'firebase/app'
import { getFirestore, initializeFirestore, persistentLocalCache } from 'firebase/firestore'
import { getAuth } from 'firebase/auth'

const firebaseConfig = {
  apiKey: "AIzaSyC6vC2z4CFkQkZMtFjuxDFPc_h6nfacerY",
  authDomain: "jar-of-thoughts-c2d4f.firebaseapp.com",
  projectId: "jar-of-thoughts-c2d4f",
  storageBucket: "jar-of-thoughts-c2d4f.firebasestorage.app",
  messagingSenderId: "762011053935",
  appId: "1:762011053935:web:a8ed673ad78c4d7479029a",
}

const app = getApps().length ? getApp() : initializeApp(firebaseConfig)

function createFirestore() {
  try {
    return initializeFirestore(app, { localCache: persistentLocalCache() })
  } catch (error) {
    // Already initialized (happens on dev hot reload)
    return getFirestore(app)
  }
}

export const db = createFirestore()
export const auth = getAuth(app)