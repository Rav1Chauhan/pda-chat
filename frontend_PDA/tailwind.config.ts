import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { fog: "#E6ECF0", paper: "#FBFCFD", ink: "#17202E", seal: "#2B44FF", mute: "#5A6678", line: "#C9D3DC", danger: "#B93A3A" },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
    },
  },
} satisfies Config;
