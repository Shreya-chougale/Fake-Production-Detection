// import React from "react";
// import { createRoot } from "react-dom/client";
// import App from "./App.jsx";
// import "./index.css";
// createRoot(document.getElementById("root")).render(<App />);
import React from "react";
import { createRoot } from "react-dom/client";
import { GoogleOAuthProvider } from "@react-oauth/google";
import App from "./App.jsx";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
    <App />
<<<<<<< HEAD
  </GoogleOAuthProvider>
=======
  </GoogleOAuthProvider>,
>>>>>>> e4f4eb8 (Update OCR,barcode verification,database,and frontend)
);