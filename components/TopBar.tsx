"use client";

import { useState } from "react";
import {
	Plus,
	Upload,
	Download,
	Settings,
	Trash2,
	Hammer,
	Sun,
	Moon,
	Info,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { useToast } from "./Toast";
import { useTheme } from "@/lib/theme";
import { Confirm } from "./Modal";
import { GlobalsModal } from "./GlobalsModal";
import { ImportModal } from "./ImportModal";
import { BuildModal } from "./BuildModal";
import { AboutModal } from "./AboutModal";
import { generate } from "@/lib/generate";

export function TopBar() {
	const { state, dispatch } = useStore();
	const toast = useToast();
	const { theme, toggle: toggleTheme } = useTheme();

	const [showImport, setShowImport] = useState(false);
	const [showGlobals, setShowGlobals] = useState(false);
	const [showBuild, setShowBuild] = useState(false);
	const [showAbout, setShowAbout] = useState(false);
	const [confirmClear, setConfirmClear] = useState(false);

	const exportFile = () => {
		const text = generate(state);
		const blob = new Blob([text], { type: "text/plain" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = "Caddyfile";
		a.click();
		URL.revokeObjectURL(url);
		toast("Caddyfile downloaded", "success");
	};

	return (
		<>
			<header className="flex items-center h-12 px-4 border-b border-border bg-bg-subtle/60 backdrop-blur-sm">
				<div className="brand-wordmark">caddyctl</div>

				<span className="w-px h-5 bg-border mx-4" />

				<nav className="flex items-center gap-1">
					<button
						type="button"
						className="btn btn-sm btn-ghost"
						onClick={() => setShowImport(true)}
					>
						<Upload size={13} />
						Import
					</button>
					<button
						type="button"
						className="btn btn-sm btn-ghost"
						onClick={exportFile}
					>
						<Download size={13} />
						Export
					</button>
					<button
						type="button"
						className="btn btn-sm btn-ghost"
						onClick={() => setShowGlobals(true)}
					>
						<Settings size={13} />
						Global options
					</button>
					<button
						type="button"
						className="btn btn-sm btn-ghost"
						onClick={() => setShowBuild(true)}
						title="How to build Caddy with xcaddy"
					>
						<Hammer size={13} />
						Build with xcaddy
					</button>
				</nav>

				<div className="ml-auto flex items-center gap-1">
					<button
						type="button"
						className="btn btn-icon btn-ghost"
						onClick={() => setShowAbout(true)}
						title="About caddyctl"
						aria-label="About"
					>
						<Info size={14} />
					</button>

					<button
						type="button"
						className="btn btn-icon btn-ghost"
						onClick={toggleTheme}
						title={
							theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
						}
						aria-label="Toggle theme"
					>
						{theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
					</button>

					<button
						type="button"
						className="btn btn-sm btn-ghost"
						onClick={() => setConfirmClear(true)}
						title="Clear everything"
					>
						<Trash2 size={13} />
						Clear
					</button>

					<span className="w-px h-5 bg-border mx-2" />

					<button
						type="button"
						className="btn btn-sm btn-primary"
						onClick={() => dispatch({ type: "ADD_SITE" })}
					>
						<Plus size={13} />
						New site
					</button>
				</div>
			</header>

			<ImportModal open={showImport} onClose={() => setShowImport(false)} />
			<GlobalsModal open={showGlobals} onClose={() => setShowGlobals(false)} />
			<BuildModal open={showBuild} onClose={() => setShowBuild(false)} />
			<AboutModal open={showAbout} onClose={() => setShowAbout(false)} />
			<Confirm
				open={confirmClear}
				title="Clear all configuration?"
				destructive
				confirmLabel="Clear everything"
				message="All sites and global options will be removed. This cannot be undone."
				onConfirm={() => {
					dispatch({ type: "CLEAR_ALL" });
					setConfirmClear(false);
					toast("Configuration cleared", "success");
				}}
				onCancel={() => setConfirmClear(false)}
			/>
		</>
	);
}
