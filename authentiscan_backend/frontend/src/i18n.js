import { createContext, useContext } from "react";
// Hindi and Kannada strings should be reviewed by a native speaker before release.
const D = {
  en: { home: "Home", verify: "Verify", activity: "My Activity", analytics: "Analytics", profile: "Profile", admin: "Admin", logout: "Logout", welcome: "Welcome back", verifyBtn: "Verify Product", result: "Verification result", scanAnother: "Scan another", download: "Download report", print: "Print / PDF", genuine: "Genuine", suspicious: "Suspicious", unverified: "Unverified", total: "Total scans", next: "What should I do next?" },
  hi: { home: "होम", verify: "जांच करें", activity: "मेरी गतिविधि", analytics: "विश्लेषण", profile: "प्रोफ़ाइल", admin: "एडमिन", logout: "लॉग आउट", welcome: "वापसी पर स्वागत है", verifyBtn: "उत्पाद जांचें", result: "जांच परिणाम", scanAnother: "दूसरा स्कैन करें", download: "रिपोर्ट डाउनलोड करें", print: "प्रिंट / PDF", genuine: "असली", suspicious: "संदिग्ध", unverified: "सत्यापित नहीं", total: "कुल स्कैन", next: "आगे क्या करें?" },
  kn: { home: "ಮುಖಪುಟ", verify: "ಪರಿಶೀಲಿಸಿ", activity: "ನನ್ನ ಚಟುವಟಿಕೆ", analytics: "ವಿಶ್ಲೇಷಣೆ", profile: "ಪ್ರೊಫೈಲ್", admin: "ನಿರ್ವಾಹಕ", logout: "ಲಾಗ್ ಔಟ್", welcome: "ಮತ್ತೆ ಸ್ವಾಗತ", verifyBtn: "ಉತ್ಪನ್ನ ಪರಿಶೀಲಿಸಿ", result: "ಪರಿಶೀಲನೆ ಫಲಿತಾಂಶ", scanAnother: "ಇನ್ನೊಂದು ಸ್ಕ್ಯಾನ್", download: "ವರದಿ ಡೌನ್‌ಲೋಡ್", print: "ಮುದ್ರಿಸಿ / PDF", genuine: "ಅಸಲಿ", suspicious: "ಸಂಶಯಾಸ್ಪದ", unverified: "ದೃಢಪಟ್ಟಿಲ್ಲ", total: "ಒಟ್ಟು ಸ್ಕ್ಯಾನ್", next: "ಮುಂದೆ ಏನು ಮಾಡಬೇಕು?" },
};
export const LANGS = [["en", "EN"], ["hi", "हिं"], ["kn", "ಕನ್"]];
export const LangCtx = createContext(["en", () => {}]);
export const useLang = () => useContext(LangCtx);
export const useT = () => { const [l] = useContext(LangCtx); return (k) => D[l][k] ?? D.en[k] ?? k; };
