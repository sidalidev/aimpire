# Threat model

**Protected**: what your sessions say (titles, requests, replies, project names and paths). They never leave the Mac in
clear. The sync chain encrypts the published state end to end (AES-256-CBC with HMAC-SHA256, keys derived from a
128-bit secret that only the Mac and your paired phones know, `docs/SYNC.md`).

**Against whom**: the relay and its host, anyone on the network between your devices and the relay, a phone that is
not paired, and screen sharing (discreet mode removes names, paths and titles before display and before encryption).

**Not protected**:
- The relay sees a random chain id, message sizes, times and your IP address while connected. Traefik on the server may
  log IP addresses. Sizes are padded to 16 KiB steps, not hidden.
- Anyone who reads the 12 words, the link or the QR code gets the Empire. They are hidden by default on the Mac.
- On the Mac, the chain secret is stored in `config.json` (mode 0600), not in the Keychain. On Android, in the app's
  private storage, not in the Keystore. Malware running as you can read both.
- Session logs in `~/.claude` are readable by any program running as you. AImpire only reads them.
- Detailed voices, when you turn them on, send short sentences to ElevenLabs.
- Updates: on the Mac, each manifest entry is signed with an offline key (RSA 3072, PKCS#1 v1.5 with SHA-256, the
  public key is built into the app) and the zip must match the signed SHA-256, so a compromised server cannot announce
  its own zip. It can still withhold updates or replay an older signed entry, which the app ignores unless it is newer
  than the installed version. The release notes shown in the tooltip are not signed. The Mac app itself is signed ad
  hoc, so macOS adds no guarantee of its own. On Android, the OS refuses an update signed by another certificate.

**Post-quantum**: symmetric cryptography only (AES-256, HMAC-SHA256, 128-bit secret), no key exchange to break.

**Cyber Resilience Act**: free, non-commercial and not distributed on a market; outside its scope for now.
