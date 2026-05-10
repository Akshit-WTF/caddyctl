import {
	AppState,
	Globals,
	HandlerConfig,
	HandlerType,
	Handle,
	Site,
	blankGlobals,
	blankHandlerConfig,
	blankSite,
	uid,
} from "./types";

interface Token {
	t: "w" | "q" | "p" | "nl";
	v: string;
}

interface Statement {
	head: Token[];
	block: Token[] | null;
}

function tokenize(src: string): Token[] {
	const out: Token[] = [];
	let i = 0;
	while (i < src.length) {
		const c = src[i];

		if (c === "#") {
			while (i < src.length && src[i] !== "\n") i++;
			continue;
		}
		if (c === "\n") {
			out.push({ t: "nl", v: "\n" });
			i++;
			continue;
		}
		if (c === " " || c === "\t" || c === "\r") {
			i++;
			continue;
		}

		// `{` followed by whitespace then newline/EOF → block opener
		// Otherwise it's part of a placeholder like {env.X}
		if (c === "{") {
			let k = i + 1;
			while (
				k < src.length &&
				(src[k] === " " || src[k] === "\t" || src[k] === "\r")
			)
				k++;
			if (k >= src.length || src[k] === "\n" || src[k] === "#") {
				out.push({ t: "p", v: "{" });
				i++;
				continue;
			}
			// fall through
		}
		if (c === "}") {
			out.push({ t: "p", v: "}" });
			i++;
			continue;
		}
		if (c === '"') {
			let j = i + 1;
			let s = "";
			while (j < src.length && src[j] !== '"') {
				if (src[j] === "\\" && j + 1 < src.length) {
					s += src[j + 1];
					j += 2;
				} else {
					s += src[j];
					j++;
				}
			}
			out.push({ t: "q", v: s });
			i = j + 1;
			continue;
		}
		if (c === "`") {
			let j = i + 1;
			let s = "";
			while (j < src.length && src[j] !== "`") {
				s += src[j];
				j++;
			}
			out.push({ t: "q", v: s });
			i = j + 1;
			continue;
		}

		// Word - read until whitespace, allow {placeholder} sequences inline
		let j = i;
		while (j < src.length) {
			const ch = src[j];
			if (
				ch === " " ||
				ch === "\t" ||
				ch === "\r" ||
				ch === "\n" ||
				ch === '"' ||
				ch === "`"
			)
				break;
			if (ch === "{") {
				let depth = 1;
				j++;
				while (j < src.length && depth > 0) {
					if (src[j] === "{") depth++;
					else if (src[j] === "}") depth--;
					if (depth > 0) j++;
				}
				if (j < src.length) j++;
				continue;
			}
			if (ch === "}") break;
			j++;
		}
		if (j > i) {
			out.push({ t: "w", v: src.slice(i, j) });
		} else {
			i++;
		}
		i = j;
	}
	return out;
}

function intoStatements(tokens: Token[]): Statement[] {
	const stmts: Statement[] = [];
	let i = 0;
	while (i < tokens.length) {
		while (i < tokens.length && tokens[i].t === "nl") i++;
		if (i >= tokens.length) break;

		const head: Token[] = [];
		while (i < tokens.length && tokens[i].v !== "{" && tokens[i].t !== "nl") {
			head.push(tokens[i]);
			i++;
		}
		let block: Token[] | null = null;
		if (i < tokens.length && tokens[i].v === "{") {
			i++;
			const body: Token[] = [];
			let depth = 1;
			while (i < tokens.length && depth > 0) {
				if (tokens[i].v === "{") depth++;
				else if (tokens[i].v === "}") {
					depth--;
					if (depth === 0) {
						i++;
						break;
					}
				}
				body.push(tokens[i]);
				i++;
			}
			block = body;
		} else if (i < tokens.length && tokens[i].t === "nl") {
			i++;
		}
		if (head.length || block) stmts.push({ head, block });
	}
	return stmts;
}

function parseGlobalBody(g: Globals, tokens: Token[]) {
	for (const stmt of intoStatements(tokens)) {
		const head = stmt.head.map((t) => t.v);
		if (!head.length) continue;
		const dir = head[0];
		if (dir === "admin" && head[1] === "off") g.adminOff = true;
		else if (dir === "debug") g.debug = true;
		else if (dir === "email") g.email = head.slice(1).join(" ");
		else if (dir === "acme_dns") {
			g.acmeDnsProvider = head[1] || "";
			g.acmeDnsValue = head.slice(2).join(" ");
		} else {
			g.extraGlobals = (g.extraGlobals + "\n" + head.join(" ")).trim();
		}
	}
}

function parseRevProxyBlock(c: HandlerConfig, tokens: Token[]) {
	for (const stmt of intoStatements(tokens)) {
		const h = stmt.head.map((t) => t.v);
		if (h[0] === "lb_policy") c.lbPolicy = h.slice(1).join(" ");
		else if (h[0] === "health_uri") c.healthUri = h[1] || "";
		else if (h[0] === "health_interval") c.healthInterval = h[1] || "";
		else if (h[0] === "header_up") {
			if (h[1] === "Host" && h[2] === "{upstream_hostport}")
				c.changeHostHeader = true;
			else c.headersUp.push({ name: h[1] || "", value: h.slice(2).join(" ") });
		} else if (h[0] === "header_down") {
			c.headersDown.push({ name: h[1] || "", value: h.slice(2).join(" ") });
		} else if (h[0] === "transport" && h[1] === "http" && stmt.block) {
			for (const sub of intoStatements(stmt.block)) {
				if (sub.head[0]?.v === "tls") c.tlsToBackend = true;
			}
		}
	}
}

function parseHandlerBlock(
	tokens: Token[],
	path: string,
	stripPrefix: boolean,
): Handle {
	const ha: Handle = {
		id: uid(),
		path,
		type: "reverse_proxy",
		stripPrefix,
		config: blankHandlerConfig(),
	};
	let typed = false;
	for (const stmt of intoStatements(tokens)) {
		const head = stmt.head.map((t) => t.v);
		const dir = head[0];
		if (dir === "reverse_proxy") {
			ha.type = "reverse_proxy";
			typed = true;
			ha.config.upstreams = head.slice(1).join(" ");
			if (stmt.block) parseRevProxyBlock(ha.config, stmt.block);
		} else if (dir === "file_server") {
			ha.type = "file_server";
			typed = true;
			ha.config.browse = head.includes("browse");
		} else if (dir === "redir") {
			ha.type = "redir";
			typed = true;
			ha.config.redirTo = head[1] || "";
			const last = head[head.length - 1];
			if (last === "permanent") ha.config.redirCode = "301";
			else if (last === "temporary") ha.config.redirCode = "302";
			else if (/^\d{3}$/.test(last))
				ha.config.redirCode = last as "301" | "302" | "307" | "308";
		} else if (dir === "respond") {
			ha.type = "respond";
			typed = true;
			ha.config.respondBody = head[1] || "";
			ha.config.respondStatus = head[2] || "200";
		} else if (dir === "php_fastcgi") {
			ha.type = "php_fastcgi";
			typed = true;
			ha.config.upstreams = head.slice(1).join(" ");
		} else if (dir === "root") {
			ha.config.root = head
				.slice(1)
				.filter((t) => t !== "*")
				.join(" ");
		} else if (dir === "try_files") {
			ha.config.tryFiles = head.slice(1).join(" ");
		} else if (dir === "uri" && head[1] === "strip_prefix") {
			ha.stripPrefix = true;
		}
	}
	if (!typed) ha.type = "reverse_proxy";
	return ha;
}

function parseCatchAllStatement(
	stmt: Statement,
	current: { type: HandlerType; config: HandlerConfig },
): { type: HandlerType; config: HandlerConfig } {
	const head = stmt.head.map((t) => t.v);
	const dir = head[0];
	const c: { type: HandlerType; config: HandlerConfig } = {
		type: current.type,
		config: { ...current.config },
	};
	if (dir === "reverse_proxy") {
		c.type = "reverse_proxy";
		c.config.upstreams = head.slice(1).join(" ");
		if (stmt.block) parseRevProxyBlock(c.config, stmt.block);
	} else if (dir === "file_server") {
		c.type = "file_server";
		c.config.browse = head.includes("browse");
	} else if (dir === "redir") {
		c.type = "redir";
		c.config.redirTo = head[1] || "";
		const last = head[head.length - 1];
		if (last === "permanent") c.config.redirCode = "301";
		else if (last === "temporary") c.config.redirCode = "302";
		else if (/^\d{3}$/.test(last))
			c.config.redirCode = last as "301" | "302" | "307" | "308";
	} else if (dir === "respond") {
		c.type = "respond";
		c.config.respondBody = head[1] || "";
		c.config.respondStatus = head[2] || "200";
	} else if (dir === "php_fastcgi") {
		c.type = "php_fastcgi";
		c.config.upstreams = head.slice(1).join(" ");
	} else if (dir === "root") {
		c.config.root = head.filter((t) => t !== "*" && t !== "root").join(" ");
	} else if (dir === "try_files") {
		c.config.tryFiles = head.slice(1).join(" ");
	}
	return c;
}

function parseSiteBody(site: Site, tokens: Token[]): void {
	site.handles = [];
	site.headers = [];
	site.encode = false;
	site.catchAll = { type: "none", config: blankHandlerConfig() };
	site.tls = {
		mode: "auto",
		dnsProvider: "",
		dnsValue: "",
		certFile: "",
		keyFile: "",
	};

	let foundCatchAll = false;
	const extraLines: string[] = [];

	for (const stmt of intoStatements(tokens)) {
		const head = stmt.head.map((t) => t.v);
		if (!head.length) continue;
		const dir = head[0];

		if (dir === "tls") {
			if (stmt.block) {
				for (const sub of intoStatements(stmt.block)) {
					const sh = sub.head.map((t) => t.v);
					if (sh[0] === "dns") {
						site.tls.mode = "dns";
						site.tls.dnsProvider = sh[1] || "";
						site.tls.dnsValue = sh.slice(2).join(" ");
					} else if (sh[0] === "on_demand") {
						site.tls.mode = "on_demand";
					}
				}
			} else if (head[1] === "internal") {
				site.tls.mode = "internal";
			} else if (head.length === 3) {
				site.tls.mode = "manual";
				site.tls.certFile = head[1];
				site.tls.keyFile = head[2];
			}
		} else if (dir === "encode") {
			site.encode = true;
		} else if (dir === "log" && stmt.block) {
			site.log.enabled = true;
			for (const sub of intoStatements(stmt.block)) {
				const sh = sub.head.map((t) => t.v);
				if (sh[0] === "output") site.log.output = sh.slice(1).join(" ");
				else if (sh[0] === "format")
					site.log.format = (sh[1] as "json" | "console") || "json";
			}
		} else if (dir === "header" && stmt.block) {
			for (const sub of intoStatements(stmt.block)) {
				const sh = sub.head.map((t) => t.v);
				if (!sh.length) continue;
				let op: "set" | "+" | "-" | "?" = "set";
				let name = sh[0];
				if (name.startsWith("-")) {
					op = "-";
					name = name.slice(1);
				} else if (name.startsWith("+")) {
					op = "+";
					name = name.slice(1);
				} else if (name.startsWith("?")) {
					op = "?";
					name = name.slice(1);
				}
				site.headers.push({ op, name, value: sh.slice(1).join(" ") });
			}
		} else if (dir === "basic_auth" && stmt.block) {
			site.basicAuth.enabled = true;
			for (const sub of intoStatements(stmt.block)) {
				const sh = sub.head.map((t) => t.v);
				if (sh.length >= 2) {
					site.basicAuth.user = sh[0];
					site.basicAuth.hashedPassword = sh[1];
					break;
				}
			}
		} else if (dir === "handle" || dir === "handle_path") {
			const path = head[1] || "";
			if (dir === "handle" && (!path || path === "*")) {
				const ha = parseHandlerBlock(stmt.block || [], "*", false);
				site.catchAll = { type: ha.type, config: ha.config };
				foundCatchAll = true;
			} else {
				const ha = parseHandlerBlock(
					stmt.block || [],
					path || "*",
					dir === "handle_path",
				);
				site.handles.push(ha);
			}
		} else if (
			dir === "reverse_proxy" ||
			dir === "file_server" ||
			dir === "redir" ||
			dir === "respond" ||
			dir === "php_fastcgi" ||
			dir === "root" ||
			dir === "try_files"
		) {
			site.catchAll = parseCatchAllStatement(stmt, site.catchAll);
			if (
				dir === "reverse_proxy" ||
				dir === "file_server" ||
				dir === "redir" ||
				dir === "respond" ||
				dir === "php_fastcgi"
			) {
				foundCatchAll = true;
			}
		} else {
			extraLines.push(head.join(" ") + (stmt.block ? " { ... }" : ""));
		}
	}

	if (extraLines.length) site.extraDirectives = extraLines.join("\n");
	if (!foundCatchAll && site.catchAll.type === "none") {
		// Keep none — user can set explicitly
	}
}

export function parseCaddyfile(src: string): {
	globals: Globals;
	sites: Site[];
} {
	const sites: Site[] = [];
	const tokens = tokenize(src);
	const globals = blankGlobals();
	let i = 0;

	while (i < tokens.length) {
		while (i < tokens.length && tokens[i].t === "nl") i++;
		if (i >= tokens.length) break;

		const header: Token[] = [];
		while (i < tokens.length && tokens[i].v !== "{" && tokens[i].t !== "nl") {
			header.push(tokens[i]);
			i++;
		}
		if (i >= tokens.length) break;
		if (tokens[i].t === "nl") {
			i++;
			continue;
		}
		if (tokens[i].v !== "{") {
			i++;
			continue;
		}
		i++;

		const body: Token[] = [];
		let depth = 1;
		while (i < tokens.length && depth > 0) {
			if (tokens[i].v === "{") depth++;
			else if (tokens[i].v === "}") {
				depth--;
				if (depth === 0) {
					i++;
					break;
				}
			}
			body.push(tokens[i]);
			i++;
		}

		if (header.length === 0) {
			parseGlobalBody(globals, body);
		} else if (header[0].v.startsWith("(") && header[0].v.endsWith(")")) {
			// snippet — skip for now
		} else {
			const addresses = header
				.map((t) => t.v)
				.join(" ")
				.split(/[, ]+/)
				.filter(Boolean);
			const site = blankSite(addresses[0] || "example.com");
			site.addresses = addresses;
			parseSiteBody(site, body);
			sites.push(site);
		}
	}

	return { globals, sites };
}
