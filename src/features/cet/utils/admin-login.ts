/** Keep test/local visitors out of the production CMS. */
export function adminLoginUrl(siteUrl?: string): string {
  try {
    if (new URL(siteUrl ?? "").hostname === "ktcn.itup.io.vn") {
      return "https://admin-ktcn.itup.io.vn/login";
    }
  } catch {
    // An unset development origin uses the test CMS.
  }
  return "https://test-admin-ktcn.itup.io.vn/login";
}
