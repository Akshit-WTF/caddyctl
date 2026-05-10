"use client";

import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useState,
	type ReactNode,
} from "react";
import { CheckCircle2, XCircle, Info, AlertTriangle } from "lucide-react";
import clsx from "clsx";

export type ToastKind = "success" | "error" | "info" | "warn";

interface Toast {
	id: number;
	kind: ToastKind;
	message: string;
	detail?: string;
}

interface ToastContextValue {
	toast: (message: string, kind?: ToastKind, detail?: string) => void;
}

const Ctx = createContext<ToastContextValue | null>(null);

let _id = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
	const [toasts, setToasts] = useState<Toast[]>([]);

	const toast = useCallback(
		(message: string, kind: ToastKind = "info", detail?: string) => {
			const id = ++_id;
			setToasts((t) => [...t, { id, kind, message, detail }]);
			setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
		},
		[],
	);

	return (
		<Ctx.Provider value={{ toast }}>
			{children}
			<div className="fixed bottom-6 right-6 z-[200] flex flex-col gap-2 pointer-events-none">
				{toasts.map((t) => (
					<ToastView
						key={t.id}
						toast={t}
						onClose={() => setToasts((s) => s.filter((x) => x.id !== t.id))}
					/>
				))}
			</div>
		</Ctx.Provider>
	);
}

export function useToast() {
	const ctx = useContext(Ctx);
	if (!ctx) throw new Error("useToast must be inside ToastProvider");
	return ctx.toast;
}

function ToastView({ toast, onClose }: { toast: Toast; onClose: () => void }) {
	const Icon =
		toast.kind === "success"
			? CheckCircle2
			: toast.kind === "error"
				? XCircle
				: toast.kind === "warn"
					? AlertTriangle
					: Info;

	const color =
		toast.kind === "success"
			? "text-accent"
			: toast.kind === "error"
				? "text-danger"
				: toast.kind === "warn"
					? "text-warn"
					: "text-info";

	return (
		<div
			className={clsx(
				"pointer-events-auto flex items-start gap-3 px-4 py-3 min-w-[320px] max-w-[420px]",
				"bg-bg-panel border border-border rounded-lg shadow-2xl",
				"animate-in slide-in-from-right-2 fade-in duration-200",
			)}
			style={{
				animation: "toast-in 200ms cubic-bezier(0.4, 0, 0.2, 1)",
			}}
			onClick={onClose}
		>
			<Icon size={16} className={clsx("mt-0.5 flex-shrink-0", color)} />
			<div className="flex-1 min-w-0">
				<div className="text-[13px] font-medium text-fg">{toast.message}</div>
				{toast.detail && (
					<div className="text-[11px] text-fg-muted mt-1 break-words">
						{toast.detail}
					</div>
				)}
			</div>
			<style jsx>{`
        @keyframes toast-in {
          from {
            opacity: 0;
            transform: translateX(8px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
		</div>
	);
}
