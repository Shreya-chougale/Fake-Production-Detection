const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;
export default { content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: { extend: {
    colors: { bg: v("bg"), surface: v("surface"), ink: v("ink"), mute: v("mute"), line: v("line"),
      brand: { blue: "#2563EB", purple: "#7C3AED", cyan: "#06B6D4" }, genuine: "#10B981", fake: "#EF4444", warn: "#F59E0B" },
    fontFamily: { sans: ["Inter", "system-ui", "sans-serif"], display: ["Space Grotesk", "Inter", "system-ui", "sans-serif"] },
    keyframes: { shift: { "0%,100%": { backgroundPosition: "0% 50%" }, "50%": { backgroundPosition: "100% 50%" } }, float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-14px)" } } },
    animation: { shift: "shift 16s ease infinite", float: "float 7s ease-in-out infinite" } } } };
