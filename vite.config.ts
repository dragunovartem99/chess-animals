import { fileURLToPath, URL } from "node:url";

import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

import { emojiFont } from "./cli/emojiFont";
import { pageShells } from "./cli/pages";

export default defineConfig({
	plugins: [
		emojiFont(),
		pageShells(),
		// `<piece>` is chessground's own element: the promotion picker writes one by hand so the
		// board's piece images can be reused, and Vue must not look for a component of that name.
		vue({ template: { compilerOptions: { isCustomElement: (tag) => tag === "piece" } } }),
	],
	resolve: {
		alias: {
			"@": fileURLToPath(new URL("./src", import.meta.url)),
		},
	},
	// The arena writes tens of thousands of result files under `.cache/`; left unignored, the dev
	// server tries to watch each one and trips the OS file-watcher limit (ENOSPC) on startup.
	server: { watch: { ignored: ["**/.cache/**"] } },
	// Every worker here is started with `type: "module"`, so they build as ES modules too.
	worker: { format: "es" },
});
