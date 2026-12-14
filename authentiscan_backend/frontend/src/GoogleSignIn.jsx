import { GoogleLogin } from "@react-oauth/google";
import { api } from "./api";

export default function GoogleSignIn({ onLogin }) {
  return (
    <GoogleLogin
      onSuccess={async (res) => {
        try {
          const data = await api("/auth/google", {
            method: "POST",
            json: { credential: res.credential },
          });
          onLogin(data); // data = { token, user }
        } catch (e) {
          alert(e.message || "Google sign-in failed");
        }
      }}
      onError={() => alert("Google sign-in failed")}
    />
  );
<<<<<<< HEAD
}
=======
}
>>>>>>> e4f4eb8 (Update OCR,barcode verification,database,and frontend)
