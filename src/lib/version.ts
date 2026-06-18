/** App version + build commit, injected at build time via next.config `env`. */
export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "0.0.0";
export const GIT_SHA = process.env.NEXT_PUBLIC_GIT_SHA ?? "dev";

/** Display label, e.g. "v1.0.0 · a1b2c3d". */
export const VERSION_LABEL = `v${APP_VERSION} · ${GIT_SHA}`;
