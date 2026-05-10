"use client";

import { type ReactNode } from "react";
import { Check } from "lucide-react";
import clsx from "clsx";

interface FieldProps {
	label?: ReactNode;
	hint?: ReactNode;
	children: ReactNode;
	className?: string;
}

export function Field({ label, hint, children, className }: FieldProps) {
	return (
		<div className={clsx("flex flex-col", className)}>
			{label && (
				<label className="label flex items-center gap-2">
					<span>{label}</span>
					{hint && <span className="hint font-normal">{hint}</span>}
				</label>
			)}
			{children}
		</div>
	);
}

interface ToggleProps {
	checked: boolean;
	onChange: (v: boolean) => void;
	label?: ReactNode;
	hint?: ReactNode;
	disabled?: boolean;
}

/**
 * Toggle is "inline" by default — sized to its content. If `hint` is
 * provided, it stretches to fill available width and stacks the hint
 * underneath the label.
 */
export function Toggle({
	checked,
	onChange,
	label,
	hint,
	disabled,
}: ToggleProps) {
	const stretched = Boolean(hint);

	return (
		<button
			type="button"
			role="switch"
			aria-checked={checked}
			disabled={disabled}
			onClick={() => !disabled && onChange(!checked)}
			className={clsx(
				"inline-flex items-start gap-2.5 text-left py-1 group",
				stretched ? "w-full" : "w-auto",
				disabled && "opacity-50 cursor-not-allowed",
			)}
		>
			<span
				className={clsx(
					"relative flex-shrink-0 w-9 h-5 rounded-full transition-colors duration-150 mt-0.5",
					checked ? "bg-accent" : "bg-border-strong",
				)}
			>
				<span
					className={clsx(
						"absolute top-0.5 w-4 h-4 rounded-full bg-bg-panel shadow transition-transform duration-150",
						checked ? "translate-x-[18px]" : "translate-x-0.5",
					)}
				/>
			</span>
			<span
				className={clsx(stretched ? "flex-1 min-w-0" : "whitespace-nowrap")}
			>
				<div className="text-[13px] text-fg leading-tight">{label}</div>
				{hint && (
					<div className="text-[11px] text-fg-dim mt-0.5 leading-snug">
						{hint}
					</div>
				)}
			</span>
		</button>
	);
}

interface CheckboxProps {
	checked: boolean;
	onChange: (v: boolean) => void;
	label: ReactNode;
	disabled?: boolean;
}

export function Checkbox({
	checked,
	onChange,
	label,
	disabled,
}: CheckboxProps) {
	return (
		<button
			type="button"
			role="checkbox"
			aria-checked={checked}
			disabled={disabled}
			onClick={() => !disabled && onChange(!checked)}
			className={clsx(
				"flex items-center gap-2 text-left",
				disabled && "opacity-50 cursor-not-allowed",
			)}
		>
			<span
				className={clsx(
					"flex-shrink-0 w-4 h-4 rounded border flex items-center justify-center transition-colors",
					checked
						? "bg-accent border-accent"
						: "bg-bg-subtle border-border hover:border-border-strong",
				)}
			>
				{checked && <Check size={11} strokeWidth={3} className="text-bg" />}
			</span>
			<span className="text-[12px] text-fg">{label}</span>
		</button>
	);
}

interface SectionProps {
	title: ReactNode;
	description?: ReactNode;
	children: ReactNode;
	action?: ReactNode;
}

export function Section({
	title,
	description,
	children,
	action,
}: SectionProps) {
	return (
		<section className="px-5 py-5 border-b border-border-subtle">
			<header className="flex items-start gap-4 mb-4">
				<div className="flex-1 min-w-0">
					<h3 className="text-[13px] font-semibold text-fg tracking-tight">
						{title}
					</h3>
					{description && (
						<p className="text-[12px] text-fg-dim mt-0.5 leading-relaxed">
							{description}
						</p>
					)}
				</div>
				{action}
			</header>
			<div>{children}</div>
		</section>
	);
}
