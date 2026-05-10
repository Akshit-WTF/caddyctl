"use client";

import { StoreProvider } from "@/lib/store";
import { ThemeProvider } from "@/lib/theme";
import { ToastProvider } from "@/components/Toast";
import { TopBar } from "@/components/TopBar";
import { Sidebar } from "@/components/Sidebar";
import { Editor } from "@/components/Editor";
import { OutputPanel } from "@/components/OutputPanel";
import { StatusBar } from "@/components/StatusBar";

export default function Page() {
	return (
		<ThemeProvider>
			<StoreProvider>
				<ToastProvider>
					<div className="h-screen flex flex-col overflow-hidden bg-bg">
						<TopBar />
						<main className="flex-1 grid grid-cols-[260px_minmax(0,1fr)_minmax(0,1fr)] overflow-hidden">
							<Sidebar />
							<section className="flex flex-col min-w-0 border-r border-border overflow-hidden">
								<Editor />
							</section>
							<section className="flex flex-col min-w-0 overflow-hidden">
								<OutputPanel />
							</section>
						</main>
						<StatusBar />
					</div>
				</ToastProvider>
			</StoreProvider>
		</ThemeProvider>
	);
}
