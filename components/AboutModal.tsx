"use client";

import type React from "react";
import { Info, Bug, ExternalLink, Heart } from "lucide-react";

function GithubIcon({
	size = 16,
	className,
}: {
	size?: number;
	className?: string;
}) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="currentColor"
			className={className}
			aria-hidden="true"
		>
			<path d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.009-.868-.013-1.703-2.782.604-3.369-1.341-3.369-1.341-.454-1.154-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0 1 12 6.836a9.59 9.59 0 0 1 2.504.337c1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.163 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
		</svg>
	);
}
import { Modal } from "./Modal";

export function AboutModal({
	open,
	onClose,
}: {
	open: boolean;
	onClose: () => void;
}) {
	return (
		<Modal
			open={open}
			onClose={onClose}
			title="About caddyctl"
			icon={<Info size={16} className="text-fg-muted" />}
			footer={
				<button type="button" className="btn btn-primary" onClick={onClose}>
					Close
				</button>
			}
		>
			<div className="space-y-5 text-[13px] leading-relaxed">
				<p className="text-fg">
					A visual editor for{" "}
					<a
						href="https://caddyserver.com"
						target="_blank"
						rel="noreferrer noopener"
						className="text-accent hover:underline"
					>
						Caddy server
					</a>{" "}
					configurations. Build and manage Caddyfiles with a clean UI — proxies,
					TLS, headers, path routes, and access control.
				</p>

				{/* Disclaimer */}
				<div className="rounded-md border border-warn/30 bg-warn/5 p-3.5">
					<div className="flex items-start gap-2">
						<span className="text-warn font-medium text-[11px] uppercase tracking-wider mt-0.5 flex-shrink-0">
							Disclaimer
						</span>
					</div>
					<p className="text-fg-muted text-[12px] mt-2 leading-relaxed">
						caddyctl is an{" "}
						<strong className="text-fg">independent, unofficial</strong> tool
						and is not affiliated with, endorsed by, or sponsored by the Caddy
						project or Stack Holdings. &ldquo;Caddy&rdquo; is a trademark of its
						respective owners. This tool exists purely to make authoring
						Caddyfiles a little easier.
					</p>
					<p className="text-fg-muted text-[12px] mt-2 leading-relaxed">
						All configuration is stored locally in your browser&apos;s
						localStorage. Nothing is sent to any server.
					</p>
				</div>

				{/* Links */}
				<div className="space-y-2">
					<LinkRow
						href="https://github.com/caddyserver/caddy"
						icon={GithubIcon}
						label="Caddy on GitHub"
						sub="The Caddy web server source code, issues, and releases"
					/>
					<LinkRow
						href="https://caddyserver.com/docs/"
						icon={ExternalLink}
						label="Caddy documentation"
						sub="Official directive reference, tutorials, and guides"
					/>
					<LinkRow
						href="https://github.com/akshit-wtf/caddyctl"
						icon={GithubIcon}
						label="caddyctl on GitHub"
						sub="Source for this tool. Star, fork, and PRs welcome — see the contributing guide"
					/>
					<LinkRow
						href="https://github.com/akshit-wtf/caddyctl/issues/new"
						icon={Bug}
						label="Report an issue"
						sub="Found a bug or have a feature request? Open an issue"
					/>
				</div>

				<div className="pt-2 border-t border-border-subtle text-[12px] text-fg-dim flex items-center gap-1.5">
					Built with <Heart size={11} className="text-danger inline" /> by{" "}
					<a
						href="https://akshit.me"
						target="_blank"
						rel="noreferrer noopener"
						className="text-fg-muted hover:text-accent transition-colors"
					>
						Akshit Kumar
					</a>
					<span className="text-fg-dim">·</span>
					<span>MIT licensed</span>
				</div>
			</div>
		</Modal>
	);
}

function LinkRow({
	href,
	icon: Icon,
	label,
	sub,
}: {
	href: string;
	icon: React.ComponentType<{ size?: number; className?: string }>;
	label: string;
	sub: string;
}) {
	return (
		<a
			href={href}
			target="_blank"
			rel="noreferrer noopener"
			className="flex items-center gap-3 p-3 rounded-md border border-border bg-bg-subtle hover:bg-bg-hover hover:border-border-strong transition-colors group"
		>
			<Icon size={15} className="text-fg-muted flex-shrink-0" />
			<div className="flex-1 min-w-0">
				<div className="text-[13px] font-medium text-fg flex items-center gap-1.5">
					{label}
					<ExternalLink
						size={11}
						className="text-fg-dim group-hover:text-fg-muted transition-colors"
					/>
				</div>
				<div className="text-[11px] text-fg-dim mt-0.5">{sub}</div>
			</div>
		</a>
	);
}
