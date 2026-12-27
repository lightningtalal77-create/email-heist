import { createApp } from "./app.ts";
import { Mailroom } from "./mail.ts";

const { AGENTBOXD_API_KEY, HOSTED_ON, PORT } = process.env;
const { server } = createApp({ mail: AGENTBOXD_API_KEY ? (onLetter) => Mailroom.connect(onLetter) : undefined, host: HOSTED_ON });

const port = Number(PORT) || 3000;
server.listen(port, () => console.log(`Email Heist on http://localhost:${port} | real email: ${AGENTBOXD_API_KEY ? "on" : "off"}`));
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => { server.closeAllConnections(); server.close(() => process.exit(0)); });
