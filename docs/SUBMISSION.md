# Tessra: submission notes

Devpost text is filled in later. This file keeps what judges need to install and test Tessra.

Demo video (2 min): https://youtu.be/uxofXO8wTX0

## Install link (production)
[Install Tessra](https://developer.atlassian.com/console/install/df844327-1807-4ab7-ad82-a9a155cf3e36?signature=AYABeGdbnz6raLTSPBSLdZ3I8tMAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBEIp3w9GRW%2FaIC63%2FAom%2BLgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDLJ6hjDcYYZv5jMX8gIBEIA7sFLbwygeKD%2FtSacsbmgxYHIde0apac8aT9fi9i9u%2BDqHPISL1ROopuxYNIazCUxQEcEmsqBZswHH5DkAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFHbIr1dzAM3Z0iMkFdrdeeAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMPTENVrvU8SYUY0ZnAgEQgDtpSx1H2Kkj7bVcj5CE3qbj8tUJdB%2F5m%2BhyHz8ng1q%2FeAjW4mAqxfMTcI0kDSaOLdaownm2bL7EzMktMQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAb3mvcM2zXPJKFeVNZNjeuwAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwE1%2BlzSp1NOxVu6TUCARCAO8FuTJ6ncxmb91QiGL%2FJYtytiXmNJhtK6dpdeaABzGb687utoUt%2BAAjwAFq8qYTwibvgqfTvJfLWdCumAgAAAAAMAAAQAAAAAAAAAAAAAAAAAHAFC1xW4e0KQBqBmMJDx1D%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIEaRoM61wDSME8tGFACnnOL7iTin%2BcT2fhjAOla9T8YyPIQVC7lrDF7CXKWpxVeMgfnls0AbO0iCvINkJUg5QtOXU%3D&product=confluence&product=jira)

The link installs into Jira and Confluence (both are needed). If you click **Generate new link** in the developer console, this link stops working: update it here.

Verified Dec 1, 2026 on a fresh site (`tesssra-dev.atlassian.net`): Jira and Confluence both report "Installation successful".

## Judge setup (about 5 minutes)
1. Open the install link as a **site admin**. Install into **Jira**, then open the link again and install into **Confluence**.
   - If the Jira install fails on the first try, click **Install** again.
2. In Jira, create a service project from the **Finance service management** template (any name, e.g. key `FHD`).
3. In Confluence, create a space for proof packs (any name, e.g. key `FIN`).
4. Open **Tessra setup**: Jira ⚙ (Settings) → **Apps** → **Tessra setup** in the left sidebar, or go straight to
   `https://<your-site>.atlassian.net/jira/settings/apps/df844327-1807-4ab7-ad82-a9a155cf3e36/090f67dc-cbfd-4a31-9aca-96b0c9d32f2d`
   (app ID / production environment ID; replace `<your-site>`). Click **Allow access**, pick the project and the space, **Save settings**, then **Load demo data**.
5. Open the Northwind request → **Tessra** panel → "they never asked" → see "nice catch". Open the Brightline request → "they confirmed it" → approve → "matched" → **get the proof pack**.
6. Optional: Jira → **Apps** → **Tessra payment run** → **Try demo payments**.
7. Optional (sites with Rovo Chat): **Chat** → agent selector → **Browse agents** → enable **Tessra** → ask "Why was this request flagged?".

Tessra works fully without Rovo. Rovo only explains.

## Links
- Demo video (2 min): https://youtu.be/uxofXO8wTX0
- Privacy: `PRIVACY.md` (also published as a public gist)
- Code: https://github.com/Veetor4x/tessra (public at submission)
