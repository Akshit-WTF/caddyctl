"use client";

import { useState } from "react";
import {
	Plus,
	Search,
	Globe,
	ArrowRight,
	FolderOpen,
	Repeat,
	MessageSquare,
	Code,
	Power,
	Lock,
	ShieldCheck,
	Inbox,
} from "lucide-react";
import clsx from "clsx";
import { useStore } from "@/lib/store";
import type { Site, HandlerType } from "@/lib/types";

const handlerIcon: Record<HandlerType, typeof Globe> = {
	reverse_proxy: ArrowRight,
	file_server: FolderOpen,
	redir: Repeat,
	respond: MessageSquare,
	php_fastcgi: Code,
	none: Power,
};

const handlerLabel: Record<HandlerType, string> = {
	reverse_proxy: "proxy",
	file_server: "static",
	redir: "redirect",
	respond: "static response",
	php_fastcgi: "php",
	none: "no fallthrough",
};

export function Sidebar() {
	const { state, dispatch } = useStore();
	const [filter, setFilter] = useState("");

	const sites = state.sites.filter(
		(s) =>
			!filter ||
			s.addresses.some((a) => a.toLowerCase().includes(filter.toLowerCase())),
	);

	return (
		<aside className="flex flex-col h-full border-r border-border bg-bg-subtle/30">
			<div className="px-3 py-3 border-b border-border-subtle flex items-center gap-2">
				<h2 className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle flex-1">
					Sites
				</h2>
				<span className="text-[11px] text-fg-dim font-mono">
					{state.sites.length}
				</span>
				<button
					type="button"
					onClick={() => dispatch({ type: "ADD_SITE" })}
					className="btn btn-icon btn-ghost text-fg-muted hover:text-accent"
					title="Add new site (⌘N)"
					aria-label="Add new site"
				>
					<Plus size={15} />
				</button>
			</div>

			<div className="px-3 py-2 border-b border-border-subtle">
				<div className="relative">
					<Search
						size={13}
						className="absolute left-2.5 top-1/2 -translate-y-1/2 text-fg-dim"
					/>
					<input
						type="search"
						value={filter}
						onChange={(e) => setFilter(e.target.value)}
						placeholder="Filter sites…"
						className="input h-8 pl-8 text-[12px]"
					/>
				</div>
			</div>

			<div className="flex-1 overflow-y-auto">
				{state.sites.length === 0 ? (
					<EmptyState onAdd={() => dispatch({ type: "ADD_SITE" })} />
				) : sites.length === 0 ? (
					<div className="px-4 py-8 text-center text-[12px] text-fg-dim">
						No sites match &ldquo;{filter}&rdquo;
					</div>
				) : (
					<ul className="py-1">
						{sites.map((s) => (
							<SiteRow
								key={s.id}
								site={s}
								active={state.selectedId === s.id}
								onSelect={() => dispatch({ type: "SELECT_SITE", id: s.id })}
							/>
						))}
					</ul>
				)}
			</div>
		</aside>
	);
}

function SiteRow({
	site,
	active,
	onSelect,
}: {
	site: Site;
	active: boolean;
	onSelect: () => void;
}) {
	const Icon = handlerIcon[site.catchAll.type];
	const primary = site.addresses[0] || "(unset)";
	const otherCount = site.addresses.length - 1;

	return (
		<li>
			<button
				type="button"
				onClick={onSelect}
				className={clsx(
					"w-full text-left px-3 py-2.5 group relative transition-colors",
					"border-l-2 border-transparent",
					active ? "bg-bg-hover border-l-accent" : "hover:bg-bg-hover/50",
				)}
			>
				<div className="flex items-center gap-2 mb-1">
					{!site.enabled && (
						<span title="Disabled" className="flex-shrink-0">
							<Power size={11} className="text-fg-dim" />
						</span>
					)}
					<span
						className={clsx(
							"text-[13px] font-medium truncate flex-1",
							active ? "text-fg" : "text-fg-muted group-hover:text-fg",
							!site.enabled && "line-through opacity-60",
						)}
					>
						{primary}
						{otherCount > 0 && (
							<span className="ml-1 text-[10px] text-fg-dim font-normal">
								+{otherCount}
							</span>
						)}
					</span>
				</div>

				<div className="flex items-center gap-2 text-[10px] text-fg-dim">
					<span className="flex items-center gap-1">
						<Icon size={10} />
						<span>{handlerLabel[site.catchAll.type]}</span>
					</span>

					{site.handles.length > 0 && (
						<>
							<span className="text-border">·</span>
							<span className="font-mono">
								{site.handles.length}{" "}
								{site.handles.length === 1 ? "route" : "routes"}
							</span>
						</>
					)}

					{site.tls.mode === "dns" && (
						<>
							<span className="text-border">·</span>
							<ShieldCheck size={10} className="text-info" />
						</>
					)}

					{site.basicAuth.enabled && (
						<>
							<span className="text-border">·</span>
							<Lock size={10} className="text-warn" />
						</>
					)}
				</div>
			</button>
		</li>
	);
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
	return (
		<div className="flex flex-col items-center justify-center text-center px-6 py-12">
			<div className="w-12 h-12 rounded-lg bg-bg-hover border border-border-subtle flex items-center justify-center mb-3">
				<Inbox size={20} className="text-fg-dim" />
			</div>
			<div className="text-[13px] font-medium text-fg-muted mb-1">
				No sites yet
			</div>
			<div className="text-[11px] text-fg-dim mb-4 leading-relaxed">
				Each site is a domain or address
				<br />
				Caddy will serve.
			</div>
			<button type="button" onClick={onAdd} className="btn btn-primary btn-sm">
				<Plus size={13} />
				Add your first site
			</button>
		</div>
	);
}
