// Domain types for the Caddyfile we model

export type TlsMode =
	| "auto"
	| "dns"
	| "internal"
	| "on_demand"
	| "disabled"
	| "manual";

export type HandlerType =
	| "reverse_proxy"
	| "file_server"
	| "redir"
	| "respond"
	| "php_fastcgi"
	| "none";

export type HeaderOp = "set" | "+" | "-" | "?";

export interface HeaderRule {
	op: HeaderOp;
	name: string;
	value: string;
}

export interface KV {
	name: string;
	value: string;
}

export interface HandlerConfig {
	// reverse_proxy
	upstreams: string;
	lbPolicy: string;
	healthUri: string;
	healthInterval: string;
	changeHostHeader: boolean;
	tlsToBackend: boolean;
	headersUp: KV[];
	headersDown: KV[];

	// file_server
	root: string;
	tryFiles: string;
	browse: boolean;

	// redir
	redirTo: string;
	redirCode: "301" | "302" | "307" | "308";

	// respond
	respondBody: string;
	respondStatus: string;
}

export interface Handle {
	id: string;
	path: string;
	type: HandlerType;
	stripPrefix: boolean;
	config: HandlerConfig;
}

export interface TlsConfig {
	mode: TlsMode;
	dnsProvider: string;
	dnsValue: string;
	certFile: string;
	keyFile: string;
}

export interface LogConfig {
	enabled: boolean;
	output: string;
	format: "json" | "console";
}

export interface BasicAuth {
	enabled: boolean;
	user: string;
	hashedPassword: string;
}

export interface RateLimit {
	enabled: boolean;
	key: string;
	events: number;
	window: string;
}

export interface Site {
	id: string;
	addresses: string[];
	enabled: boolean;
	encode: boolean;
	headers: HeaderRule[];
	handles: Handle[];
	catchAll: { type: HandlerType; config: HandlerConfig };
	tls: TlsConfig;
	log: LogConfig;
	basicAuth: BasicAuth;
	rateLimit: RateLimit;
	extraDirectives: string;
}

export interface Globals {
	adminOff: boolean;
	debug: boolean;
	email: string;
	acmeDnsProvider: string;
	acmeDnsValue: string;
	extraGlobals: string;
}

export interface AppState {
	globals: Globals;
	sites: Site[];
	selectedId: string | null;
}

export const uid = (): string => Math.random().toString(36).slice(2, 10);

export const blankHandlerConfig = (): HandlerConfig => ({
	upstreams: "",
	lbPolicy: "",
	healthUri: "",
	healthInterval: "",
	changeHostHeader: false,
	tlsToBackend: false,
	headersUp: [],
	headersDown: [],
	root: "",
	tryFiles: "",
	browse: false,
	redirTo: "",
	redirCode: "301",
	respondBody: "",
	respondStatus: "200",
});

export const blankSite = (host = "example.com"): Site => ({
	id: uid(),
	addresses: [host],
	enabled: true,
	encode: false,
	headers: [],
	handles: [],
	catchAll: { type: "reverse_proxy", config: blankHandlerConfig() },
	tls: {
		mode: "auto",
		dnsProvider: "",
		dnsValue: "",
		certFile: "",
		keyFile: "",
	},
	log: { enabled: false, output: "", format: "json" },
	basicAuth: { enabled: false, user: "", hashedPassword: "" },
	rateLimit: { enabled: false, key: "{client_ip}", events: 100, window: "1m" },
	extraDirectives: "",
});

export const blankGlobals = (): Globals => ({
	adminOff: false,
	debug: false,
	email: "",
	acmeDnsProvider: "",
	acmeDnsValue: "",
	extraGlobals: "",
});

export const blankState = (): AppState => ({
	globals: blankGlobals(),
	sites: [],
	selectedId: null,
});
