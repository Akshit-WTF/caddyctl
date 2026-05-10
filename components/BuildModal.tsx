"use client";

import { useMemo, useState } from "react";
import { Hammer, Copy, Check } from "lucide-react";
import clsx from "clsx";
import { useStore } from "@/lib/store";
import { useToast } from "./Toast";
import { Modal } from "./Modal";

export function BuildModal({
	open,
	onClose,
}: {
	open: boolean;
	onClose: () => void;
}) {
	const { state } = useStore();

	// Detect plugins implied by the user's current config
	const plugins = useMemo(() => detectPlugins(state), [state]);

	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Build Caddy with xcaddy"
			icon={<Hammer size={16} className="text-fg-muted" />}
			size="lg"
			footer={
				<button type="button" className="btn btn-primary" onClick={onClose}>
					Done
				</button>
			}
		>
			<div className="space-y-5 text-[13px] text-fg leading-relaxed">
				<p className="text-fg-muted">
					Caddy&apos;s standard distribution doesn&apos;t include DNS provider
					plugins or other third-party modules. Use{" "}
					<a
						href="https://github.com/caddyserver/xcaddy"
						target="_blank"
						rel="noreferrer noopener"
						className="text-accent hover:underline"
					>
						xcaddy
					</a>{" "}
					to compile a Caddy binary with the plugins your config needs.
				</p>

				{plugins.length > 0 && (
					<div className="rounded-md border border-accent/30 bg-accent/5 p-3">
						<div className="text-[11px] font-medium text-accent uppercase tracking-wider mb-2">
							Detected from your config
						</div>
						<ul className="space-y-1 text-[12px] font-mono text-fg">
							{plugins.map((p) => (
								<li key={p.module}>
									<span className="text-fg-dim">·</span> {p.module}{" "}
									<span className="text-fg-dim text-[11px] font-sans">
										— {p.reason}
									</span>
								</li>
							))}
						</ul>
					</div>
				)}

				<Step number={1} title="Install Go (1.21+)">
					<CodeBlock
						id="install-go-linux"
						label="Linux / macOS"
						code={`# Linux (x86_64)
wget https://go.dev/dl/go1.23.4.linux-amd64.tar.gz
sudo rm -rf /usr/local/go
sudo tar -C /usr/local -xzf go1.23.4.linux-amd64.tar.gz
echo 'export PATH=$PATH:/usr/local/go/bin' | sudo tee /etc/profile.d/go.sh
source /etc/profile.d/go.sh

# macOS
brew install go

go version`}
					/>
				</Step>

				<Step number={2} title="Install xcaddy">
					<CodeBlock
						id="install-xcaddy"
						label="Linux / macOS"
						code={`# Easiest: install via Go
go install github.com/caddyserver/xcaddy/cmd/xcaddy@latest

# Make sure ~/go/bin is on your PATH
echo 'export PATH=$PATH:$(go env GOPATH)/bin' >> ~/.bashrc
source ~/.bashrc

xcaddy version`}
					/>
					<p className="text-[12px] text-fg-muted mt-2">
						On Debian / Ubuntu you can also install via the official apt repo —
						see{" "}
						<a
							href="https://github.com/caddyserver/xcaddy"
							target="_blank"
							rel="noreferrer noopener"
							className="text-accent hover:underline"
						>
							xcaddy README
						</a>
						.
					</p>
				</Step>

				<Step number={3} title="Build a custom Caddy">
					<CodeBlock
						id="xcaddy-build"
						label="With your detected plugins"
						code={buildCommand(plugins)}
					/>
					<p className="text-[12px] text-fg-muted mt-2">
						This produces a <code className="font-mono text-fg">caddy</code>{" "}
						binary in the current directory. Run{" "}
						<code className="font-mono text-fg">./caddy version</code> to verify
						the modules are baked in.
					</p>
				</Step>

				<Step number={4} title="Install the binary">
					<CodeBlock
						id="install-binary"
						code={`sudo mv caddy /usr/bin/caddy
sudo chown root:root /usr/bin/caddy
sudo chmod 755 /usr/bin/caddy

# Allow binding to ports 80/443 without root
sudo setcap cap_net_bind_service=+ep /usr/bin/caddy

caddy version`}
					/>
				</Step>

				<Step number={5} title="Create the caddy user and directories">
					<CodeBlock
						id="caddy-user"
						code={`sudo groupadd --system caddy
sudo useradd --system \\
  --gid caddy \\
  --create-home \\
  --home-dir /var/lib/caddy \\
  --shell /usr/sbin/nologin \\
  --comment "Caddy web server" \\
  caddy

sudo mkdir -p /etc/caddy /var/log/caddy
sudo chown -R caddy:caddy /var/lib/caddy /var/log/caddy`}
					/>
				</Step>

				<Step number={6} title="Set up the systemd service">
					<CodeBlock
						id="systemd"
						label="/etc/systemd/system/caddy.service"
						code={`[Unit]
Description=Caddy
Documentation=https://caddyserver.com/docs/
After=network.target network-online.target
Requires=network-online.target

[Service]
Type=notify
User=caddy
Group=caddy
ExecStart=/usr/bin/caddy run --environ --config /etc/caddy/Caddyfile
ExecReload=/usr/bin/caddy reload --config /etc/caddy/Caddyfile --force
TimeoutStopSec=5s
LimitNOFILE=1048576
LimitNPROC=512
PrivateTmp=true
ProtectSystem=full
AmbientCapabilities=CAP_NET_BIND_SERVICE

# If using DNS-01, load secrets from this file
EnvironmentFile=-/etc/caddy/.env

[Install]
WantedBy=multi-user.target`}
					/>
					<p className="text-[12px] text-fg-muted mt-2">
						Save your Caddyfile (export it from this UI) to{" "}
						<code className="font-mono text-fg">/etc/caddy/Caddyfile</code>,
						then:
					</p>
					<CodeBlock
						id="enable-service"
						code={`sudo systemctl daemon-reload
sudo systemctl enable --now caddy
sudo systemctl status caddy`}
					/>
				</Step>

				{plugins.some((p) => p.module.includes("caddy-dns/")) && (
					<Step number={7} title="DNS provider secrets">
						<p className="text-[12px] text-fg-muted mb-2">
							Your config references{" "}
							<code className="font-mono text-fg">{`{env.X}`}</code>{" "}
							placeholders. Store the actual secrets in{" "}
							<code className="font-mono text-fg">/etc/caddy/.env</code>{" "}
							(referenced by the systemd unit above):
						</p>
						<CodeBlock
							id="env-file"
							label="/etc/caddy/.env"
							code={`CLOUDFLARE_API_TOKEN=your_actual_token_here`}
						/>
						<CodeBlock
							id="env-perms"
							code={`sudo chmod 600 /etc/caddy/.env
sudo chown caddy:caddy /etc/caddy/.env`}
						/>
						<p className="text-[12px] text-fg-muted mt-2">
							For Cloudflare, create the API token at{" "}
							<a
								href="https://dash.cloudflare.com/profile/api-tokens"
								target="_blank"
								rel="noreferrer noopener"
								className="text-accent hover:underline"
							>
								dash.cloudflare.com
							</a>{" "}
							with permissions{" "}
							<code className="font-mono text-fg">Zone:Read</code> and{" "}
							<code className="font-mono text-fg">DNS:Edit</code> for the zones
							you manage.
						</p>
					</Step>
				)}
			</div>
		</Modal>
	);
}

function Step({
	number,
	title,
	children,
}: {
	number: number;
	title: string;
	children: React.ReactNode;
}) {
	return (
		<section>
			<header className="flex items-baseline gap-3 mb-2.5">
				<span className="font-mono text-[11px] text-fg-dim w-5 text-right">
					{String(number).padStart(2, "0")}
				</span>
				<h3 className="text-[13px] font-semibold text-fg tracking-tight">
					{title}
				</h3>
			</header>
			<div className="ml-8">{children}</div>
		</section>
	);
}

function CodeBlock({
	id,
	label,
	code,
}: {
	id: string;
	label?: string;
	code: string;
}) {
	const toast = useToast();
	const [copied, setCopied] = useState(false);

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(code);
			setCopied(true);
			toast("Copied", "success");
			setTimeout(() => setCopied(false), 1500);
		} catch {
			toast("Clipboard unavailable", "error");
		}
	};

	return (
		<div className="rounded-md border border-border bg-bg-subtle overflow-hidden">
			<header className="flex items-center justify-between h-8 px-3 border-b border-border-subtle bg-bg-panel">
				<span className="text-[10px] font-mono text-fg-dim uppercase tracking-wider">
					{label || "shell"}
				</span>
				<button
					type="button"
					onClick={copy}
					className={clsx(
						"inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded",
						"text-fg-muted hover:text-fg hover:bg-bg-hover",
					)}
				>
					{copied ? (
						<Check size={11} className="text-accent" />
					) : (
						<Copy size={11} />
					)}
					{copied ? "Copied" : "Copy"}
				</button>
			</header>
			<pre
				id={id}
				className="px-3 py-2.5 text-[12px] font-mono text-fg leading-relaxed overflow-x-auto"
			>
				{code}
			</pre>
		</div>
	);
}

interface Plugin {
	module: string;
	reason: string;
}

function detectPlugins(state: ReturnType<typeof useStore>["state"]): Plugin[] {
	const plugins = new Map<string, string>();

	// DNS providers (per-site or global)
	const knownDnsProviders = new Set([
		"cloudflare",
		"route53",
		"digitalocean",
		"gandi",
		"hetzner",
		"namecheap",
		"gcp",
		"azure",
		"duckdns",
		"linode",
		"vultr",
		"ovh",
		"dnspod",
		"alidns",
		"tencentcloud",
		"netlify",
		"dnsimple",
	]);

	const collectDns = (provider: string, reason: string) => {
		const p = provider.trim().toLowerCase();
		if (!p) return;
		if (knownDnsProviders.has(p)) {
			plugins.set(`github.com/caddy-dns/${p}`, reason);
		} else if (p) {
			plugins.set(
				`github.com/caddy-dns/${p}`,
				`${reason} (verify the module path)`,
			);
		}
	};

	if (state.globals.acmeDnsProvider) {
		collectDns(state.globals.acmeDnsProvider, "Global ACME DNS-01 challenge");
	}
	for (const s of state.sites) {
		if (s.tls.mode === "dns" && s.tls.dnsProvider) {
			collectDns(s.tls.dnsProvider, `TLS DNS challenge for ${s.addresses[0]}`);
		}
		if (s.rateLimit.enabled) {
			plugins.set("github.com/mholt/caddy-ratelimit", "rate_limit directive");
		}
	}

	return Array.from(plugins.entries()).map(([module, reason]) => ({
		module,
		reason,
	}));
}

function buildCommand(plugins: Plugin[]): string {
	if (plugins.length === 0) {
		return `# Vanilla build (no plugins required from your current config)
xcaddy build

# Add plugins by listing them with --with flags, e.g.
# xcaddy build \\
#   --with github.com/caddy-dns/cloudflare \\
#   --with github.com/mholt/caddy-ratelimit`;
	}
	const lines = ["xcaddy build \\"];
	plugins.forEach((p, i) => {
		const isLast = i === plugins.length - 1;
		lines.push(`  --with ${p.module}${isLast ? "" : " \\"}`);
	});
	return lines.join("\n");
}
