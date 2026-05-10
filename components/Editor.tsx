"use client";

import { useState } from "react";
import {
	X,
	Plus,
	Copy,
	Trash2,
	ChevronUp,
	ChevronDown,
	Sparkles,
	Lock,
	ShieldCheck,
	ScrollText,
	Server,
	Globe,
	ArrowRight,
	FolderOpen,
	Repeat,
	MessageSquare,
	Code,
	Power,
	ChevronRight,
	AlertCircle,
} from "lucide-react";
import clsx from "clsx";
import { useStore } from "@/lib/store";
import { useToast } from "./Toast";
import { Confirm } from "./Modal";
import { Field, Toggle, Checkbox, Section } from "./Form";
import type { Handle, HandlerConfig, HandlerType, Site } from "@/lib/types";

const HANDLER_OPTIONS: Array<{
	value: HandlerType;
	label: string;
	description: string;
	Icon: typeof Globe;
}> = [
	{
		value: "reverse_proxy",
		label: "Reverse proxy",
		description: "Forward to a backend service",
		Icon: ArrowRight,
	},
	{
		value: "file_server",
		label: "Static files",
		description: "Serve files from disk",
		Icon: FolderOpen,
	},
	{
		value: "redir",
		label: "HTTP redirect",
		description: "Redirect to another URL",
		Icon: Repeat,
	},
	{
		value: "respond",
		label: "Static response",
		description: "Return a fixed body and status",
		Icon: MessageSquare,
	},
	{
		value: "php_fastcgi",
		label: "PHP application",
		description: "PHP-FPM via FastCGI",
		Icon: Code,
	},
	{
		value: "none",
		label: "None",
		description: "No fallthrough - paths fall to 404",
		Icon: Power,
	},
];

export function Editor() {
	const { state, dispatch } = useStore();
	const site = state.sites.find((s) => s.id === state.selectedId);

	if (!site) return <EmptyEditor />;

	return (
		<div className="flex flex-col h-full">
			<EditorHeader site={site} />
			<div className="flex-1 overflow-y-auto">
				<AddressesSection site={site} />
				<TlsSection site={site} />
				<SiteWideSection site={site} />
				<HeadersSection site={site} />
				<AccessControlSection site={site} />
				<RoutesSection site={site} />
				<CatchAllSection site={site} />
				<RawDirectivesSection site={site} />
			</div>
		</div>
	);
}

function EmptyEditor() {
	const { dispatch } = useStore();
	return (
		<div className="flex flex-col items-center justify-center h-full px-8 text-center bg-grid">
			<div className="w-16 h-16 rounded-2xl bg-bg-panel border border-border flex items-center justify-center mb-5">
				<Server size={28} className="text-fg-dim" />
			</div>
			<h2 className="text-[16px] font-semibold text-fg mb-2 tracking-tight">
				No site selected
			</h2>
			<p className="text-[13px] text-fg-muted mb-6 max-w-sm leading-relaxed">
				Select a site from the list, or create a new one to start configuring
				routes, TLS, and headers.
			</p>
			<button
				type="button"
				onClick={() => dispatch({ type: "ADD_SITE" })}
				className="btn btn-primary"
			>
				<Plus size={14} />
				Add new site
			</button>
		</div>
	);
}

function EditorHeader({ site }: { site: Site }) {
	const { dispatch } = useStore();
	const toast = useToast();
	const [confirmDelete, setConfirmDelete] = useState(false);

	return (
		<>
			<header className="flex items-center gap-3 px-5 py-3 border-b border-border bg-bg-subtle/40">
				<div className="flex items-center gap-2 flex-1 min-w-0">
					<Globe size={14} className="text-fg-dim flex-shrink-0" />
					<span className="text-[14px] font-semibold text-fg truncate">
						{site.addresses[0] || "(no address)"}
					</span>
					{!site.enabled && (
						<span className="text-[10px] uppercase font-mono tracking-wider text-fg-dim border border-border rounded px-1.5 py-0.5 flex-shrink-0">
							disabled
						</span>
					)}
				</div>

				<div className="flex-shrink-0 flex items-center gap-2">
					<Toggle
						checked={site.enabled}
						onChange={() => {
							dispatch({ type: "TOGGLE_SITE", id: site.id });
							toast(site.enabled ? "Site disabled" : "Site enabled", "info");
						}}
					/>

					<span className="w-px h-5 bg-border mx-1" />

					<button
						type="button"
						className="btn btn-icon btn-ghost"
						onClick={() => {
							dispatch({ type: "DUPLICATE_SITE", id: site.id });
							toast("Site duplicated", "success");
						}}
						title="Duplicate site"
					>
						<Copy size={14} />
					</button>
					<button
						type="button"
						className="btn btn-icon btn-ghost text-danger/70 hover:!text-danger hover:!bg-danger/10"
						onClick={() => setConfirmDelete(true)}
						title="Delete site"
					>
						<Trash2 size={14} />
					</button>
				</div>
			</header>

			<Confirm
				open={confirmDelete}
				title="Delete site?"
				destructive
				confirmLabel="Delete site"
				message={
					<>
						This will permanently remove{" "}
						<span className="font-mono text-fg">{site.addresses[0]}</span> from
						your configuration. This action cannot be undone.
					</>
				}
				onConfirm={() => {
					const name = site.addresses[0];
					dispatch({ type: "DELETE_SITE", id: site.id });
					setConfirmDelete(false);
					toast("Site deleted", "success", name);
				}}
				onCancel={() => setConfirmDelete(false)}
			/>
		</>
	);
}

function AddressesSection({ site }: { site: Site }) {
	const { dispatch } = useStore();
	const [draft, setDraft] = useState("");

	const add = () => {
		const v = draft.trim().replace(/,$/, "");
		if (!v) return;
		if (site.addresses.includes(v)) return;
		dispatch({
			type: "UPDATE_SITE",
			id: site.id,
			patch: { addresses: [...site.addresses, v] },
		});
		setDraft("");
	};

	const remove = (a: string) => {
		const next = site.addresses.filter((x) => x !== a);
		dispatch({
			type: "UPDATE_SITE",
			id: site.id,
			patch: { addresses: next.length ? next : ["example.com"] },
		});
	};

	const updateFirst = (v: string) => {
		if (site.addresses.length === 0) {
			dispatch({ type: "UPDATE_SITE", id: site.id, patch: { addresses: [v] } });
		} else {
			const next = [...site.addresses];
			next[0] = v;
			dispatch({
				type: "UPDATE_SITE",
				id: site.id,
				patch: { addresses: next },
			});
		}
	};

	return (
		<Section
			title="Address"
			description={
				<>
					The hostname or address Caddy will respond to. Add multiple to share
					one configuration. Use{" "}
					<span className="font-mono text-fg-muted">*.example.com</span> for
					wildcards (requires DNS-01 below).
				</>
			}
		>
			<input
				type="text"
				className="input input-mono"
				placeholder="example.com"
				value={site.addresses[0] || ""}
				onChange={(e) => updateFirst(e.target.value)}
				spellCheck={false}
			/>

			{site.addresses.length > 1 && (
				<div className="flex flex-wrap gap-1.5 mt-3">
					{site.addresses.slice(1).map((a) => (
						<span
							key={a}
							className="inline-flex items-center gap-1.5 h-7 pl-2.5 pr-1 text-[12px] font-mono bg-bg-hover border border-border rounded-md text-fg-muted"
						>
							{a}
							<button
								type="button"
								onClick={() => remove(a)}
								className="w-5 h-5 rounded flex items-center justify-center text-fg-dim hover:text-danger hover:bg-danger/10"
								aria-label={`Remove ${a}`}
							>
								<X size={12} />
							</button>
						</span>
					))}
				</div>
			)}

			<div className="flex gap-2 mt-3">
				<input
					type="text"
					className="input input-mono flex-1"
					placeholder="Add another address (e.g. www.example.com)"
					value={draft}
					onChange={(e) => setDraft(e.target.value)}
					onKeyDown={(e) => {
						if (e.key === "Enter" || e.key === ",") {
							e.preventDefault();
							add();
						}
					}}
					spellCheck={false}
				/>
				<button
					type="button"
					className="btn"
					onClick={add}
					disabled={!draft.trim()}
				>
					<Plus size={13} />
					Add
				</button>
			</div>
		</Section>
	);
}

function TlsSection({ site }: { site: Site }) {
	const { dispatch } = useStore();
	const tls = site.tls;

	const update = (patch: Partial<typeof tls>) =>
		dispatch({
			type: "UPDATE_SITE",
			id: site.id,
			patch: { tls: { ...tls, ...patch } },
		});

	return (
		<Section
			title={
				<span className="flex items-center gap-2">
					<ShieldCheck size={14} className="text-info" />
					HTTPS &amp; TLS
				</span>
			}
			description="Caddy issues and renews certificates automatically."
		>
			<div className="space-y-2">
				<TlsOption
					checked={tls.mode === "auto"}
					onClick={() => update({ mode: "auto" })}
					title="Automatic"
					description="Let's Encrypt via HTTP-01 / TLS-ALPN-01. Requires public DNS pointing here and port 80 reachable."
					recommended
				/>
				<TlsOption
					checked={tls.mode === "dns"}
					onClick={() => update({ mode: "dns" })}
					title="DNS-01 challenge"
					description="Required for wildcard certs and when port 80 isn't reachable. Uses your DNS provider's API."
				/>
				<TlsOption
					checked={tls.mode === "internal"}
					onClick={() => update({ mode: "internal" })}
					title="Caddy local CA"
					description="Issue from Caddy's internal certificate authority. For internal networks only."
				/>
				<TlsOption
					checked={tls.mode === "manual"}
					onClick={() => update({ mode: "manual" })}
					title="Manual certificate"
					description="Use your own cert and key files."
				/>
				<TlsOption
					checked={tls.mode === "disabled"}
					onClick={() => update({ mode: "disabled" })}
					title="Disabled"
					description="HTTP only - clients must not use https://"
				/>
			</div>

			{tls.mode === "dns" && (
				<div className="mt-4 p-4 rounded-lg bg-bg-hover border border-border-subtle space-y-3">
					<div className="grid grid-cols-2 gap-3">
						<Field label="DNS provider" hint="">
							<input
								type="text"
								className="input input-mono"
								placeholder="cloudflare"
								value={tls.dnsProvider}
								onChange={(e) => update({ dnsProvider: e.target.value })}
								spellCheck={false}
							/>
						</Field>
						<Field label="API token" hint="">
							<input
								type="text"
								className="input input-mono"
								placeholder="{env.CLOUDFLARE_API_TOKEN}"
								value={tls.dnsValue}
								onChange={(e) => update({ dnsValue: e.target.value })}
								spellCheck={false}
							/>
						</Field>
					</div>
					<p className="text-[11px] text-fg-dim leading-relaxed">
						Common providers: cloudflare, route53, digitalocean, gandi, hetzner,
						namecheap, gcp, azure. The provider plugin must be built into your
						Caddy binary (use{" "}
						<span className="font-mono text-fg-muted">xcaddy</span> to add it).
					</p>
				</div>
			)}

			{tls.mode === "manual" && (
				<div className="mt-4 grid grid-cols-2 gap-3">
					<Field label="Certificate file">
						<input
							type="text"
							className="input input-mono"
							placeholder="/etc/ssl/cert.pem"
							value={tls.certFile}
							onChange={(e) => update({ certFile: e.target.value })}
							spellCheck={false}
						/>
					</Field>
					<Field label="Key file">
						<input
							type="text"
							className="input input-mono"
							placeholder="/etc/ssl/key.pem"
							value={tls.keyFile}
							onChange={(e) => update({ keyFile: e.target.value })}
							spellCheck={false}
						/>
					</Field>
				</div>
			)}
		</Section>
	);
}

function TlsOption({
	checked,
	onClick,
	title,
	description,
	recommended,
}: {
	checked: boolean;
	onClick: () => void;
	title: string;
	description: string;
	recommended?: boolean;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			className={clsx(
				"w-full flex items-start gap-3 p-3 rounded-lg border text-left transition-colors",
				checked
					? "bg-accent/10 border-accent/40"
					: "bg-transparent border-border hover:bg-bg-hover hover:border-border-strong",
			)}
		>
			<span
				className={clsx(
					"flex-shrink-0 w-4 h-4 rounded-full border-2 mt-0.5 transition-colors",
					checked ? "border-accent bg-accent" : "border-border",
				)}
			>
				{checked && (
					<span className="block w-1.5 h-1.5 rounded-full bg-bg m-auto mt-[3px]" />
				)}
			</span>
			<div className="flex-1 min-w-0">
				<div className="flex items-center gap-2 mb-0.5">
					<span className="text-[13px] font-medium text-fg">{title}</span>
					{recommended && (
						<span className="text-[10px] text-accent font-medium uppercase tracking-wider">
							recommended
						</span>
					)}
				</div>
				<div className="text-[11px] text-fg-dim leading-relaxed">
					{description}
				</div>
			</div>
		</button>
	);
}

function SiteWideSection({ site }: { site: Site }) {
	const { dispatch } = useStore();
	return (
		<Section
			title={
				<span className="flex items-center gap-2">
					<ScrollText size={14} className="text-fg-muted" />
					Site-wide
				</span>
			}
		>
			<div className="space-y-3">
				<Toggle
					checked={site.encode}
					onChange={(v) =>
						dispatch({ type: "UPDATE_SITE", id: site.id, patch: { encode: v } })
					}
					label="Compression"
					hint="Encode responses with zstd or gzip when accepted by the client."
				/>
				<Toggle
					checked={site.log.enabled}
					onChange={(v) =>
						dispatch({
							type: "UPDATE_SITE",
							id: site.id,
							patch: { log: { ...site.log, enabled: v } },
						})
					}
					label="Access logs"
					hint="Log every request to a file or stdout."
				/>
				{site.log.enabled && (
					<div className="grid grid-cols-[1fr_140px] gap-2 pl-12">
						<input
							type="text"
							className="input input-mono"
							placeholder="file /var/log/caddy/access.log"
							value={site.log.output}
							onChange={(e) =>
								dispatch({
									type: "UPDATE_SITE",
									id: site.id,
									patch: { log: { ...site.log, output: e.target.value } },
								})
							}
							spellCheck={false}
						/>
						<select
							className="select"
							value={site.log.format}
							onChange={(e) =>
								dispatch({
									type: "UPDATE_SITE",
									id: site.id,
									patch: {
										log: {
											...site.log,
											format: e.target.value as "json" | "console",
										},
									},
								})
							}
						>
							<option value="json">JSON</option>
							<option value="console">Console</option>
						</select>
					</div>
				)}
			</div>
		</Section>
	);
}

function HeadersSection({ site }: { site: Site }) {
	const { dispatch } = useStore();
	const toast = useToast();

	return (
		<Section
			title="Response headers"
			description="Set, add, remove, or default headers on every response from this site."
			action={
				<button
					type="button"
					className="btn btn-sm"
					onClick={() => {
						dispatch({ type: "INSERT_SECURITY_HEADERS", siteId: site.id });
						toast("Security headers inserted", "success");
					}}
					title="Insert HSTS, X-Frame-Options, etc."
				>
					<Sparkles size={12} />
					Security preset
				</button>
			}
		>
			{site.headers.length === 0 ? (
				<button
					type="button"
					onClick={() =>
						dispatch({
							type: "UPDATE_SITE",
							id: site.id,
							patch: {
								headers: [...site.headers, { op: "set", name: "", value: "" }],
							},
						})
					}
					className="w-full p-4 rounded-lg border border-dashed border-border text-[12px] text-fg-dim hover:border-accent/50 hover:text-accent hover:bg-accent/5 transition-colors"
				>
					+ Add header rule
				</button>
			) : (
				<div className="space-y-1.5">
					{site.headers.map((r, idx) => (
						<div
							key={idx}
							className="grid grid-cols-[88px_1fr_1.4fr_32px] gap-1.5 items-center"
						>
							<select
								className="select"
								value={r.op}
								onChange={(e) => {
									const next = [...site.headers];
									next[idx] = { ...r, op: e.target.value as typeof r.op };
									dispatch({
										type: "UPDATE_SITE",
										id: site.id,
										patch: { headers: next },
									});
								}}
							>
								<option value="set">Set</option>
								<option value="+">Add</option>
								<option value="-">Delete</option>
								<option value="?">Default</option>
							</select>
							<input
								type="text"
								className="input input-mono"
								placeholder="Header-Name"
								value={r.name}
								onChange={(e) => {
									const next = [...site.headers];
									next[idx] = { ...r, name: e.target.value };
									dispatch({
										type: "UPDATE_SITE",
										id: site.id,
										patch: { headers: next },
									});
								}}
								spellCheck={false}
							/>
							<input
								type="text"
								className="input input-mono"
								placeholder={r.op === "-" ? "(not used)" : "value"}
								disabled={r.op === "-"}
								value={r.value}
								onChange={(e) => {
									const next = [...site.headers];
									next[idx] = { ...r, value: e.target.value };
									dispatch({
										type: "UPDATE_SITE",
										id: site.id,
										patch: { headers: next },
									});
								}}
								spellCheck={false}
							/>
							<button
								type="button"
								onClick={() => {
									const next = site.headers.filter((_, i) => i !== idx);
									dispatch({
										type: "UPDATE_SITE",
										id: site.id,
										patch: { headers: next },
									});
								}}
								className="btn btn-icon btn-ghost text-fg-dim hover:!text-danger"
								aria-label="Remove header"
							>
								<X size={13} />
							</button>
						</div>
					))}
					<button
						type="button"
						onClick={() =>
							dispatch({
								type: "UPDATE_SITE",
								id: site.id,
								patch: {
									headers: [
										...site.headers,
										{ op: "set", name: "", value: "" },
									],
								},
							})
						}
						className="btn btn-sm btn-ghost text-fg-muted hover:text-accent mt-2"
					>
						<Plus size={12} />
						Add rule
					</button>
				</div>
			)}
		</Section>
	);
}

function AccessControlSection({ site }: { site: Site }) {
	const { dispatch } = useStore();
	return (
		<Section
			title={
				<span className="flex items-center gap-2">
					<Lock size={14} className="text-warn" />
					Access control
				</span>
			}
		>
			<div className="space-y-4">
				<div>
					<Toggle
						checked={site.basicAuth.enabled}
						onChange={(v) =>
							dispatch({
								type: "UPDATE_SITE",
								id: site.id,
								patch: { basicAuth: { ...site.basicAuth, enabled: v } },
							})
						}
						label="Basic authentication"
						hint="Require a username and bcrypt-hashed password to access this site."
					/>
					{site.basicAuth.enabled && (
						<div className="grid grid-cols-2 gap-3 mt-3 pl-12">
							<Field label="Username">
								<input
									type="text"
									className="input input-mono"
									value={site.basicAuth.user}
									onChange={(e) =>
										dispatch({
											type: "UPDATE_SITE",
											id: site.id,
											patch: {
												basicAuth: { ...site.basicAuth, user: e.target.value },
											},
										})
									}
									spellCheck={false}
								/>
							</Field>
							<Field
								label="Password hash"
								hint={<code className="text-fg-dim">$2a$14$…</code>}
							>
								<input
									type="text"
									className="input input-mono"
									placeholder="run: caddy hash-password"
									value={site.basicAuth.hashedPassword}
									onChange={(e) =>
										dispatch({
											type: "UPDATE_SITE",
											id: site.id,
											patch: {
												basicAuth: {
													...site.basicAuth,
													hashedPassword: e.target.value,
												},
											},
										})
									}
									spellCheck={false}
								/>
							</Field>
						</div>
					)}
				</div>

				<div>
					<Toggle
						checked={site.rateLimit.enabled}
						onChange={(v) =>
							dispatch({
								type: "UPDATE_SITE",
								id: site.id,
								patch: { rateLimit: { ...site.rateLimit, enabled: v } },
							})
						}
						label={
							<span className="flex items-center gap-2">
								Rate limiting
								<span className="text-[10px] text-warn font-medium uppercase tracking-wider">
									plugin required
								</span>
							</span>
						}
						hint="Limit request rate per key. Requires the caddy-ratelimit plugin in your build."
					/>
					{site.rateLimit.enabled && (
						<div className="grid grid-cols-3 gap-3 mt-3 pl-12">
							<Field label="Key">
								<input
									type="text"
									className="input input-mono"
									value={site.rateLimit.key}
									onChange={(e) =>
										dispatch({
											type: "UPDATE_SITE",
											id: site.id,
											patch: {
												rateLimit: { ...site.rateLimit, key: e.target.value },
											},
										})
									}
									spellCheck={false}
								/>
							</Field>
							<Field label="Events">
								<input
									type="number"
									className="input input-mono"
									value={site.rateLimit.events}
									onChange={(e) =>
										dispatch({
											type: "UPDATE_SITE",
											id: site.id,
											patch: {
												rateLimit: {
													...site.rateLimit,
													events: Number(e.target.value) || 100,
												},
											},
										})
									}
								/>
							</Field>
							<Field label="Window">
								<input
									type="text"
									className="input input-mono"
									placeholder="1m"
									value={site.rateLimit.window}
									onChange={(e) =>
										dispatch({
											type: "UPDATE_SITE",
											id: site.id,
											patch: {
												rateLimit: {
													...site.rateLimit,
													window: e.target.value,
												},
											},
										})
									}
									spellCheck={false}
								/>
							</Field>
						</div>
					)}
				</div>
			</div>
		</Section>
	);
}

function RoutesSection({ site }: { site: Site }) {
	const { dispatch } = useStore();
	return (
		<Section
			title="Path routes"
			description={
				<>
					Match specific paths and forward each to a different handler. Routes
					are evaluated by <em>specificity</em>, not order. Caddy picks the most
					specific match automatically.
				</>
			}
			action={
				<button
					type="button"
					onClick={() => dispatch({ type: "ADD_HANDLE", siteId: site.id })}
					className="btn btn-sm"
				>
					<Plus size={12} />
					Add route
				</button>
			}
		>
			{site.handles.length === 0 ? (
				<div className="text-center py-8 px-4 rounded-lg border border-dashed border-border-subtle">
					<p className="text-[12px] text-fg-dim mb-3">
						No path-specific routes. Everything will go to the catch-all below.
					</p>
					<button
						type="button"
						onClick={() => dispatch({ type: "ADD_HANDLE", siteId: site.id })}
						className="btn btn-sm btn-ghost text-accent hover:!bg-accent/10"
					>
						<Plus size={12} />
						Add a route
					</button>
				</div>
			) : (
				<div className="space-y-2">
					{site.handles.map((h, idx) => (
						<RouteCard
							key={h.id}
							site={site}
							handle={h}
							isFirst={idx === 0}
							isLast={idx === site.handles.length - 1}
						/>
					))}
				</div>
			)}
		</Section>
	);
}

function RouteCard({
	site,
	handle,
	isFirst,
	isLast,
}: {
	site: Site;
	handle: Handle;
	isFirst: boolean;
	isLast: boolean;
}) {
	const { dispatch } = useStore();
	const [expanded, setExpanded] = useState(true);
	const Icon =
		HANDLER_OPTIONS.find((o) => o.value === handle.type)?.Icon || ArrowRight;

	return (
		<div className="rounded-lg border border-border bg-bg-subtle/50 overflow-hidden">
			<header className="flex items-center gap-2 px-3 py-2 border-b border-border-subtle bg-bg-subtle">
				<button
					type="button"
					className="btn btn-icon btn-xs btn-ghost"
					onClick={() => setExpanded((v) => !v)}
					aria-label={expanded ? "Collapse" : "Expand"}
				>
					<ChevronRight
						size={12}
						className={clsx("transition-transform", expanded && "rotate-90")}
					/>
				</button>

				<Icon size={13} className="text-fg-muted flex-shrink-0" />

				<input
					type="text"
					className="input input-mono h-7 text-[12px] flex-1 max-w-[280px]"
					placeholder="/api/*"
					value={handle.path}
					onChange={(e) =>
						dispatch({
							type: "UPDATE_HANDLE",
							siteId: site.id,
							handleId: handle.id,
							patch: { path: e.target.value },
						})
					}
					spellCheck={false}
				/>

				<span className="text-[11px] text-fg-dim flex-1 truncate">
					→{" "}
					{handle.config.upstreams ||
						handle.config.redirTo ||
						handle.config.root ||
						"(unconfigured)"}
				</span>

				<div className="flex items-center gap-0.5">
					<button
						type="button"
						disabled={isFirst}
						onClick={() =>
							dispatch({
								type: "MOVE_HANDLE",
								siteId: site.id,
								handleId: handle.id,
								dir: -1,
							})
						}
						className="btn btn-icon btn-xs btn-ghost"
						aria-label="Move up"
					>
						<ChevronUp size={12} />
					</button>
					<button
						type="button"
						disabled={isLast}
						onClick={() =>
							dispatch({
								type: "MOVE_HANDLE",
								siteId: site.id,
								handleId: handle.id,
								dir: 1,
							})
						}
						className="btn btn-icon btn-xs btn-ghost"
						aria-label="Move down"
					>
						<ChevronDown size={12} />
					</button>
					<button
						type="button"
						onClick={() =>
							dispatch({
								type: "DELETE_HANDLE",
								siteId: site.id,
								handleId: handle.id,
							})
						}
						className="btn btn-icon btn-xs btn-ghost text-fg-dim hover:!text-danger"
						aria-label="Remove route"
					>
						<X size={12} />
					</button>
				</div>
			</header>

			{expanded && (
				<div className="p-3 space-y-3">
					<Field label="Handler">
						<HandlerPicker
							value={handle.type}
							onChange={(t) =>
								dispatch({
									type: "UPDATE_HANDLE",
									siteId: site.id,
									handleId: handle.id,
									patch: { type: t },
								})
							}
						/>
					</Field>

					<Checkbox
						checked={handle.stripPrefix}
						onChange={(v) =>
							dispatch({
								type: "UPDATE_HANDLE",
								siteId: site.id,
								handleId: handle.id,
								patch: { stripPrefix: v },
							})
						}
						label={
							<>
								Strip path prefix before forwarding{" "}
								<span className="text-fg-dim">(uses handle_path)</span>
							</>
						}
					/>

					<HandlerConfigEditor
						type={handle.type}
						config={handle.config}
						onPatch={(patch) =>
							dispatch({
								type: "UPDATE_HANDLE_CONFIG",
								siteId: site.id,
								handleId: handle.id,
								patch,
							})
						}
					/>
				</div>
			)}
		</div>
	);
}

function CatchAllSection({ site }: { site: Site }) {
	const { dispatch } = useStore();
	return (
		<Section
			title="Catch-all"
			description="What to do for any request not matched by a path route above."
		>
			<Field label="Handler">
				<HandlerPicker
					value={site.catchAll.type}
					onChange={(t) =>
						dispatch({
							type: "UPDATE_CATCHALL",
							siteId: site.id,
							handlerType: t,
						})
					}
				/>
			</Field>
			<div className="mt-3">
				<HandlerConfigEditor
					type={site.catchAll.type}
					config={site.catchAll.config}
					onPatch={(patch) =>
						dispatch({ type: "UPDATE_CATCHALL", siteId: site.id, patch })
					}
				/>
			</div>
		</Section>
	);
}

function HandlerPicker({
	value,
	onChange,
}: {
	value: HandlerType;
	onChange: (t: HandlerType) => void;
}) {
	return (
		<div className="grid grid-cols-3 gap-1.5">
			{HANDLER_OPTIONS.map((opt) => {
				const checked = value === opt.value;
				return (
					<button
						key={opt.value}
						type="button"
						onClick={() => onChange(opt.value)}
						className={clsx(
							"flex items-start gap-2 p-2.5 rounded-md border text-left transition-colors",
							checked
								? "bg-accent/10 border-accent/50 text-fg"
								: "bg-bg-subtle border-border hover:border-border-strong text-fg-muted hover:text-fg",
						)}
					>
						<opt.Icon
							size={14}
							className={clsx(
								"mt-0.5 flex-shrink-0",
								checked ? "text-accent" : "text-fg-dim",
							)}
						/>
						<div className="flex-1 min-w-0">
							<div className="text-[12px] font-medium">{opt.label}</div>
							<div className="text-[10px] text-fg-dim mt-0.5 leading-snug">
								{opt.description}
							</div>
						</div>
					</button>
				);
			})}
		</div>
	);
}

function HandlerConfigEditor({
	type,
	config,
	onPatch,
}: {
	type: HandlerType;
	config: HandlerConfig;
	onPatch: (patch: Partial<HandlerConfig>) => void;
}) {
	if (type === "none") {
		return (
			<div className="flex items-start gap-2 p-3 rounded-md bg-warn/5 border border-warn/20 text-[11px] text-warn/90">
				<AlertCircle size={13} className="flex-shrink-0 mt-0.5" />
				<span>Requests not matched by any path route will return 404.</span>
			</div>
		);
	}

	if (type === "reverse_proxy") {
		return (
			<div className="space-y-3">
				<Field label="Upstream(s)" hint="Space-separated for load balancing">
					<input
						type="text"
						className="input input-mono"
						placeholder="10.0.0.10:8080"
						value={config.upstreams}
						onChange={(e) => onPatch({ upstreams: e.target.value })}
						spellCheck={false}
					/>
				</Field>

				<details className="rounded-md border border-border bg-bg-subtle/40 group">
					<summary className="px-3 py-2 cursor-pointer text-[12px] font-medium text-fg-muted hover:text-fg select-none flex items-center gap-2">
						<ChevronRight
							size={12}
							className="transition-transform group-open:rotate-90 text-fg-dim"
						/>
						Advanced options
					</summary>
					<div className="px-3 pb-3 pt-1 space-y-3">
						<div className="grid grid-cols-3 gap-2">
							<Field label="Load balancing">
								<select
									className="select"
									value={config.lbPolicy}
									onChange={(e) => onPatch({ lbPolicy: e.target.value })}
								>
									<option value="">round_robin (default)</option>
									<option value="least_conn">least_conn</option>
									<option value="random">random</option>
									<option value="first">first</option>
									<option value="ip_hash">ip_hash</option>
								</select>
							</Field>
							<Field label="Health check URI">
								<input
									type="text"
									className="input input-mono"
									placeholder="/health"
									value={config.healthUri}
									onChange={(e) => onPatch({ healthUri: e.target.value })}
									spellCheck={false}
								/>
							</Field>
							<Field label="Health interval">
								<input
									type="text"
									className="input input-mono"
									placeholder="10s"
									value={config.healthInterval}
									onChange={(e) => onPatch({ healthInterval: e.target.value })}
									spellCheck={false}
								/>
							</Field>
						</div>
						<Toggle
							checked={config.changeHostHeader}
							onChange={(v) => onPatch({ changeHostHeader: v })}
							label="Rewrite Host header"
							hint="Send the upstream's hostname to the backend instead of the client's."
						/>
						<Toggle
							checked={config.tlsToBackend}
							onChange={(v) => onPatch({ tlsToBackend: v })}
							label="TLS to backend"
							hint="Encrypt the connection between Caddy and the upstream."
						/>
					</div>
				</details>
			</div>
		);
	}

	if (type === "file_server") {
		return (
			<div className="space-y-3">
				<Field label="Site root" hint="Filesystem path">
					<input
						type="text"
						className="input input-mono"
						placeholder="/srv/www"
						value={config.root}
						onChange={(e) => onPatch({ root: e.target.value })}
						spellCheck={false}
					/>
				</Field>
				<Field
					label="SPA fallback"
					hint={
						<>
							e.g. <code className="text-fg-dim">{`{path} /index.html`}</code>
						</>
					}
				>
					<input
						type="text"
						className="input input-mono"
						placeholder="{path} /index.html"
						value={config.tryFiles}
						onChange={(e) => onPatch({ tryFiles: e.target.value })}
						spellCheck={false}
					/>
				</Field>
				<Toggle
					checked={config.browse}
					onChange={(v) => onPatch({ browse: v })}
					label="Directory listing"
					hint="Show contents of directories without an index file."
				/>
			</div>
		);
	}

	if (type === "redir") {
		return (
			<div className="space-y-3">
				<Field
					label="Redirect to"
					hint={
						<>
							Use <code className="text-fg-dim">{`{uri}`}</code> to preserve the
							path
						</>
					}
				>
					<input
						type="text"
						className="input input-mono"
						placeholder="https://example.com{uri}"
						value={config.redirTo}
						onChange={(e) => onPatch({ redirTo: e.target.value })}
						spellCheck={false}
					/>
				</Field>
				<Field label="Status code">
					<select
						className="select"
						value={config.redirCode}
						onChange={(e) =>
							onPatch({
								redirCode: e.target.value as HandlerConfig["redirCode"],
							})
						}
					>
						<option value="301">301 Permanent</option>
						<option value="302">302 Temporary</option>
						<option value="307">307 Temporary (preserve method)</option>
						<option value="308">308 Permanent (preserve method)</option>
					</select>
				</Field>
			</div>
		);
	}

	if (type === "respond") {
		return (
			<div className="space-y-3">
				<Field label="Response body">
					<textarea
						className="textarea"
						placeholder="OK"
						value={config.respondBody}
						onChange={(e) => onPatch({ respondBody: e.target.value })}
						spellCheck={false}
					/>
				</Field>
				<Field label="Status code">
					<input
						type="text"
						className="input input-mono"
						value={config.respondStatus}
						onChange={(e) => onPatch({ respondStatus: e.target.value })}
						spellCheck={false}
					/>
				</Field>
			</div>
		);
	}

	if (type === "php_fastcgi") {
		return (
			<div className="space-y-3">
				<Field label="PHP-FPM address">
					<input
						type="text"
						className="input input-mono"
						placeholder="localhost:9000"
						value={config.upstreams}
						onChange={(e) => onPatch({ upstreams: e.target.value })}
						spellCheck={false}
					/>
				</Field>
				<Field label="Document root">
					<input
						type="text"
						className="input input-mono"
						placeholder="/srv/public"
						value={config.root}
						onChange={(e) => onPatch({ root: e.target.value })}
						spellCheck={false}
					/>
				</Field>
			</div>
		);
	}

	return null;
}

function RawDirectivesSection({ site }: { site: Site }) {
	const { dispatch } = useStore();
	return (
		<Section
			title="Raw directives"
			description={
				<>
					Anything you type here is appended verbatim into the site block.
					Escape hatch for directives the UI doesn&apos;t cover, like{" "}
					<code className="text-fg-muted">request_body</code> or{" "}
					<code className="text-fg-muted">map</code>.
				</>
			}
		>
			<textarea
				className="textarea min-h-[100px]"
				placeholder={`request_body {\n\tmax_size 10MB\n}`}
				value={site.extraDirectives}
				onChange={(e) =>
					dispatch({
						type: "UPDATE_SITE",
						id: site.id,
						patch: { extraDirectives: e.target.value },
					})
				}
				spellCheck={false}
			/>
		</Section>
	);
}
