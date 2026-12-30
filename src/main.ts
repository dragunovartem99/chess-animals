import "@fontsource-variable/inter/wght.css";
import "@lichess-org/chessground/assets/chessground.base.css";
import "@lichess-org/chessground/assets/chessground.brown.css";
import "@lichess-org/chessground/assets/chessground.cburnett.css";
import "@dragunovartem99/vue-chessground/style.css";
import "./style.css";
import { createApp } from "vue";

import App from "./App.vue";
import { i18n } from "./app/i18n";
import { router } from "./app/router";

createApp(App).use(i18n).use(router).mount("#app");
