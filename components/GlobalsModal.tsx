"use client";

import { Settings } from "lucide-react";
import { useStore } from "@/lib/store";
import { useToast } from "./Toast";
import { Modal } from "./Modal";
import { Field, Toggle } from "./Form";

export function GlobalsModal({
	open,
	onClose,
}: {
	open: boolean;
	onClose: () => void;
}) {
	const { state, dispatch } = useStore();
	const toast = useToast();
	const g = state.globals;

	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Global options"
			icon={<Settings size={16} className="text-fg-muted" />}
			footer={
				<>
					<button type="button" className="btn btn-ghost" onClick={onClose}>
						Cancel
					</button>
					<button
						type="button"
						className="btn btn-primary"
						onClick={() => {
							toast("Global options saved", "success");
							onClose();
						}}
					>
						Done
					</button>
				</>
			}
		>
			<p className="text-[12px] text-fg-muted mb-5 leading-relaxed">
				Settings that apply to the entire Caddy instance, not a single site.
				Rendered at the top of the Caddyfile.
			</p>

			<div className="space-y-5">
				<div className="space-y-3">
					<Toggle
						checked={g.adminOff}
						onChange={(v) =>
							dispatch({ type: "UPDATE_GLOBALS", patch: { adminOff: v } })
						}
						label="Disable admin API"
						hint="Turns off the localhost:2019 control endpoint. With this set, you cannot live-reload via API — only via systemctl reload or restart."
					/>
					<Toggle
						checked={g.debug}
						onChange={(v) =>
							dispatch({ type: "UPDATE_GLOBALS", patch: { debug: v } })
						}
						label="Debug logging"
						hint="Verbose logs. Useful when troubleshooting; noisy in production."
					/>
				</div>

				<Field
					label="ACME contact email"
					hint="Used for Let's Encrypt account registration & expiry notifications"
				>
					<input
						type="email"
						className="input input-mono"
						placeholder="admin@example.com"
						value={g.email}
						onChange={(e) =>
							dispatch({
								type: "UPDATE_GLOBALS",
								patch: { email: e.target.value },
							})
						}
						spellCheck={false}
					/>
				</Field>

				<div className="p-4 rounded-lg bg-bg-subtle border border-border-subtle">
					<h4 className="text-[12px] font-semibold text-fg mb-1">
						Global DNS-01 challenge
					</h4>
					<p className="text-[11px] text-fg-dim mb-3 leading-relaxed">
						Apply DNS-based ACME validation to <em>all</em> sites at once
						instead of configuring it per-site. Required for wildcard certs.
					</p>
					<div className="grid grid-cols-2 gap-3">
						<Field label="Provider">
							<input
								type="text"
								className="input input-mono"
								placeholder="cloudflare"
								value={g.acmeDnsProvider}
								onChange={(e) =>
									dispatch({
										type: "UPDATE_GLOBALS",
										patch: { acmeDnsProvider: e.target.value },
									})
								}
								spellCheck={false}
							/>
						</Field>
						<Field label="Token / value">
							<input
								type="text"
								className="input input-mono"
								placeholder="{env.CLOUDFLARE_API_TOKEN}"
								value={g.acmeDnsValue}
								onChange={(e) =>
									dispatch({
										type: "UPDATE_GLOBALS",
										patch: { acmeDnsValue: e.target.value },
									})
								}
								spellCheck={false}
							/>
						</Field>
					</div>
				</div>

				<Field
					label="Extra global directives"
					hint="Inserted as-is into the global block"
				>
					<textarea
						className="textarea min-h-[100px]"
						placeholder={`servers {\n\ttrusted_proxies static private_ranges\n}`}
						value={g.extraGlobals}
						onChange={(e) =>
							dispatch({
								type: "UPDATE_GLOBALS",
								patch: { extraGlobals: e.target.value },
							})
						}
						spellCheck={false}
					/>
				</Field>
			</div>
		</Modal>
	);
}
