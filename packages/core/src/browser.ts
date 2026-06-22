import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

/**
 * Launch headless Chromium. On Vercel/Lambda use the bundled @sparticuz/chromium
 * binary; locally (and from @devlens/cli) use an installed Chrome via puppeteer-core's
 * channel resolution. Server/Node only — requires serverExternalPackages in the web app.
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
  return puppeteer.launch({ channel: "chrome", headless: true });
}
