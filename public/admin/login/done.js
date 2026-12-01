// P-D9: the script of the Google sign-in result page (src/lib/admin/google.ts authPage). A same-origin file, so the
// CSP's script-src 'self' covers it and the page needs no inline script.
// Success: tell the login page (BroadcastChannel, plus a localStorage "storage" event as fallback), then close the
// popup. When the window cannot close (a full-page sign-in), go to /admin from this page: a navigation that starts on
// our own page sends the SameSite=Strict session cookie, which a redirect chain from accounts.google.com would not.
// Error: tell the login page, and show the message with a "סגירה" button (a full page goes back to the login page).
(function () {
  var main = document.querySelector("main[data-auth]");
  if (!main) return;
  var ok = main.getAttribute("data-auth") === "ok";
  var code = main.getAttribute("data-code") || "";
  if (!ok && !/^[a-z_]{1,20}$/.test(code)) code = "unavailable";
  var message = ok ? "signed-in" : "error:" + code;
  var fallback = ok ? "/admin" : "/admin/login?error=" + code;

  try {
    var channel = new BroadcastChannel("vacay-admin-auth");
    channel.postMessage(message);
    channel.close();
  } catch {
    // unsupported here: the other channel still answers
  }
  try {
    // The value changes every time, so the "storage" event fires in the login page even on a repeated result.
    localStorage.setItem("vacay-admin-auth", message + "|" + Date.now());
    localStorage.removeItem("vacay-admin-auth");
  } catch {
    // unsupported here: the other channel still answers
  }

  function finish() {
    window.close();
    // Still open: not a script-opened popup. Leave from this page.
    setTimeout(function () { location.replace(fallback); }, 300);
  }

  if (ok) finish();
  else {
    var button = document.getElementById("auth-close");
    if (button) button.addEventListener("click", finish);
  }
})();
