import { initEffects } from "./effects.js";
import { initGuestbook } from "./guestbook.js";
import { initNavigation } from "./navigation.js";
import { initContentToggles, initHomeButton, initScrollReveal } from "./public-ui.js";
import { initRandomQuotes } from "./quotes.js";
import { initSubAlbums } from "./subalbums.js";
import { initUpload } from "./upload.js";
import { initGallery } from "./gallery.js";

initGallery();
initEffects();
initGuestbook();
initNavigation();
initContentToggles();
initHomeButton();
initScrollReveal();
initRandomQuotes();
initSubAlbums(() => window.__mediaAlbumData || []);
initUpload(window.TagEngine);
