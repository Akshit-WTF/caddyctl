"use client";

import { useMemo, useState } from "react";
import {
	Copy,
	Check,
	FileCode,
	Terminal,
	Download,
	AlertCircle,
	AlertTriangle,
	Rocket,
} from "lucide-react";
import clsx from "clsx";
import { useStore } from "@/lib/store";
import { useToast } from "./Toast";
import { generate, validate } from "@/lib/generate";
import { highlightCaddyfile } from "@/lib/highlight";

type Tab = "caddyfile" | "cli" | "deploy";

const TABS: Array<{ id: Tab; label: string; Icon: typeof FileCode }> = [
	{ id: "caddyfile", label: "Caddyfile", Icon: FileCode },
	{ id: "cli", label: "CLI commands", Icon: Terminal },
	{ id: "deploy", label: "Deploy", Icon: Rocket },
];

export function OutputPanel() {
	const { state } = useStore();
	const [tab, setTab] = useState<Tab>("caddyfile");
	const [copied, setCopied] = useState(false);
	const toast = useToast();

	const caddyfile = useMemo(() => generate(state), [state]);
	const validation = useMemo(() => validate(state), [state]);

	const content = useMemo(() => {
		if (tab === "caddyfile") return caddyfile;
		if (tab === "cli") return cliSnippets();
		return deployScript(caddyfile);
	}, [tab, caddyfile]);

	const highlighted = useMemo(
		() => (tab === "caddyfile" ? highlightCaddyfile(content) : null),
		[tab, content],
	);

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(content);
			setCopied(true);
			toast("Copied to clipboard", "success");
			setTimeout(() => setCopied(false), 1500);
		} catch {
			toast("Clipboard unavailable", "error");
		}
	};

	const download = () => {
		const blob = new Blob([caddyfile], { type: "text/plain" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = "Caddyfile";
		a.click();
		URL.revokeObjectURL(url);
		toast("Caddyfile downloaded", "success");
	};

	const lines = content.split("\n");

	return (
		<div className="flex flex-col h-full bg-bg-subtle/30">
			<header className="flex items-center border-b border-border bg-bg-subtle">
				<nav className="flex">
					{TABS.map((t) => {
						const Icon = t.Icon;
						return (
							<button
								key={t.id}
								type="button"
								onClick={() => setTab(t.id)}
								className={clsx(
									"flex items-center gap-2 h-10 px-4 text-[12px] font-medium border-b-2 transition-colors",
									tab === t.id
										? "border-accent text-fg"
										: "border-transparent text-fg-muted hover:text-fg",
								)}
							>
								<Icon size={13} />
								{t.label}
							</button>
						);
					})}
				</nav>

				<div className="ml-auto flex items-center gap-1 px-2">
					{tab === "caddyfile" && (
						<button
							type="button"
							onClick={download}
							className="btn btn-sm btn-ghost"
							title="Download Caddyfile"
						>
							<Download size={13} />
							Download
						</button>
					)}
					<button
						type="button"
						onClick={copy}
						className="btn btn-sm btn-ghost"
						title="Copy to clipboard"
					>
						{copied ? (
							<Check size={13} className="text-accent" />
						) : (
							<Copy size={13} />
						)}
						{copied ? "Copied" : "Copy"}
					</button>
				</div>
			</header>

			{(validation.errors.length > 0 || validation.warnings.length > 0) && (
				<ValidationBar
					errors={validation.errors}
					warnings={validation.warnings}
				/>
			)}

			<div className="flex-1 overflow-auto font-mono text-[12.5px] leading-[1.7]">
				{highlighted ? (
					<CodeView lines={highlighted} />
				) : (
					<pre className="px-5 py-4 text-fg-muted whitespace-pre-wrap break-all">
						{content}
					</pre>
				)}
			</div>
		</div>
	);
}

function CodeView({ lines }: { lines: string[] }) {
	return (
		<div className="flex">
			<div
				className="select-none flex-shrink-0 text-right px-3 py-4 text-fg-dim border-r border-border-subtle font-mono text-[11.5px] leading-[1.7] sticky left-0 bg-bg-subtle/30 backdrop-blur-sm"
				aria-hidden="true"
			>
				{lines.map((_, i) => (
					<div key={i}>{i + 1}</div>
				))}
			</div>
			<pre className="flex-1 px-4 py-4">
				{lines.map((line, i) => (
					<div key={i} dangerouslySetInnerHTML={{ __html: line }} />
				))}
			</pre>
		</div>
	);
}

function ValidationBar({
	errors,
	warnings,
}: {
	errors: string[];
	warnings: string[];
}) {
	const all = [
		...errors.map((m) => ({ kind: "error" as const, message: m })),
		...warnings.map((m) => ({ kind: "warn" as const, message: m })),
	];

	return (
		<div className="border-b border-border bg-bg-panel/50 max-h-32 overflow-auto">
			{all.map((item, i) => (
				<div
					key={i}
					className={clsx(
						"flex items-start gap-2 px-4 py-2 text-[11.5px] border-b border-border-subtle last:border-b-0",
						item.kind === "error" ? "text-danger" : "text-warn",
					)}
				>
					{item.kind === "error" ? (
						<AlertCircle size={13} className="flex-shrink-0 mt-0.5" />
					) : (
						<AlertTriangle size={13} className="flex-shrink-0 mt-0.5" />
					)}
					<span className="font-mono">{item.message}</span>
				</div>
			))}
		</div>
	);
}

function cliSnippets(): string {
	return [
		"# ─── Validate the file ───",
		"caddy validate --config /etc/caddy/Caddyfile",
		"",
		"# ─── Format / pretty-print ───",
		"caddy fmt --overwrite /etc/caddy/Caddyfile",
		"",
		"# ─── Run in foreground (development) ───",
		"caddy run --config /etc/caddy/Caddyfile",
		"",
		"# ─── Reload running config (zero downtime) ───",
		"sudo systemctl reload caddy",
		"",
		"# ─── Or, if you're managing without systemd ───",
		"caddy reload --config /etc/caddy/Caddyfile",
		"",
		"# ─── Tail logs ───",
		"sudo journalctl -u caddy -f",
		"",
		"# ─── Generate a bcrypt hash for basic_auth ───",
		"caddy hash-password",
		"",
		"# ─── Convert Caddyfile → JSON for advanced use ───",
		"caddy adapt --config /etc/caddy/Caddyfile | jq",
	].join("\n");
}

function deployScript(caddyfile: string): string {
	const escaped = caddyfile.replace(/\\/g, "\\\\").replace(/'/g, "'\\''");
	return [
		"#!/usr/bin/env bash",
		"# Write, validate, and reload Caddy in one shot.",
		"# Run as root or a user with sudo rights.",
		"",
		"set -euo pipefail",
		"",
		'CADDY_FILE="/etc/caddy/Caddyfile"',
		'BACKUP="$CADDY_FILE.bak.$(date +%s)"',
		"",
		"# 1. Back up the current config",
		'cp "$CADDY_FILE" "$BACKUP" 2>/dev/null && echo "Backed up to $BACKUP" || echo "No existing config to back up"',
		"",
		"# 2. Write the new Caddyfile",
		`cat > "$CADDY_FILE" << 'CADDYEOF'`,
		escaped,
		"CADDYEOF",
		"",
		"# 3. Validate before reloading",
		'caddy validate --config "$CADDY_FILE"',
		"",
		"# 4. Reload (zero-downtime)",
		"if systemctl is-active --quiet caddy; then",
		'  systemctl reload caddy && echo "Reloaded via systemd"',
		"else",
		'  caddy reload --config "$CADDY_FILE" && echo "Reloaded via caddy reload"',
		"fi",
	].join("\n");
}
