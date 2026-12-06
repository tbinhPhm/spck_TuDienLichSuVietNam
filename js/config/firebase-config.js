// Cấu hình Firebase Web App chính thức của dự án
export const firebaseConfig = {
  apiKey: "AIzaSyB43KDFf_3n_7mOJwKtP7oSSATAqpT2tGA",
  authDomain: "tudienlichsuvietnam-web.firebaseapp.com",
  projectId: "tudienlichsuvietnam-web",
  storageBucket: "tudienlichsuvietnam-web.firebasestorage.app",
  messagingSenderId: "631580437845",
  appId: "1:631580437845:web:955ff859028ff082b413dc",
  measurementId: "G-75DZTMK8WV"
};

// Kiểm tra trạng thái cấu hình
export function isFirebaseConfigured() {
  return Boolean(firebaseConfig.apiKey && !firebaseConfig.apiKey.includes("YOUR_"));
}
