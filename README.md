# SAT plan

A study tracker: weekly checklist, scores, tactics, resources and a mistake log. Plain HTML, no build step.
Progress is kept on each device and synced through a private Google Sheet.

## Set up saving

1. Open https://script.new, replace the sample code with `google-script.gs`, and save.
2. Choose the function `setup` and press Run. Allow access when asked. The log shows a private code. It also creates a Google Sheet called "SAT plan progress".
3. Deploy, New deployment, Web app. Execute as: Me. Who has access: Anyone. Copy the address that ends in `/exec`.
4. Put that address in `config.js`.
5. On each device, open the site once with `#connect=YOUR-CODE` at the end of the address, or press "Save on all devices" and enter the code.

Never put the private code in this repository. To replace it, run `newCode` and connect each device again.

## What's hot?

`hot.json` holds the weekly update: `top` (three things to know), `pulse`, `items` (new picks) and `best` (tips that stay). A tip shows as Key when `by` lists two independent sources. Run `node check-hot.js` before publishing a change. Never add leaked or recalled test questions.

## Publish

Settings, Pages: deploy from the `main` branch, root folder.

## Hours log (Addy's Google Sheet)

`activities.html` shows her volunteer hours and can add or remove rows in her "Volunteer Hours Log" sheet. Until it is connected it shows a copy of the sheet from `hours.json`.

Her sheet belongs to her Google account, so the script has to be set up from that account:

1. Signed in as Addy, open the sheet, then Extensions, Apps Script. Replace the sample code with `hours-script.gs` and save.
2. Choose the function `setup` and press Run. Allow access when asked. The log shows a private code.
3. Deploy, New deployment, Web app. Execute as: Me. Who has access: Anyone. Copy the address that ends in `/exec`.
4. Put that address in `config.js` as `HOURS_URL`, so every device has it.
5. On each device, open a zone called "Taekwondo and volunteering" in the dashboard and enter the private code under "Connect to her sheet".

Never put the private code in this repository. To replace it, run `newCode` and connect each device again. New rows are written as plain text in the same six columns (Date, Start, End, Hours, Organization, Description).
