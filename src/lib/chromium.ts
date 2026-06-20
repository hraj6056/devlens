import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

/**
 * Launch headless Chromium for server routes. On Vercel/Lambda use the bundled
 * @sparticuz/chromium binary; locally use an installed Chrome via puppeteer-core's
 * channel resolution. Requires the Node runtime + serverExternalPackages.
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
