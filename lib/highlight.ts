const KNOWN_DIRECTIVES = new Set([
	"admin",
	"debug",
	"email",
	"acme_dns",
	"tls",
	"encode",
	"log",
	"header",
	"basic_auth",
	"rate_limit",
	"reverse_proxy",
	"file_server",
	"redir",
	"respond",
	"php_fastcgi",
	"handle",
	"handle_path",
	"route",
	"try_files",
	"root",
	"rewrite",
	"uri",
	"request_header",
	"header_up",
	"header_down",
	"transport",
	"lb_policy",
	"health_uri",
	"health_interval",
	"dns",
	"output",
	"format",
	"zone",
	"key",
	"events",
	"window",
	"on_demand",
	"internal",
	"order",
	"servers",
	"listen",
	"bind",
	"metrics",
	"templates",
	"import",
	"map",
	"vars",
]);

function esc(s: string): string {
	return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function indexOfUnquoted(line: string, ch: string): number {
	let inStr = false;
	let q: string | null = null;
	for (let i = 0; i < line.length; i++) {
		const c = line[i];
		if (inStr) {
			if (c === "\\") {
				i++;
				continue;
			}
			if (c === q) inStr = false;
			continue;
		}
		if (c === '"' || c === "`") {
			inStr = true;
			q = c;
			continue;
		}
		if (c === ch) return i;
	}
	return -1;
}

function highlightLine(line: string): string {
	const ci = indexOfUnquoted(line, "#");
	let pre = line;
	let comment = "";
	if (ci >= 0) {
		pre = line.slice(0, ci);
		comment = line.slice(ci);
	}

	let html = "";
	let i = 0;

	while (i < pre.length) {
		const ch = pre[i];

		if (ch === " " || ch === "\t") {
			let j = i;
			while (j < pre.length && (pre[j] === " " || pre[j] === "\t")) j++;
			html += pre.slice(i, j);
			i = j;
			continue;
		}

		if (ch === "{" || ch === "}") {
			html += `<span class="text-syn-brace">${ch}</span>`;
			i++;
			continue;
		}

		if (ch === '"') {
			let j = i + 1;
			while (j < pre.length && pre[j] !== '"') {
				if (pre[j] === "\\" && j + 1 < pre.length) j += 2;
				else j++;
			}
			const end = Math.min(j + 1, pre.length);
			html += `<span class="text-syn-str">${esc(pre.slice(i, end))}</span>`;
			i = end;
			continue;
		}

		if (ch === "/" && (i === 0 || /\s/.test(pre[i - 1]))) {
			let j = i;
			while (j < pre.length && !/\s/.test(pre[j])) j++;
			html += `<span class="text-syn-path">${esc(pre.slice(i, j))}</span>`;
			i = j;
			continue;
		}

		let j = i;
		while (j < pre.length && !/[\s{}"]/.test(pre[j])) j++;
		const word = pre.slice(i, j);

		const indented = /^\s/.test(pre);
		if (
			!indented &&
			/^[a-z0-9*.\-_:]+(\.[a-z0-9*.\-_]+)+/i.test(word) &&
			/^[a-z0-9.*\-_:,]+$/i.test(word)
		) {
			html += `<span class="text-syn-host font-semibold">${esc(word)}</span>`;
		} else if (
			!indented &&
			(word === "http" || word === "https" || /:\d+$/.test(word))
		) {
			html += `<span class="text-syn-host font-semibold">${esc(word)}</span>`;
		} else if (KNOWN_DIRECTIVES.has(word)) {
			html += `<span class="text-syn-dir">${esc(word)}</span>`;
		} else if (/^[\d.]+$/.test(word)) {
			html += `<span class="text-syn-num">${esc(word)}</span>`;
		} else if (word.startsWith("@")) {
			html += `<span class="text-syn-place">${esc(word)}</span>`;
		} else if (/^[+\-?>]\w/.test(word)) {
			html += `<span class="text-syn-place">${esc(word[0])}</span><span class="text-syn-mute">${esc(word.slice(1))}</span>`;
		} else {
			html += `<span class="text-syn-mute">${esc(word)}</span>`;
		}
		i = j;
	}

	if (comment)
		html += `<span class="text-syn-cmt italic">${esc(comment)}</span>`;
	return html || "&nbsp;";
}

export function highlightCaddyfile(src: string): string[] {
	return src.split("\n").map(highlightLine);
}
