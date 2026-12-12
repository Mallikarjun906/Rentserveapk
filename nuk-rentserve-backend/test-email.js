require("dotenv").config();

const BREVO_API_URL = "https://api.brevo.com/v3/account";

async function test() {
  const apiKey = String(process.env.BREVO_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error("BREVO_API_KEY is not configured in .env.");
  }

  const res = await fetch(BREVO_API_URL, {
    headers: {
      accept: "application/json",
      "api-key": apiKey
    },
    signal: AbortSignal.timeout(8000)
  });

  if (!res.ok) {
    throw new Error(`Brevo verification failed (${res.status}).`);
  }

  console.log("SUCCESS: Brevo API connectivity verified.");
}

test().catch((error) => {
  console.error("EMAIL CONFIG ERROR:", error.message);
  process.exit(1);
});