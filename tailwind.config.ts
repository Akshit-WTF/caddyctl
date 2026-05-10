import type { Config } from "tailwindcss";

const withAlpha = (cssVar: string) => `rgb(var(${cssVar}) / <alpha-value>)`;

export default {
	content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
	darkMode: "class",
	theme: {
		extend: {
			colors: {
				bg: {
					DEFAULT: withAlpha("--bg"),
					subtle: withAlpha("--bg-subtle"),
					panel: withAlpha("--bg-panel"),
					hover: withAlpha("--bg-hover"),
				},
				border: {
					DEFAULT: withAlpha("--border"),
					subtle: withAlpha("--border-subtle"),
					strong: withAlpha("--border-strong"),
				},
				fg: {
					DEFAULT: withAlpha("--fg"),
					muted: withAlpha("--fg-muted"),
					subtle: withAlpha("--fg-subtle"),
					dim: withAlpha("--fg-dim"),
				},
				accent: {
					DEFAULT: withAlpha("--accent"),
					hover: withAlpha("--accent-hover"),
					subtle: withAlpha("--accent-subtle"),
					dim: withAlpha("--accent-dim"),
				},
				danger: {
					DEFAULT: withAlpha("--danger"),
					subtle: withAlpha("--danger-subtle"),
				},
				warn: { DEFAULT: withAlpha("--warn") },
				info: { DEFAULT: withAlpha("--info") },

				syn: {
					host: withAlpha("--syn-host"),
					dir: withAlpha("--syn-dir"),
					str: withAlpha("--syn-str"),
					num: withAlpha("--syn-num"),
					cmt: withAlpha("--syn-cmt"),
					place: withAlpha("--syn-place"),
					path: withAlpha("--syn-path"),
					mute: withAlpha("--syn-mute"),
					brace: withAlpha("--syn-brace"),
				},
			},
			fontFamily: {
				sans: ["Inter", "system-ui", "sans-serif"],
				mono: ["JetBrains Mono", "ui-monospace", "monospace"],
				display: ["Major Mono Display", "JetBrains Mono", "monospace"],
			},
		},
	},
	plugins: [],
} satisfies Config;
