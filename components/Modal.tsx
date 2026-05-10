"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import clsx from "clsx";

interface ModalProps {
	open: boolean;
	onClose: () => void;
	title: ReactNode;
	icon?: ReactNode;
	children: ReactNode;
	footer?: ReactNode;
	size?: "sm" | "md" | "lg";
}

export function Modal({
	open,
	onClose,
	title,
	icon,
	children,
	footer,
	size = "md",
}: ModalProps) {
	useEffect(() => {
		if (!open) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") onClose();
		};
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, [open, onClose]);

	if (!open) return null;

	return (
		<div
			className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
			onClick={onClose}
			role="dialog"
			aria-modal="true"
			style={{ animation: "modal-fade 150ms ease-out" }}
		>
			<div
				onClick={(e) => e.stopPropagation()}
				className={clsx(
					"relative bg-bg-panel border border-border rounded-xl shadow-2xl flex flex-col max-h-[88vh] w-full",
					size === "sm" && "max-w-md",
					size === "md" && "max-w-2xl",
					size === "lg" && "max-w-4xl",
				)}
				style={{ animation: "modal-pop 200ms cubic-bezier(0.4, 0, 0.2, 1)" }}
			>
				<header className="flex items-center gap-3 px-5 py-4 border-b border-border">
					{icon}
					<h2 className="text-[14px] font-semibold tracking-tight text-fg flex-1">
						{title}
					</h2>
					<button
						type="button"
						onClick={onClose}
						className="btn btn-icon btn-ghost"
						aria-label="Close"
					>
						<X size={16} />
					</button>
				</header>

				<div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

				{footer && (
					<footer className="flex items-center justify-end gap-2 px-5 py-3 border-t border-border bg-bg-subtle/50 rounded-b-xl">
						{footer}
					</footer>
				)}
			</div>

			<style jsx global>{`
        @keyframes modal-fade {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes modal-pop {
          from { opacity: 0; transform: scale(0.96) translateY(8px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
		</div>
	);
}

interface ConfirmProps {
	open: boolean;
	title: string;
	message: ReactNode;
	confirmLabel?: string;
	cancelLabel?: string;
	destructive?: boolean;
	onConfirm: () => void;
	onCancel: () => void;
}

export function Confirm({
	open,
	title,
	message,
	confirmLabel = "Confirm",
	cancelLabel = "Cancel",
	destructive = false,
	onConfirm,
	onCancel,
}: ConfirmProps) {
	return (
		<Modal
			open={open}
			onClose={onCancel}
			title={title}
			size="sm"
			footer={
				<>
					<button type="button" className="btn btn-ghost" onClick={onCancel}>
						{cancelLabel}
					</button>
					<button
						type="button"
						className={clsx(
							"btn",
							destructive
								? "btn-danger !text-danger-subtle hover:!bg-danger hover:!text-bg"
								: "btn-primary",
						)}
						onClick={onConfirm}
						autoFocus
					>
						{confirmLabel}
					</button>
				</>
			}
		>
			<div className="text-[13px] text-fg-muted leading-relaxed">{message}</div>
		</Modal>
	);
}
