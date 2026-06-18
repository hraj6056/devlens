import { describe, expect, it } from "vitest";
import { auditUrlSchema } from "./schema";

describe("auditUrlSchema", () => {
  it("prepends https:// when no protocol is given", () => {
    const result = auditUrlSchema.safeParse("example.com");
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toBe("https://example.com");
  });

  it("keeps an explicit protocol and trims whitespace", () => {
    const result = auditUrlSchema.safeParse("  https://vercel.com  ");
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toBe("https://vercel.com");
  });

  it("accepts http and https", () => {
    expect(auditUrlSchema.safeParse("http://example.com").success).toBe(true);
    expect(auditUrlSchema.safeParse("https://example.com").success).toBe(true);
  });

  it("rejects non-http(s) protocols", () => {
    expect(auditUrlSchema.safeParse("ftp://example.com").success).toBe(false);
    expect(auditUrlSchema.safeParse("javascript://alert(1)").success).toBe(false);
  });

  it("rejects an empty string", () => {
    expect(auditUrlSchema.safeParse("   ").success).toBe(false);
  });

  it.each([
    "http://localhost",
    "http://127.0.0.1",
    "http://10.0.0.5",
    "http://192.168.1.1",
    "http://172.16.0.1",
    "http://169.254.169.254", // cloud metadata endpoint
    "http://printer.local",
  ])("blocks SSRF target %s", (url) => {
    expect(auditUrlSchema.safeParse(url).success).toBe(false);
  });

  it("allows ordinary public hosts", () => {
    expect(auditUrlSchema.safeParse("https://react.dev").success).toBe(true);
    expect(auditUrlSchema.safeParse("https://sub.domain.example.org/path").success).toBe(true);
  });
});
