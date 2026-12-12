const fs = require("fs");
const path = require("path");

if (process.platform === "win32") {
  const jbrBin = "C:\\Program Files\\Android\\Android Studio\\jbr\\bin";
  if (fs.existsSync(jbrBin) && !(process.env.PATH || "").includes(jbrBin)) {
    process.env.PATH = `${jbrBin}${path.delimiter}${process.env.PATH || ""}`;
  }
}

process.env.MONGOMS_DOWNLOAD_DIR = "D:\\mongodb-binaries";
process.env.MONGOMS_STORAGE_ENGINE = process.env.MONGOMS_STORAGE_ENGINE || "wiredTiger";
process.env.PHONE_EMAIL_CLIENT_ID = process.env.PHONE_EMAIL_CLIENT_ID || "test_phone_email_client_id";
process.env.PHONE_EMAIL_API_KEY = process.env.PHONE_EMAIL_API_KEY || "test_phone_email_api_key_secret_placeholder";
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || "nuk_rentserve_test_access_token_secret_key_2026";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "nuk_rentserve_test_refresh_token_secret_key_2026";

module.exports = {
  testEnvironment: "node",
  testTimeout: 120000
};
