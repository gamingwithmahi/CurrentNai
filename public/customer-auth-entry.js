import { createAuthClient } from "@neon/auth";

const authClient = createAuthClient(window.CURRENTNAI_AUTH_URL);
window.currentNaiAuth = authClient;
