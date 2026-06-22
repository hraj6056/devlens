import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

/**
 * Launch headless Chromium. On Vercel/Lambda use the bundled @sparticuz/chromium
 * binary; otherwise honor PUPPETEER_EXECUTABLE_PATH if set (CI runners ship Chrome
 * at a known path), else fall back to puppeteer-core's channel resolution for a
 * locally installed Chrome. Server/Node only — requires serverExternalPackages in
 * the web app.
 */
export async function launchBrowser() {
  const onLambda = !!process.env.VERCEL || !!process.env.AWS_LAMBDA_FUNCTION_NAME;
  if (onLambda) {
    return puppeteer.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: true,
    });
  }
  const explicitPath = process.env.PUPPETEER_EXECUTABLE_PATH?.trim();
  if (explicitPath) {
    return puppeteer.launch({ executablePath: explicitPath, headless: true });
  }
  return puppeteer.launch({ channel: "chrome", headless: true });
}
