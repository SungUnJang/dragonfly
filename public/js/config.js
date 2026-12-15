// ==============================================================
//  Firebase 설정 — Firebase 콘솔 > 프로젝트 설정 > 내 앱(웹)에서
//  "firebaseConfig" 값을 그대로 복사해 아래에 붙여넣으세요.
//  apiKey가 비어 있으면 "로컬 체험 모드"(이 브라우저에만 저장)로 실행됩니다.
// ==============================================================
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyA18v50KHV8h0eZvYCwUO5c9fcJA1Fv0RI",
  authDomain: "dragonfly-e03ec.firebaseapp.com",
  databaseURL: "https://dragonfly-e03ec-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "dragonfly-e03ec",
  storageBucket: "dragonfly-e03ec.firebasestorage.app",
  messagingSenderId: "510709130101",
  appId: "1:510709130101:web:ad86e9709e303f43bea93c"
};

// 이 닉네임으로 가입한 계정이 관리자가 됩니다.
// (바꾸면 database.rules.json 안의 관리자 이메일도 같이 바꿔야 해요 — README 참고)
export const ADMIN_NICK = "admin";
