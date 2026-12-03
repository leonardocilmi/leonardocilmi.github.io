# Leonardo Cilmi Portfolio Static Export

This folder is the deployment-ready static copy. Serve it from the folder root with no build command.

Local test:

```sh
python3 -m http.server 3000
```

Known external references intentionally left:

- Social/profile links and the Google Drive case study link.
- Google Analytics / Google Tag Manager.
- Google WebFont loader for Open Sans.
- YouTube/Embedly embeds on art pages.
- Cloudflare Turnstile URL inside Webflow's exported JS, only used if a Webflow form/captcha path is invoked.
- The homepage Cilmi Sans teaser video still points at an older Webflow asset URL because that asset was not included in the export and returned 403 when fetched.


## LTK case study

The homepage links to `/ltk/`; `/ltk.html` serves the same password gate. The reel is intentionally public and unblurred. Case-study text is stored only in `protected/ltk.enc.json` in this deployment folder.

The editable source is `../leonardocilmi.webflow/ltk.html`, outside the public site root. After editing it, regenerate the encrypted payload and both lock routes:

```sh
read -s PAGE_PASSWORD
export PAGE_PASSWORD
node tools/lock-meta.mjs ../leonardocilmi.webflow/ltk.html ltk
unset PAGE_PASSWORD
```

Use the shared portfolio password. Never put the password or the plaintext case study in the deployment folder. The existing Meta invocation remains supported.
