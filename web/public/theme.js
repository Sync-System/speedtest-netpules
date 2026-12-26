// Loaded in <head> before the page paints, so someone who chose light mode
// doesn't see a dark flash. A separate file because the CSP blocks inline scripts.
try {
  if (localStorage.getItem("speedtest4u.theme") === "light") {
    document.documentElement.setAttribute("data-theme", "light");
  }
} catch {
  // Storage is blocked: the dark default applies.
}
