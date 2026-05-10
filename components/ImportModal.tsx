"use client";

import { useRef, useState } from "react";
import { Upload, FileUp } from "lucide-react";
import { useStore } from "@/lib/store";
import { useToast } from "./Toast";
import { Modal } from "./Modal";
import { Toggle } from "./Form";
import { parseCaddyfile } from "@/lib/parse";

export function ImportModal({
	open,
	onClose,
}: {
	open: boolean;
	onClose: () => void;
}) {
	const { dispatch } = useStore();
	const toast = useToast();
	const [text, setText] = useState("");
	const [merge, setMerge] = useState(false);
	const fileRef = useRef<HTMLInputElement>(null);

	const handleFile = async (file: File) => {
		const t = await file.text();
		setText(t);
		toast(`Loaded ${file.name}`, "info", `${t.length.toLocaleString()} bytes`);
	};

	const doImport = () => {
		if (!text.trim()) {
			toast("Nothing to import", "warn", "Paste or upload a Caddyfile first.");
			return;
		}
		try {
			const result = parseCaddyfile(text);
			dispatch({
				type: "IMPORT",
				globals: result.globals,
				sites: result.sites,
				replace: !merge,
			});
			toast(
				`Imported ${result.sites.length} ${result.sites.length === 1 ? "site" : "sites"}`,
				"success",
			);
			setText("");
			onClose();
		} catch (err: unknown) {
			const msg = err instanceof Error ? err.message : String(err);
			toast("Parse error", "error", msg);
		}
	};

	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Import Caddyfile"
			icon={<Upload size={16} className="text-fg-muted" />}
			size="lg"
			footer={
				<>
					<Toggle
						checked={merge}
						onChange={setMerge}
						label={<span className="text-[12px]">Merge with existing</span>}
					/>
					<span className="flex-1" />
					<button type="button" className="btn btn-ghost" onClick={onClose}>
						Cancel
					</button>
					<button type="button" className="btn btn-primary" onClick={doImport}>
						Import
					</button>
				</>
			}
		>
			<div className="space-y-3">
				<div className="flex items-center gap-2">
					<button
						type="button"
						className="btn btn-sm"
						onClick={() => fileRef.current?.click()}
					>
						<FileUp size={13} />
						Choose file…
					</button>
					<input
						ref={fileRef}
						type="file"
						accept=".caddyfile,Caddyfile,text/plain"
						className="hidden"
						onChange={(e) => {
							const f = e.target.files?.[0];
							if (f) handleFile(f);
						}}
					/>
					<span className="text-[11px] text-fg-dim">or paste below</span>
				</div>

				<textarea
					className="textarea min-h-[320px] text-[12px]"
					placeholder={`example.com {\n\treverse_proxy 10.0.0.10:8080\n}`}
					value={text}
					onChange={(e) => setText(e.target.value)}
					spellCheck={false}
				/>

				<p className="text-[11px] text-fg-dim leading-relaxed">
					The parser handles common Caddyfile patterns including{" "}
					<code>handle</code> / <code>handle_path</code>, <code>tls</code>{" "}
					blocks (with <code>{`{env.X}`}</code> placeholders), security headers,
					and load-balanced <code>reverse_proxy</code>. Snippets, named
					matchers, and exotic directives may end up in &ldquo;Raw
					directives&rdquo; — the regenerated output stays correct.
				</p>
			</div>
		</Modal>
	);
}
