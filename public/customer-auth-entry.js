import { createAuthClient } from "@neon/auth";
import { initCustomerAccount } from "./customer-account.js";

const authClient = createAuthClient(window.CURRENTNAI_AUTH_URL);
window.currentNaiAuth = authClient;
initCustomerAccount(authClient);
