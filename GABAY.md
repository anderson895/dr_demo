# Gabay sa setup: SRF to DR System

Tatlong bahagi: (A) API key, (B) Gmail script, (C) website sa Vercel. Mga 30 minuto lahat.

## A. Kumuha ng API key (para sa AI na bumabasa ng SRF)
1. Pumunta sa console.anthropic.com at mag-sign up.
2. Billing: maglagay ng credits (sapat na ang $5 para sa testing).
3. API Keys > Create Key. Kopyahin at itabi. Ito ang **API KEY**.
4. Gumawa rin ng sarili mong **SHEET KEY** (kahit anong lihim na salita, hal. `crown2026sheet`) at **ACCESS CODE** (password ng website, hal. `davin123`).

## B. Gmail script (sa Gmail na gagamitin mo sa test)
1. Pumunta sa sheets.new. Pangalanan ang Sheet na "SRF Inbox".
2. Sa menu: Extensions > Apps Script.
3. Burahin ang laman, i-paste ang buong laman ng `gmail-script/Code.gs`, tapos Save.
4. Sa kaliwa, i-click ang gear (Project Settings) > Script properties > Add:
   - `ANTHROPIC_KEY` = ang API KEY mo
   - `SHEET_KEY` = ang SHEET KEY mo
5. Balik sa Editor. Sa itaas, piliin ang function na `setup`, tapos Run. I-allow ang permissions (Advanced > Go to project > Allow).
6. Deploy > New deployment > gear > Web app.
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Deploy, tapos kopyahin ang **Web app URL**.

## C. Website sa Vercel
1. I-upload ang buong folder na ito sa bagong GitHub repo (puwedeng drag and drop sa github.com > New repository > uploading an existing file).
2. Sa vercel.com: Add New > Project > piliin ang repo > Import.
3. Bago i-Deploy, buksan ang **Environment Variables** at idagdag:
   - `ANTHROPIC_API_KEY` = API KEY
   - `APP_PASSCODE` = ACCESS CODE
   - `SHEET_URL` = Web app URL mula sa B6
   - `SHEET_KEY` = SHEET KEY
4. Deploy. Bubuksan mo ang link na ibibigay ng Vercel.

## D. Test
1. Mag-email sa sarili mo. Subject: **SRF test**. I-attach ang litrato ng SRF.
2. Maghintay ng hanggang 5 minuto (o sa Apps Script, piliin ang `processInbox` at Run).
3. Buksan ang website, ilagay ang ACCESS CODE sa kanang itaas, i-click ang **Refresh**.
4. Lalabas ang SRF sa "Incoming SRFs" na puno na ang DR.

Paalala: sa test, binabasa lang ang mga email na may "SRF" sa subject. Kapag kay Davin na, aayusin natin ito para tumugma sa email ng mga branch.
