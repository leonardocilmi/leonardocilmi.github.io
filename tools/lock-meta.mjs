#!/usr/bin/env node
import { createCipheriv, pbkdf2Sync, randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

const page = process.argv[3] || "meta";
if (!["meta", "ltk"].includes(page)) {
  console.error("Supported pages: meta, ltk.");
  process.exit(1);
}
const password = process.env.PAGE_PASSWORD || process.env.META_PAGE_PASSWORD;
const sourcePath = process.argv[2] || `${page}.html`;
const payloadPath = `protected/${page}.enc.json`;
const lockPagePath = `${page}.html`;
const cleanLockPagePath = `${page}/index.html`;

if (!password) {
  console.error("Set PAGE_PASSWORD (or META_PAGE_PASSWORD) before running this script.");
  process.exit(1);
}

function toBase64(value) {
  return Buffer.from(value).toString("base64");
}

function buildLockPage() {
  return `<!DOCTYPE html><!--  Static lock page generated from the Webflow export.  -->
<html data-wf-page="6246213970916e3f6e1db2d5" data-wf-site="5db20e130ef7f30799118140">
<head>
  <meta charset="utf-8">
  <script>document.documentElement.classList.add("access-pending");</script>
  <style>
    html.access-pending, html.access-pending body { background: #0b0b0b !important; }
    html.access-pending .utility-page-wrap { visibility: hidden; }
  </style>
  <link href="/css/page-transitions.css?v=2" rel="stylesheet" type="text/css">
  <script src="/js/page-transitions.js?v=2"></script>
  <title>Leonardo Cilmi</title>
  <meta content="Leonardo Cilmi - Product Designer" name="description">
  <meta content="Leonardo Cilmi" property="og:title">
  <meta content="Leonardo Cilmi - Product Designer" property="og:description">
  <meta content="Leonardo Cilmi" property="twitter:title">
  <meta content="Leonardo Cilmi - Product Designer" property="twitter:description">
  <meta property="og:type" content="website">
  <meta content="summary_large_image" name="twitter:card">
  <meta content="width=device-width, initial-scale=1" name="viewport">
  <link href="/css/normalize.css" rel="stylesheet" type="text/css">
  <link href="/css/webflow.css" rel="stylesheet" type="text/css">
  <link href="/css/leonardocilmi.webflow.css?v=20261203-single-row-nav" rel="stylesheet" type="text/css">
  <link href="https://fonts.googleapis.com" rel="preconnect">
  <link href="https://fonts.gstatic.com" rel="preconnect" crossorigin="anonymous">
  <script src="https://ajax.googleapis.com/ajax/libs/webfont/1.6.26/webfont.js" type="text/javascript"></script>
  <script type="text/javascript">WebFont.load({  google: {    families: ["Open Sans:300,300italic,400,400italic,600,600italic,700,700italic,800,800italic"]  }});</script>
  <script type="text/javascript">!function(o,c){var n=c.documentElement,t=" w-mod-";n.className+=t+"js",("ontouchstart"in o||o.DocumentTouch&&c instanceof DocumentTouch)&&(n.className+=t+"touch")}(window,document);</script>
  <link href="/images/favicon.png" rel="shortcut icon" type="image/x-icon">
  <link href="/images/webclip.png" rel="apple-touch-icon">
  <script>
document.addEventListener("DOMContentLoaded", function(){
  var videos = document.querySelectorAll("video");
  videos.forEach(function(video){
    video.volume = 0;
    video.muted = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("muted", "muted");
  });
  if (videos[0]) {
    var playPromise = videos[0].play();
    if (playPromise && playPromise.catch) {
      playPromise.catch(function(){});
    }
  }
});
  </script>
  <link href="/css/video-playback.css?v=1" rel="stylesheet" type="text/css">
  <script src="/js/video-playback.js?v=4" defer></script>
  <script src="/js/protected-access.js?v=1"></script>
</head>
<body class="body-5">
  <div class="utility-page-wrap">
    <div class="utility-page-content w-password-page w-form">
      <form id="meta-lock-form" name="meta-lock-form" data-name="Meta Lock Form" class="utility-page-form w-password-page">
        <div class="div-block-3 newlock">
          <div class="div-block-3 newlock">
            <div class="text">
              <div class="lockbg lockpage"><img src="/images/lock.png" loading="lazy" width="24" alt="" class="lockicon"></div>
              <a href="#" class="nav-item newlock">Protected page</a>
              <div class="bio-text newlock">Reach out for access</div>
            </div>
          </div>
        </div><input class="pwfield w-password-page w-input" maxlength="256" name="pass" data-name="field" placeholder="Password" type="password" id="field" autocomplete="current-password"><input type="submit" data-wait="Please wait..." class="submit-button w-password-page w-button" value="Enter">
        <a href="/index.html" class="returnhometext cs small-lock-page">&larr;</a>
        <a href="mailto:leonardocilmi@gmail.com?subject=Hi" class="button-2 w-button">Request Access</a>
        <div class="error-message w-password-page w-form-fail" aria-live="polite">
          <div class="text-block-5">Incorrect password. Please try again.</div>
        </div>
      </form>
    </div>
    <div data-poster-url="/videos/flareweb2-poster-00001.jpg" data-video-urls="/videos/flareweb2-transcode.mp4,/videos/flareweb2-transcode.webm" data-autoplay="true" data-loop="true" data-wf-ignore="true" class="background-video w-background-video w-background-video-atom"><video id="meta-lock-background-video" autoplay loop style="background-image:url(&quot;/videos/flareweb2-poster-00001.jpg&quot;)" muted playsinline data-wf-ignore="true" data-object-fit="cover">
        <source src="/videos/flareweb2-transcode.mp4" data-wf-ignore="true">
        <source src="/videos/flareweb2-transcode.webm" data-wf-ignore="true">
      </video></div>
  </div>
  <script src="/js/jquery-3.5.1.min.js" type="text/javascript" integrity="sha256-9/aliU8dGd2tb6OSsuzixeV4y/faTqgFtohetphbbj0=" crossorigin="anonymous"></script>
  <script src="/js/webflow.js" type="text/javascript"></script>
  <script>
(function(){
  var form = document.getElementById("meta-lock-form");
  var input = document.getElementById("field");
  var button = form.querySelector("input[type='submit']");
  var error = document.querySelector(".error-message");
  var errorText = document.querySelector(".text-block-5");
  var encoder = new TextEncoder();
  var decoder = new TextDecoder();
  var lockRoot = document.documentElement;

  function setError(message) {
    errorText.textContent = message || "Incorrect password. Please try again.";
    error.style.display = "block";
  }

  function clearError() {
    error.style.display = "none";
  }

  function fromBase64(value) {
    var binary = window.atob(value);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function addBaseHref(html) {
    if (/<base\\s/i.test(html)) {
      return html;
    }
    return html.replace(/<head(\\s[^>]*)?>/i, function(match) {
      return match + "\\n  <base href=\\"/\\">";
    });
  }

  async function passwordMaterial(password) {
    return window.crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      "PBKDF2",
      false,
      ["deriveKey"]
    );
  }

  async function deriveKey(material, salt, iterations) {
    return window.crypto.subtle.deriveKey(
      { name: "PBKDF2", hash: "SHA-256", salt: salt, iterations: iterations },
      material,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );
  }

  async function unlock(material, remember) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error("This browser cannot unlock the protected page.");
    }

    var response = await fetch("/${payloadPath}", { cache: "no-store" });
    if (!response.ok) {
      throw new Error("The protected page could not be loaded.");
    }

    var payload = await response.json();
    var salt = fromBase64(payload.salt);
    var iv = fromBase64(payload.iv);
    var data = fromBase64(payload.data);
    var key = await deriveKey(material, salt, payload.kdf.iterations);
    var decrypted = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv },
      key,
      data
    );

    // Persist only after a successful decryption, never the password itself.
    if (remember && window.PortfolioAccess) await window.PortfolioAccess.remember(material);

    var unlockedHtml = addBaseHref(decoder.decode(decrypted));
    // Carry the entrance state in the replacement document itself: unlocking uses
    // document.write, rather than a navigation with a new page lifecycle.
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      unlockedHtml = unlockedHtml.replace("<html", "<html data-page-entering");
      // Only a manual unlock needs to fade away the visible password form.
      if (remember) {
        var root = document.documentElement;
        window.getComputedStyle(root, "::after").opacity;
        root.classList.add("page-leaving");
        await new Promise(function(resolve) { window.setTimeout(resolve, 300); });
      }
    }

    document.open();
    document.write(unlockedHtml);
    document.close();
  }

  async function restoreAccess() {
    var restored = false;
    button.disabled = true;
    button.value = "Please wait...";
    try {
      var material = window.PortfolioAccess ? await window.PortfolioAccess.read() : null;
      if (material) {
        await unlock(material, false);
        restored = true;
      }
    } catch (error) {
      // A changed password invalidates remembered access; a network error does not.
      if (error.name === "OperationError") await window.PortfolioAccess.forget();
    } finally {
      button.disabled = false;
      button.value = "Enter";
      // Never reveal the gate on a successful restore, even during document replacement.
      if (!restored) {
        lockRoot.classList.remove("access-pending");
        input.focus({ preventScroll: true });
      }
    }
  }

  form.addEventListener("submit", async function(event) {
    event.preventDefault();
    clearError();

    if (!input.value) {
      setError("Enter the password to continue.");
      input.focus();
      return;
    }

    button.value = button.getAttribute("data-wait") || "Please wait...";
    button.disabled = true;

    try {
      await unlock(await passwordMaterial(input.value), true);
    } catch (error) {
      setError(error.message && error.message.indexOf("protected page") !== -1 ? error.message : "Incorrect password. Please try again.");
      button.value = "Enter";
      button.disabled = false;
      input.select();
      input.focus();
    }
  });
  restoreAccess();
})();
  </script>
  <script>
document.addEventListener("DOMContentLoaded", function(){
  var videos = document.querySelectorAll("video");
  videos.forEach(function(video){
    video.volume = 0;
    video.muted = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("muted", "muted");
  });
  if (videos[0]) {
    var playPromise = videos[0].play();
    if (playPromise && playPromise.catch) {
      playPromise.catch(function(){});
    }
  }
});
  </script>
</body>
</html>
`;
}

const plaintext = await readFile(sourcePath, "utf8");

if (/id="(?:meta|ltk)-lock-form"/.test(plaintext)) {
  console.error(`${sourcePath} already looks like the generated lock page.`);
  process.exit(1);
}

const salt = randomBytes(16);
const iv = randomBytes(12);
const iterations = 310000;
const key = pbkdf2Sync(password, salt, iterations, 32, "sha256");
const cipher = createCipheriv("aes-256-gcm", key, iv);
const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
const tag = cipher.getAuthTag();

const payload = {
  version: 1,
  cipher: "AES-256-GCM",
  kdf: {
    name: "PBKDF2",
    hash: "SHA-256",
    iterations
  },
  salt: toBase64(salt),
  iv: toBase64(iv),
  data: toBase64(Buffer.concat([encrypted, tag]))
};

await mkdir(dirname(payloadPath), { recursive: true });
await mkdir(dirname(cleanLockPagePath), { recursive: true });
await writeFile(payloadPath, `${JSON.stringify(payload, null, 2)}\n`);
let lockHtml = buildLockPage();
if (page === "ltk") {
  lockHtml = lockHtml
    .replaceAll("meta-lock", "ltk-lock")
    .replaceAll("Meta Lock Form", "LTK Lock Form")
    .replace('<title>Leonardo Cilmi</title>', '<title>LTK — Leonardo Cilmi</title>')
    .replace('<body class="body-5">', '<body class="body-5 ltk-lock">')
    .replace('</head>', '  <link href="/css/ltk.css" rel="stylesheet" type="text/css">\n</head>')
    .replace('>Protected page</a>', '>LTK</a>')
    .replace('placeholder="Password"', 'aria-label="Password" placeholder="Password"')
    .replaceAll('/videos/flareweb2-poster-00001.jpg', '/videos/ltk-reel-poster-v2.jpg')
    .replaceAll('/videos/flareweb2-transcode.mp4', '/videos/ltk-reel-v2.mp4')
    .replace(',/videos/flareweb2-transcode.webm', '')
    .replace('        <source src="/videos/flareweb2-transcode.webm" data-wf-ignore="true">', '');
} else {
  lockHtml = lockHtml
    .replaceAll('/videos/flareweb2-poster-00001.jpg', '/videos/FACEBOOK-VID-compressed-poster-00001.jpg')
    .replaceAll('/videos/flareweb2-transcode.mp4', '/videos/FACEBOOK-VID-compressed-transcode.mp4')
    .replaceAll('/videos/flareweb2-transcode.webm', '/videos/FACEBOOK-VID-compressed-transcode.webm');
}
await writeFile(lockPagePath, lockHtml);
await writeFile(cleanLockPagePath, lockHtml);

console.log(`Locked ${sourcePath} into ${payloadPath}.`);
