# Mehek store

A one-page store for Mehek scented hair ties, hosted on GitHub Pages. Orders from the form go into the **Mehek Orders** Google Sheet.

## Files
- `index.html`: the store page and order form
- `assets/`: product photos (the supplier's logo is blurred out)
- `apps-script/Code.gs`: the script that writes each order into the Google Sheet

## 1. Connect the form to the Google Sheet (one time)
1. Open the **Mehek Orders** sheet in Google Drive.
2. Go to **Extensions → Apps Script**.
3. Delete what's in `Code.gs`, paste in everything from `apps-script/Code.gs`, and click **Save**.
4. Click **Deploy → New deployment**. Set the type to **Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Click **Deploy**, allow the permissions Google asks for, and copy the **Web app URL** (it ends in `/exec`).
6. Open `index.html`, find `const SHEET_URL = "";` near the bottom, and paste the URL between the quotes.
7. In the same place, set `WHATSAPP_NUMBER` to your number with the country code, e.g. `919876543210`.

To check it's working, open the Web app URL in a browser. It should say "Mehek order form is connected."

If you change `Code.gs` later, use **Deploy → Manage deployments → Edit → New version**, so the URL stays the same.

## 2. Publish on GitHub Pages
1. Create a new repository on github.com (for example `mehek-store`).
2. Upload these files, or push them with git.
3. In the repository, open **Settings → Pages**, set Source to **Deploy from a branch**, choose **main** and **/ (root)**, then click **Save**.
4. After a minute the site is live at `https://<your-username>.github.io/mehek-store/`.

## Before going live
- Get the supplier's written permission to use their product photos, or replace them with your own.
- Change the prices in **both** `index.html` and `Code.gs` if you change them.
- Ad links: add tracking to the URL, e.g. `?utm_source=meta&utm_campaign=launch&utm_content=ad1`. It shows up in the Source column.
