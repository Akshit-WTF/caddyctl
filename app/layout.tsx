import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
	title: "caddyctl — Caddyfile editor",
	description: "A visual editor for Caddy server configurations.",
	icons: { icon: "/icon.svg" },
};

export default function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<html lang="en" className="dark" suppressHydrationWarning>
			<head>
				<link rel="preconnect" href="https://fonts.googleapis.com" />
				<link
					rel="preconnect"
					href="https://fonts.gstatic.com"
					crossOrigin=""
				/>
				<link
					rel="stylesheet"
					href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Major+Mono+Display&display=swap"
				/>
			</head>
			<body>{children}</body>
		</html>
	);
}
