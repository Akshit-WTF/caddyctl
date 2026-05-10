import type { AppState, HandlerConfig, HandlerType, Site, KV } from "./types";

function quoteIfNeeded(s: string): string {
	if (s == null) return '""';
	s = String(s);
	if (s === "") return '""';
	if (/^[A-Za-z0-9_./:@\-+={}\[\]\$]+$/.test(s)) return s;
	return '"' + s.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
}

function writeHandlerBody(
	lines: string[],
	type: HandlerType,
	c: HandlerConfig,
	ind: string,
) {
	switch (type) {
		case "reverse_proxy": {
			const ups = (c.upstreams || "").split(/\s+/).filter(Boolean);
			if (!ups.length) {
				lines.push(`${ind}# reverse_proxy: no upstream configured`);
				return;
			}
			const inline =
				ups.length === 1 &&
				!c.lbPolicy &&
				!c.healthUri &&
				!c.changeHostHeader &&
				!c.tlsToBackend &&
				c.headersUp.length === 0 &&
				c.headersDown.length === 0;
			if (inline) {
				lines.push(`${ind}reverse_proxy ${ups[0]}`);
				return;
			}
			lines.push(`${ind}reverse_proxy ${ups.join(" ")} {`);
			if (c.lbPolicy) lines.push(`${ind}\tlb_policy ${c.lbPolicy}`);
			if (c.healthUri) lines.push(`${ind}\thealth_uri ${c.healthUri}`);
			if (c.healthInterval)
				lines.push(`${ind}\thealth_interval ${c.healthInterval}`);
			if (c.changeHostHeader)
				lines.push(`${ind}\theader_up Host {upstream_hostport}`);
			if (c.tlsToBackend) {
				lines.push(`${ind}\ttransport http {`);
				lines.push(`${ind}\t\ttls`);
				lines.push(`${ind}\t}`);
			}
			for (const r of c.headersUp) {
				if (r.name?.trim()) {
					lines.push(
						`${ind}\theader_up ${r.name.trim()} ${quoteIfNeeded(r.value || "")}`,
					);
				}
			}
			for (const r of c.headersDown) {
				if (r.name?.trim()) {
					lines.push(
						`${ind}\theader_down ${r.name.trim()} ${quoteIfNeeded(r.value || "")}`,
					);
				}
			}
			lines.push(`${ind}}`);
			return;
		}
		case "file_server": {
			if (c.root?.trim()) lines.push(`${ind}root * ${c.root.trim()}`);
			if (c.tryFiles?.trim())
				lines.push(`${ind}try_files ${c.tryFiles.trim()}`);
			lines.push(`${ind}file_server${c.browse ? " browse" : ""}`);
			return;
		}
		case "redir": {
			const code = c.redirCode || "301";
			const codeWord =
				code === "301" ? "permanent" : code === "302" ? "temporary" : code;
			lines.push(
				`${ind}redir ${c.redirTo || "https://example.com{uri}"} ${codeWord}`,
			);
			return;
		}
		case "respond": {
			const status = c.respondStatus || "200";
			lines.push(
				`${ind}respond ${quoteIfNeeded(c.respondBody || "")} ${status}`,
			);
			return;
		}
		case "php_fastcgi": {
			if (c.root?.trim()) lines.push(`${ind}root * ${c.root.trim()}`);
			lines.push(`${ind}php_fastcgi ${c.upstreams || "localhost:9000"}`);
			lines.push(`${ind}file_server`);
			return;
		}
		case "none":
			return;
	}
}

function writeSite(lines: string[], s: Site): void {
	if (!s.enabled) {
		lines.push(`# ${s.addresses.join(", ")} (disabled)`);
		lines.push("");
		return;
	}
	const addr = s.addresses
		.filter((a) => a && a.trim())
		.map((a) => a.trim())
		.join(", ");
	if (!addr) return;

	lines.push(`${addr} {`);

	// TLS
	const tls = s.tls;
	if (tls.mode === "dns" && tls.dnsProvider) {
		lines.push("\ttls {");
		const v = (tls.dnsValue || "").trim();
		lines.push(
			v ? `\t\tdns ${tls.dnsProvider} ${v}` : `\t\tdns ${tls.dnsProvider}`,
		);
		lines.push("\t}");
	} else if (tls.mode === "internal") {
		lines.push("\ttls internal");
	} else if (tls.mode === "on_demand") {
		lines.push("\ttls {");
		lines.push("\t\ton_demand");
		lines.push("\t}");
	} else if (tls.mode === "manual" && tls.certFile && tls.keyFile) {
		lines.push(`\ttls ${tls.certFile} ${tls.keyFile}`);
	} else if (tls.mode === "disabled") {
		lines.push("\t# TLS disabled, clients must use http://");
	}

	if (s.encode) lines.push("\tencode zstd gzip");

	if (s.log.enabled) {
		lines.push("\tlog {");
		if (s.log.output?.trim()) lines.push(`\t\toutput ${s.log.output.trim()}`);
		if (s.log.format) lines.push(`\t\tformat ${s.log.format}`);
		lines.push("\t}");
	}

	if (s.headers.length) {
		const valid = s.headers.filter((r) => r.name?.trim());
		if (valid.length) {
			lines.push("\theader {");
			for (const r of valid) {
				const op = r.op || "set";
				const name = r.name.trim();
				const val = (r.value || "").trim();
				let line = "";
				if (op === "-") line = `\t\t-${name}`;
				else if (op === "?") line = `\t\t?${name} ${quoteIfNeeded(val)}`;
				else if (op === "+") line = `\t\t+${name} ${quoteIfNeeded(val)}`;
				else line = `\t\t${name} ${quoteIfNeeded(val)}`;
				lines.push(line.trimEnd());
			}
			lines.push("\t}");
		}
	}

	if (s.basicAuth.enabled && s.basicAuth.user && s.basicAuth.hashedPassword) {
		lines.push("\tbasic_auth {");
		lines.push(`\t\t${s.basicAuth.user} ${s.basicAuth.hashedPassword}`);
		lines.push("\t}");
	}

	if (s.rateLimit.enabled) {
		lines.push("\t# rate_limit requires the caddy-ratelimit plugin");
		lines.push("\trate_limit {");
		lines.push("\t\tzone default {");
		lines.push(`\t\t\tkey ${s.rateLimit.key || "{client_ip}"}`);
		lines.push(`\t\t\tevents ${s.rateLimit.events}`);
		lines.push(`\t\t\twindow ${s.rateLimit.window}`);
		lines.push("\t\t}");
		lines.push("\t}");
	}

	for (const ha of s.handles) {
		const path = (ha.path || "").trim();
		if (!path) continue;
		const opener = ha.stripPrefix
			? `\thandle_path ${path} {`
			: `\thandle ${path} {`;
		lines.push(opener);
		writeHandlerBody(lines, ha.type, ha.config, "\t\t");
		lines.push("\t}");
	}

	const c = s.catchAll;
	if (c.type !== "none") {
		const wrapped = s.handles.length > 0;
		const ind = wrapped ? "\t\t" : "\t";
		if (wrapped) lines.push("\thandle {");
		writeHandlerBody(lines, c.type, c.config, ind);
		if (wrapped) lines.push("\t}");
	}

	if (s.extraDirectives?.trim()) {
		for (const ln of s.extraDirectives.split("\n")) {
			if (ln.trim()) lines.push("\t" + ln.replace(/^\t+/, ""));
		}
	}

	lines.push("}");
	lines.push("");
}

export function generate(state: AppState): string {
	const lines: string[] = [];
	const g = state.globals;

	const globalLines: string[] = [];
	if (g.adminOff) globalLines.push("\tadmin off");
	if (g.debug) globalLines.push("\tdebug");
	if (g.email?.trim()) globalLines.push(`\temail ${g.email.trim()}`);
	if (g.acmeDnsProvider?.trim()) {
		const v = (g.acmeDnsValue || "").trim();
		globalLines.push(
			v
				? `\tacme_dns ${g.acmeDnsProvider.trim()} ${v}`
				: `\tacme_dns ${g.acmeDnsProvider.trim()}`,
		);
	}
	if (g.extraGlobals?.trim()) {
		for (const ln of g.extraGlobals.split("\n")) {
			if (ln.trim()) globalLines.push("\t" + ln.replace(/^\t+/, ""));
		}
	}
	if (globalLines.length) {
		lines.push("{");
		lines.push(...globalLines);
		lines.push("}");
		lines.push("");
	}

	for (const s of state.sites) writeSite(lines, s);

	return (
		lines
			.join("\n")
			.replace(/\n{3,}/g, "\n\n")
			.trimEnd() + "\n"
	);
}

// Validation
export interface ValidationResult {
	errors: string[];
	warnings: string[];
}

export function validate(state: AppState): ValidationResult {
	const errors: string[] = [];
	const warnings: string[] = [];
	const hosts = new Set<string>();

	for (const s of state.sites) {
		if (!s.enabled) continue;

		for (const a of s.addresses) {
			if (!a.trim()) continue;
			if (hosts.has(a)) errors.push(`Duplicate address: ${a}`);
			hosts.add(a);
		}

		if (
			s.catchAll.type === "reverse_proxy" &&
			!s.catchAll.config.upstreams.trim() &&
			s.handles.length === 0
		) {
			warnings.push(`${s.addresses[0]}: reverse proxy has no upstream`);
		}

		if (
			s.tls.mode === "dns" &&
			!s.tls.dnsProvider &&
			!state.globals.acmeDnsProvider
		) {
			errors.push(
				`${s.addresses[0]}: TLS DNS challenge enabled but no provider set`,
			);
		}

		if (s.tls.mode === "manual" && (!s.tls.certFile || !s.tls.keyFile)) {
			errors.push(
				`${s.addresses[0]}: manual TLS requires both cert and key file paths`,
			);
		}

		if (
			s.basicAuth.enabled &&
			(!s.basicAuth.user || !s.basicAuth.hashedPassword)
		) {
			errors.push(
				`${s.addresses[0]}: basic auth enabled but missing user or password hash`,
			);
		}

		for (const ha of s.handles) {
			if (!ha.path.trim()) {
				errors.push(`${s.addresses[0]}: a route is missing its path matcher`);
			}
			if (ha.type === "reverse_proxy" && !ha.config.upstreams.trim()) {
				warnings.push(
					`${s.addresses[0]} ${ha.path}: reverse proxy has no upstream`,
				);
			}
		}
	}

	return { errors, warnings };
}
