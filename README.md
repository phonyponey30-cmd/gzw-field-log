# Lamang Field Log

A phone-first progress tracker for **Gray Zone Warfare**, with military styling and a colour theme for each of the three PMC factions: LRI, MSS and CSI.

## Features
- **HQ:** callsign dog tag, operator level, wipe number, money balance, survival rate, kills and tasks completed
- **Vendors:** loyalty level (1–5) and tasks done / total for Handshake, Gunny, Lab Rat, Banshee, Artisan and Turncoat
- **Ops:** log each deployment with area, outcome (EXFIL / KIA / MIA), kills, mode and notes
- **Hideout:** Utility Room, Laboratory and Electronics Workshop levels (1–3), generator power, a tick-list of every station, and your own extra stations
- **Items:** searchable list of weapons (49), ammo (64), medical, gear, food and attachments; mark each as WANT or OWN, and add anything missing
- **Goals:** checklist for tasks, gear and keys, with a wipe reset that keeps your deploy history
- **Separate records per faction:** LRI, MSS and CSI each keep their own callsign, level, wipe, balance, vendors, deploy log and goals
- Installable on your home screen and works offline. Progress is saved on your device.

## GZMC verification
The app is locked to verified members of the Gray Zone Masters Community Discord. People sign in with Discord, and the app checks they're in the server and have the Verified role.

To switch it on, fill in the four values at the top of `gate.js`:
- `CLIENT_ID`: Discord Developer Portal → your app → OAuth2 → Client ID
- `GUILD_ID`: right-click the GZMC server → Copy Server ID (needs Developer Mode on)
- `VERIFIED_ROLE_ID`: Server Settings → Roles → right-click Verified → Copy Role ID
- `INVITE_URL`: your server invite link

In the Developer Portal, under OAuth2 → Redirects, add `https://phonyponey30-cmd.github.io/gzw-field-log/`.
While `CLIENT_ID` is empty the lock is off. Each check lasts 7 days, then people are asked to verify again.

## Run it on your phone (GitHub Pages)
1. In this repo go to **Settings → Pages**.
2. Under *Build and deployment* choose **Deploy from a branch**, branch `main`, folder `/ (root)`, then **Save**.
3. Open the Pages link on your phone.
   - **iPhone (Safari):** Share → *Add to Home Screen*
   - **Android (Chrome):** ⋮ menu → *Install app* / *Add to Home screen*

Note: GitHub Pages on a private repo needs a paid GitHub plan. If you're on the free plan, make the repo public first, or just open `index.html` directly.

Fan-made. Not affiliated with MADFINGER Games.
