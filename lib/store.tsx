"use client";

import {
	createContext,
	useContext,
	useEffect,
	useReducer,
	useState,
	type ReactNode,
} from "react";
import {
	AppState,
	Globals,
	Handle,
	HandlerConfig,
	HandlerType,
	HeaderRule,
	Site,
	blankHandlerConfig,
	blankSite,
	blankState,
	uid,
} from "./types";

const STORAGE_KEY = "caddyctl.state.v2";

type Action =
	| { type: "SET_STATE"; state: AppState }
	| { type: "ADD_SITE"; host?: string }
	| { type: "DELETE_SITE"; id: string }
	| { type: "DUPLICATE_SITE"; id: string }
	| { type: "SELECT_SITE"; id: string | null }
	| { type: "UPDATE_SITE"; id: string; patch: Partial<Site> }
	| { type: "TOGGLE_SITE"; id: string }
	| { type: "ADD_HANDLE"; siteId: string }
	| { type: "DELETE_HANDLE"; siteId: string; handleId: string }
	| {
			type: "UPDATE_HANDLE";
			siteId: string;
			handleId: string;
			patch: Partial<Handle>;
	  }
	| {
			type: "UPDATE_HANDLE_CONFIG";
			siteId: string;
			handleId: string;
			patch: Partial<HandlerConfig>;
	  }
	| { type: "MOVE_HANDLE"; siteId: string; handleId: string; dir: -1 | 1 }
	| {
			type: "UPDATE_CATCHALL";
			siteId: string;
			handlerType?: HandlerType;
			patch?: Partial<HandlerConfig>;
	  }
	| { type: "UPDATE_GLOBALS"; patch: Partial<Globals> }
	| { type: "IMPORT"; globals: Globals; sites: Site[]; replace: boolean }
	| { type: "CLEAR_ALL" }
	| { type: "INSERT_SECURITY_HEADERS"; siteId: string };

function updateSite(
	state: AppState,
	id: string,
	fn: (s: Site) => Site,
): AppState {
	return {
		...state,
		sites: state.sites.map((s) => (s.id === id ? fn(s) : s)),
	};
}

function reducer(state: AppState, action: Action): AppState {
	switch (action.type) {
		case "SET_STATE":
			return action.state;

		case "ADD_SITE": {
			const s = blankSite(action.host || "example.com");
			return { ...state, sites: [...state.sites, s], selectedId: s.id };
		}

		case "DELETE_SITE": {
			const sites = state.sites.filter((s) => s.id !== action.id);
			const selectedId =
				state.selectedId === action.id
					? (sites[0]?.id ?? null)
					: state.selectedId;
			return { ...state, sites, selectedId };
		}

		case "DUPLICATE_SITE": {
			const orig = state.sites.find((s) => s.id === action.id);
			if (!orig) return state;
			const copy: Site = JSON.parse(JSON.stringify(orig));
			copy.id = uid();
			copy.addresses = copy.addresses.map((a) => "copy." + a);
			copy.handles = copy.handles.map((h) => ({ ...h, id: uid() }));
			return { ...state, sites: [...state.sites, copy], selectedId: copy.id };
		}

		case "SELECT_SITE":
			return { ...state, selectedId: action.id };

		case "UPDATE_SITE":
			return updateSite(state, action.id, (s) => ({ ...s, ...action.patch }));

		case "TOGGLE_SITE":
			return updateSite(state, action.id, (s) => ({
				...s,
				enabled: !s.enabled,
			}));

		case "ADD_HANDLE":
			return updateSite(state, action.siteId, (s) => ({
				...s,
				handles: [
					...s.handles,
					{
						id: uid(),
						path: "/api/*",
						type: "reverse_proxy",
						stripPrefix: false,
						config: blankHandlerConfig(),
					},
				],
			}));

		case "DELETE_HANDLE":
			return updateSite(state, action.siteId, (s) => ({
				...s,
				handles: s.handles.filter((h) => h.id !== action.handleId),
			}));

		case "UPDATE_HANDLE":
			return updateSite(state, action.siteId, (s) => ({
				...s,
				handles: s.handles.map((h) =>
					h.id === action.handleId ? { ...h, ...action.patch } : h,
				),
			}));

		case "UPDATE_HANDLE_CONFIG":
			return updateSite(state, action.siteId, (s) => ({
				...s,
				handles: s.handles.map((h) =>
					h.id === action.handleId
						? { ...h, config: { ...h.config, ...action.patch } }
						: h,
				),
			}));

		case "MOVE_HANDLE": {
			return updateSite(state, action.siteId, (s) => {
				const idx = s.handles.findIndex((h) => h.id === action.handleId);
				if (idx < 0) return s;
				const ni = idx + action.dir;
				if (ni < 0 || ni >= s.handles.length) return s;
				const next = [...s.handles];
				const [item] = next.splice(idx, 1);
				next.splice(ni, 0, item);
				return { ...s, handles: next };
			});
		}

		case "UPDATE_CATCHALL":
			return updateSite(state, action.siteId, (s) => ({
				...s,
				catchAll: {
					type: action.handlerType ?? s.catchAll.type,
					config: action.patch
						? { ...s.catchAll.config, ...action.patch }
						: s.catchAll.config,
				},
			}));

		case "UPDATE_GLOBALS":
			return { ...state, globals: { ...state.globals, ...action.patch } };

		case "IMPORT": {
			const sites = action.replace
				? action.sites
				: [...state.sites, ...action.sites];
			const globals = action.replace
				? action.globals
				: {
						...state.globals,
						// shallow merge: only fill empty/false keys
						adminOff: state.globals.adminOff || action.globals.adminOff,
						debug: state.globals.debug || action.globals.debug,
						email: state.globals.email || action.globals.email,
						acmeDnsProvider:
							state.globals.acmeDnsProvider || action.globals.acmeDnsProvider,
						acmeDnsValue:
							state.globals.acmeDnsValue || action.globals.acmeDnsValue,
						extraGlobals:
							state.globals.extraGlobals || action.globals.extraGlobals,
					};
			return { ...state, sites, globals, selectedId: sites[0]?.id ?? null };
		}

		case "CLEAR_ALL":
			return blankState();

		case "INSERT_SECURITY_HEADERS": {
			const presets: HeaderRule[] = [
				{
					op: "set",
					name: "Strict-Transport-Security",
					value: "max-age=63072000; includeSubDomains; preload",
				},
				{ op: "set", name: "X-Content-Type-Options", value: "nosniff" },
				{ op: "set", name: "X-Frame-Options", value: "DENY" },
				{
					op: "set",
					name: "Referrer-Policy",
					value: "strict-origin-when-cross-origin",
				},
				{
					op: "set",
					name: "Permissions-Policy",
					value: "camera=(), microphone=(), geolocation=()",
				},
				{ op: "-", name: "Server", value: "" },
			];
			return updateSite(state, action.siteId, (s) => {
				// Don't duplicate existing rules
				const existingNames = new Set(s.headers.map((h) => h.name));
				const toAdd = presets.filter((p) => !existingNames.has(p.name));
				return { ...s, headers: [...toAdd, ...s.headers] };
			});
		}

		default:
			return state;
	}
}

interface StoreContext {
	state: AppState;
	dispatch: React.Dispatch<Action>;
}

const Ctx = createContext<StoreContext | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
	// CRITICAL: both server-side render and the FIRST client render use the same
	// deterministic seed state. The real saved state is hydrated in a useEffect
	// below, after first paint. This avoids hydration mismatches because the
	// server has no access to localStorage but the client does.
	const [state, dispatch] = useReducer(reducer, undefined, seedDemoState);
	const [hydrated, setHydrated] = useState(false);

	// Hydrate from localStorage AFTER mount (client-only).
	useEffect(() => {
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (raw) {
				const saved = JSON.parse(raw) as AppState;
				dispatch({ type: "SET_STATE", state: saved });
			}
		} catch {
			/* ignore parse errors */
		}
		setHydrated(true);
	}, []);

	// Persist state changes, but only after we've hydrated, otherwise the seed
	// would overwrite a user's saved state during the first effect pass.
	useEffect(() => {
		if (!hydrated) return;
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
		} catch {
			/* ignore quota errors */
		}
	}, [state, hydrated]);

	return <Ctx.Provider value={{ state, dispatch }}>{children}</Ctx.Provider>;
}

export function useStore(): StoreContext {
	const ctx = useContext(Ctx);
	if (!ctx) throw new Error("useStore must be used within StoreProvider");
	return ctx;
}

function seedDemoState(): AppState {
	const s = blankSite("example.com");
	s.encode = true;
	s.headers = [
		{
			op: "set",
			name: "Strict-Transport-Security",
			value: "max-age=63072000; includeSubDomains; preload",
		},
		{ op: "set", name: "X-Content-Type-Options", value: "nosniff" },
		{ op: "set", name: "X-Frame-Options", value: "DENY" },
		{ op: "-", name: "Server", value: "" },
	];
	s.handles = [
		{
			id: uid(),
			path: "/api/*",
			type: "reverse_proxy",
			stripPrefix: false,
			config: { ...blankHandlerConfig(), upstreams: "10.0.0.10:8080" },
		},
	];
	s.catchAll = {
		type: "file_server",
		config: {
			...blankHandlerConfig(),
			root: "/srv/www",
			tryFiles: "{path} /index.html",
		},
	};
	return {
		globals: {
			adminOff: false,
			debug: false,
			email: "",
			acmeDnsProvider: "",
			acmeDnsValue: "",
			extraGlobals: "",
		},
		sites: [s],
		selectedId: s.id,
	};
}
