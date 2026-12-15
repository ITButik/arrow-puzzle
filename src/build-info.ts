// Filled in by the cloud build (GitHub Actions). Shows on the map and in Settings.
export const BUILD_NUMBER: string = import.meta.env.VITE_BUILD_NUMBER ?? 'dev';
export const BUILD_DATE: string = import.meta.env.VITE_BUILD_DATE ?? 'local';
export const APP_VERSION: string = import.meta.env.VITE_APP_VERSION ?? '0.1.0';
/** Test builds include the hidden developer menu. */
export const IS_TEST_BUILD: boolean = (import.meta.env.VITE_TEST_BUILD ?? 'true') === 'true';

export const VERSION_LABEL = `v${APP_VERSION} · build ${BUILD_NUMBER} · ${BUILD_DATE}`;

/** Public privacy policy page (GitHub Pages, from the docs/ folder). */
export const PRIVACY_POLICY_URL = 'https://itbutik.github.io/arrow-puzzle/privacy-policy.html';
