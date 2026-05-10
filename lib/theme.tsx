"use client";

import {
	createContext,
	useContext,
	useEffect,
	useState,
	type ReactNode,
} from "react";

export type Theme = "light" | "dark";

const THEME_STORAGE_KEY = "caddyctl.theme";

interface ThemeContextValue {
	theme: Theme;
	toggle: () => void;
	setTheme: (t: Theme) => void;
}

const Ctx = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
	// First render (SSR + first paint) always uses 'dark' to match the
	// <html className="dark"> set in layout.tsx. We hydrate from localStorage
	// or the OS preference after mount.
	const [theme, setThemeState] = useState<Theme>("dark");
	const [hydrated, setHydrated] = useState(false);

	useEffect(() => {
		try {
			const saved = localStorage.getItem(THEME_STORAGE_KEY);
			if (saved === "light" || saved === "dark") {
				setThemeState(saved);
			} else {
				const prefersLight = window.matchMedia?.(
					"(prefers-color-scheme: light)",
				).matches;
				if (prefersLight) setThemeState("light");
			}
		} catch {
			/* ignore */
		}
		setHydrated(true);
	}, []);

	useEffect(() => {
		const html = document.documentElement;
		html.classList.remove("light", "dark");
		html.classList.add(theme);
		// Only persist after we've finished hydration, so the first render's
		// default 'dark' doesn't clobber a saved 'light' preference.
		if (hydrated) {
			try {
				localStorage.setItem(THEME_STORAGE_KEY, theme);
			} catch {
				/* ignore */
			}
		}
	}, [theme, hydrated]);

	const setTheme = (t: Theme) => setThemeState(t);
	const toggle = () => setThemeState((t) => (t === "dark" ? "light" : "dark"));

	return (
		<Ctx.Provider value={{ theme, toggle, setTheme }}>{children}</Ctx.Provider>
	);
}

export function useTheme(): ThemeContextValue {
	const ctx = useContext(Ctx);
	if (!ctx) throw new Error("useTheme must be inside ThemeProvider");
	return ctx;
}
