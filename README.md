<div align="center">

<img src="docs/logo.png" width="112" alt="ZCashflow logo" />

# ZCashflow

**Your finances. Local, private, on all your devices.**

A local-first personal finance app for Windows, macOS, Linux, Android and iPhone –
no cloud, no account, no tracking. Your devices sync with each other, end-to-end
encrypted, over your own Wi-Fi.

<p>
  <a href="https://github.com/TheHolyOneZ/ZCashflow/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/TheHolyOneZ/ZCashflow?style=flat-square&color=14b8a6&label=release"></a>
  <a href="LICENSE"><img alt="License: GPL-3.0" src="https://img.shields.io/badge/license-GPL--3.0-14b8a6?style=flat-square"></a>
  <img alt="Platforms" src="https://img.shields.io/badge/platforms-Windows%20%7C%20macOS%20%7C%20Linux%20%7C%20Android%20%7C%20iOS-0f766e?style=flat-square">
  <img alt="Languages" src="https://img.shields.io/badge/languages-9-0f766e?style=flat-square">
  <a href="https://ko-fi.com/theholyonez"><img alt="Support on Ko-fi" src="https://img.shields.io/badge/Ko--fi-support-ff5e5b?style=flat-square&logo=ko-fi&logoColor=white"></a>
</p>

<p>
  <a href="#-download"><b>Download</b></a> ·
  <a href="#-features"><b>Features</b></a> ·
  <a href="#-installation"><b>Installation</b></a> ·
  <a href="#-iphone--ipad-ios"><b>iPhone guide</b></a> ·
  <a href="#-sync-between-devices"><b>Sync</b></a> ·
  <a href="#-build-from-source"><b>Build from source</b></a> ·
  <a href="#-faq--troubleshooting"><b>FAQ</b></a> ·
  <a href="https://zsync.eu/zcashflow/"><b>Website</b></a>
</p>

<img src="docs/screenshots/dashboard.png" alt="ZCashflow overview with balance forecast, insights and monthly figures" width="100%" />

</div>

---

## Contents

- [What's new in 1.8.16](#-whats-new-in-1816)
- [Why ZCashflow?](#-why-zcashflow)
- [Features](#-features)
- [Screenshots](#-screenshots)
- [Download](#-download)
- [Installation](#-installation)
  - [Windows](#-windows) · [macOS](#-macos-apple-silicon) · [Linux](#-linux) · [Android](#-android) · [iPhone & iPad](#-iphone--ipad-ios)
  - [Verify your download](#-verify-your-download)
- [First steps](#-first-steps)
- [Sync between devices](#-sync-between-devices)
- [Receipts, OCR & local AI](#-receipts-ocr--local-ai)
- [Your data](#-your-data)
- [Keyboard shortcuts](#-keyboard-shortcuts)
- [Build from source](#-build-from-source)
- [FAQ & troubleshooting](#-faq--troubleshooting)
- [Contributing](#-contributing)
- [License, author & support](#-license-author--support)

---

## 🆕 What's new in 1.8.16

- **Search across all months** (#69) – searching in the month view finds transactions from any month. *Search in* switches between all time and the month on screen, and clearing the search brings the month back.
- **The time stays with Create more** (#67) – the next transaction keeps the time you picked. Optional: *Settings → Amounts & transactions → Time on other dates* fills in the current time for other dates too.
- **Balances in two lines on phones** (#70) – *Carried over* and the balance have a line each in every month.
- **Your currency in the settings preview** (#68) – the preview under *Appearance* no longer always shows euros. Duplicating an entry in a currency without decimals, such as JPY, also keeps its amount.

No database or sync schema change – 1.8.15 and older 1.7/1.8 devices still sync.

### 1.8.15

- **Edited payments stay edited** (#66) – a recurring payment you changed or deleted on one device no longer comes back with the planned amount when another device books it later and then syncs. The same goes for deposit interest, and for payments whose plan was changed or deleted before they were due.
- **More menu on phones** (#65) – *Search* sits a bit higher, away from the *More* tab.

No database or sync schema change – 1.8.14 and older 1.7/1.8 devices still sync. Update all of them, since an older device can still undo an edit this way.

### 1.8.14

- **Main + sub without the extra column** (#14) – with *Category columns → Main + sub* the export has `main_category` and `subcategory` only, without `category` next to them. The CSV import reads both columns and puts every entry back into its subcategory.
- **No more search panel by accident** (#65) – on phones a quick second touch after tapping *More* no longer opens the search instead of the menu.

No database or sync schema change – 1.8.13 and older 1.7/1.8 devices still sync.

### 1.8.13

- **Categories fold out in the transaction form** (#63) – the category field lists main categories first. Tap one to unfold its subcategories, or pick it on its own with the *no subcategory* entry. With more than a few categories there's a search field too.
- **Statistics for any date range** (#64) – *Statistics* has a third period, *Custom*, with a start and end date. The arrows move the range by its own length.
- **Carried over and end balance in the export** (#61) – optional, under *Settings → Data* and in the export dialog: an exported month starts with what was carried over and ends with the balance at its end, so it adds up in the spreadsheet. Importing the file skips both rows.
- **What's already booked this month** (#62) – the Outlook's month plan shows *Already received this month* and *Already spent this month* above *Balance today*. Both are already part of the balance, which is why *Expected income* only counts what's still to come.

No database or sync schema change – 1.8.12 and older 1.7/1.8 devices still sync.

### 1.8.12

- **简体中文** (#60) – ZCashflow now speaks Simplified Chinese. Pick *中文* under *Settings → General → Language* or during setup. Translated by Vannnesa, thank you.

No database or sync schema change – 1.8.11 and older 1.7/1.8 devices still sync.

### 1.8.11

- **One-time plans** (#59) – *Outlook → One-time plans → New plan*: a single income or expense you expect, like a cash-on-delivery order or a refund. It counts in the forecast and the month plan but doesn't touch any balance until you choose *Mark as done*, which books it with the date and amount you enter.
- **Credit limit for cards** (#54) – a credit card account can have a *Credit limit*. The account list shows how much of it is used, what's still available and when the card is over the limit. The balance stays what you owe, so net worth is right.
- **Every icon to choose from** (#55) – the icon picker for categories, goals and now accounts has a *More icons* button with the full icon set of about 1,900 icons and a search by name.
- **Book a reached savings goal** – *Savings goals → Book as transaction* turns what you saved into an expense with the goal's name, amount and account, and archives the goal.
- **35 category colors** (#56) – seven color groups with five shades each, from light to dark. All earlier colors are still there.
- **Status bar on phones** (#57) – content no longer scrolls under the Android or iPhone status bar.
- **Deposits on narrow phones** (#58) – the deposit row uses the full width instead of squeezing its details into a narrow column.

Database migration 012 adds the account icon and the credit limit. 1.8.10 and older 1.7/1.8 devices still sync, they just don't show the account icon or the limit, and editing an account there keeps both. A category icon picked from the full set shows as an empty circle on those devices until they're updated. One-time plans reach older devices as recurring payments that run once and wait for confirmation.

### 1.8.10

- **Deposits with interest** (#52) – *Accounts → Deposits → New deposit*: pick the deposit account, the rate per year and when interest is paid (monthly, quarterly, yearly or at the end). ZCashflow books the interest on each payment date, calculated day by day from the balance. With *Add interest to the deposit* it is capitalized, otherwise it goes to another account. Upcoming interest shows up in the Outlook.
- **Extend or close a deposit early** (#52) – *Extend* starts a new term from the end date with its own rate. *Close early* recalculates the whole term at the rate for early closure, often 0 %, books the difference and shows it before you confirm. *Reopen* undoes it.
- **Your own account order** (#53) – drag an account on the *Accounts* page by its handle, or use *Move up* / *Move down* in the right-click menu. The order is used in every account list and syncs to your other devices.

Database migration 011 adds deposits and the account order. 1.8.9 and older 1.7/1.8 devices still sync, but they keep the old account order and don't show deposits. Interest booked on an updated device reaches them as normal income.

### 1.8.9

- **Thousands separators while typing** (#50) – optional, under *Settings → Amounts & transactions*: amounts like *1.250.000* are easy to read as you enter them.
- **Pick a description in the search** (#51) – optional, same place: the Transactions search lists matching descriptions, and picking *Uber home* shows only *Uber home*, not *Uber office* or *Uber park*.
- **Large amounts fit** (#49) – the amount in the transaction form has its own row on the computer too, and long numbers no longer get cut off.

No database or sync schema change – 1.8.8 and older 1.7/1.8 devices still sync.

### 1.8.8

- **Account for new transactions** (#46) – *Settings → Amounts & transactions*: first account (as before), last used, or a fixed account.
- **Back button on Android** (#48) – closes the open dialog or menu first and goes back through your pages; the app only closes from the first page.
- **Outlook on small phones** (#47) – the header, filter and forecast controls fit on narrow screens, and chart axes make room for long labels such as *140,0 тыс. ₽*.

No database or sync schema change – 1.8.7 and older 1.7/1.8 devices still sync.

### 1.8.7

- **Delete booked receipts** (#45) – right-click or long-press a receipt under *Recently booked* or in a transaction, or open it, and choose *Delete*. *Remove from transaction* puts it back into the inbox.
- **Receipts of deleted transactions** (#45) – they now go back to the receipt inbox instead of staying behind without a title. Receipts left over from earlier versions show up there too. If you'd rather delete them together with the transaction, turn on *Settings → Amounts & transactions → Delete receipts with their transaction*.

No database or sync schema change – 1.8.6 and older 1.7/1.8 devices still sync.

### 1.8.6

- **See what moves the balance** (#42) – hovering a day on the Outlook chart lists every entry of that day with its effect, including transfers and entries booked ahead, the change from the day before, and the estimated everyday spending. Long days end in *+N more* with their total.
- **One account filter for the whole Outlook** (#42) – the account picker now also filters the month plan, the calendar and the planned payments, transfers in and out included.
- **Enter no longer loops on the category** (#39) – a category that a saved description already filled in is skipped, and phones follow the same Enter order as the computer.
- **Skip From / To** (#41) – optional, under *Settings → Amounts & transactions* when Enter moves to the next field.
- **Clearer multi-select bar** (#38) – accent border, visible selection boxes, and room so it no longer covers the last entries.
- **Autofill for the app lock** (#43) – password managers like KeePassDX can recognise the password fields.

No database or sync schema change – 1.8.5 and older 1.7/1.8 devices still sync.

### 1.8.5

- **Transfers between currencies** (#34) – a transfer from a RUB account to a BYN account now asks for the *amount received*. The target account is credited with what actually arrived, and the form shows the rate (*1 RUB = 0.037 BYN*). Nothing is converted automatically, and ZCashflow still doesn't go online for exchange rates.
- **Sync on Android 17** (#35) – Android 17 blocks local-network access unless the app has the new *Nearby devices* permission. ZCashflow now asks for it and starts sync as soon as it's allowed, so devices find each other again. If you denied it, *Devices & sync* says so – allow it under *Settings → Apps → ZCashflow → Permissions → Nearby devices*.
- **Amount fields select their value on focus** (#36) – typing replaces the amount instead of adding to it.

Older 1.7/1.8 devices still sync. Update all of them if you use transfers between different currencies, since older versions credit the sent amount.

### 1.8.4

- **Русский** – ZCashflow is now available in Russian, including the Windows installer. Amounts and dates follow Russian conventions (*1 234,56 ₽*, *9 нояб. 2026 г.*), and choosing Russian in the welcome wizard suggests RUB as the currency.
- **The currency chosen at the start sticks** – picking a currency in the welcome wizard without entering a starting cash amount left the built-in *Cash* account in EUR, so the app kept showing EUR. The account now takes the chosen currency.
- **Bank exports in more languages** – the CSV import recognises Russian column names (*Дата операции*, *Сумма*, *Описание* …) and accented ones like *Libellé*, *Categoría* or *Açıklama*. Duplicate detection no longer mixes up entries whose descriptions use non-Latin letters.
- **Quick entry** understands *сегодня*, *вчера*, *позавчера* and amounts with ₽ or *руб*.

No database or sync schema change – 1.8.3 and older 1.7/1.8 devices still sync.

### 1.8.3

- **Take photo opens the camera on Android** – *Take photo* on the receipts and overview pages opened the file manager instead of the camera. It now starts the phone's camera app directly. ZCashflow doesn't need its own camera permission for that.
- **Jump to the top or bottom** – <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>↑</kbd>/<kbd>↓</kbd>, <kbd>Home</kbd>/<kbd>End</kbd> and <kbd>Page Up</kbd>/<kbd>Page Down</kbd> scroll the current page, even when nothing on it has focus. They're listed under *Keyboard shortcuts* (<kbd>?</kbd>).

No database or sync schema change – 1.8.2 and older 1.7/1.8 devices still sync.

### 1.8.2

- **Time picker** – the clock icon in every time field opens a picker: tap the hour and minute, fine-tune by a minute, or take the current time. Typing still works.
- **12-hour format, if you want it** – *Settings → Amounts & transactions → Time format*. 24-hour stays the default.
- **Statistics remembers where you were** – when you open a category's transactions and come back, the month or year, the tab and the unfolded categories are still there.

No database or sync schema change – 1.8.1, 1.8.0 and 1.7.0 devices still sync.

### 1.8.1

- **Restore backup** – *Settings → Data → Restore backup* puts a saved backup back, on desktop and on phones. You pick the file, see how many entries and accounts it holds and which period it covers, and confirm; by default the current data is saved first. Encrypted backups (`.zcvault`) ask for their password. The device keeps its own password and pairings, and paired devices take over the restored data with the next sync.
- **Clearer backups** – the settings now say what a backup contains (no receipt photos) and that backups made with a password are encrypted. After saving, a message says where to restore it.
- **Sync no longer gets stuck** – a device could connect and drop again every few seconds without syncing anything, when a category had been changed after the entries that use it. Such changes are now applied in any order, and a single faulty entry no longer blocks the rest.

No sync schema change – 1.8.0 and 1.7.0 devices still sync.

### 1.8.0

- **Password protection with encryption** – under *Settings → Security* you can protect a device with a password. The database and all receipt photos on that device are then stored encrypted (XChaCha20-Poly1305, key derived with Argon2id) and the app asks for the password when it starts. It can also lock itself after a few minutes without use or as soon as it goes to the background, and *Lock now* is one click away in the title bar.
- **Per device, never synced** – every device has its own password or none. Paired devices keep syncing as before; the password itself never leaves the device.
- **Forgot the password?** – there is no way to recover it, but the lock screen can reset the device. Pair it again afterwards to get your data back from another device.
- **Balances before a correction** – months before a *Correct balance* (or an import that kept today's balances) now show their real balance and carried-over value, counted back from the corrected amount, instead of repeating the corrected amount. The month of the correction says so.

No sync schema change – 1.7.0 devices still sync.

### 1.7.0

- **Change several entries at once** – right-click (long-press on the phone) a transaction and choose *Select*, or <kbd>Ctrl</kbd>/<kbd>⌘</kbd>-click and <kbd>Shift</kbd>-click. Then change the category, date or account of all selected entries, or delete them.
- **Create more** – tick *Create more* in the new-transaction dialog to save and start the next entry right away.
- **Enter moves to the next field** – optional, under *Settings → Amounts & transactions*: Enter goes from amount to description, category (if none is chosen yet) and *From / To*, then to *Save*; *Skip From / To* leaves that field out. <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Enter</kbd> always saves. The default stays as before.
- **Swipe between months** – on phones and touch screens, swipe left or right in the transactions list or on *Statistics* to change the month.
- **Categories as JSON** – export all categories with subcategories, icons and colors to a JSON file, or import a whole category tree from one on the *Categories* page. Existing categories are matched by name, and a preview shows what will change.
- **Closing on Windows** – the close button leaves full screen and quits the app in one click.

No database or sync schema change – 1.6.0 devices still sync.

### 1.6.0

- **Statistics** – a new page shows where your money went and where it came from: expenses and income per category for a month or a year, with a donut chart and categories ranked by amount. Tap a main category to fold out its subcategories, or open the matching transactions.
- **Faster category filter** – the category filter in the transactions list has *Expenses* / *Income* tabs, shows the amount of every category for the current period, folds out subcategories and lets you pick several categories at once.
- **Your own category order** – drag a category onto the upper or lower edge of another one to place it there, or use *Move up* / *Move down* in the right-click menu. The order is used everywhere you pick a category and syncs to your other devices.
- **Export for spreadsheets** – two new options under *Settings → Data* and in the export dialog: expenses as positive amounts instead of with a minus, and separate *main_category* / *subcategory* columns for filters and pivot tables. The defaults stay as before.

The database gets one new optional column for the category order; the sync schema stays the same, so 1.5.0 devices still sync – they just keep their own order.

### 1.5.0

- **Safer pairing** – the pairing code now comes with a clear warning: only pair your own devices, because paired devices share all data and unpairing doesn't separate it again.
- **Choose the role while pairing** – decide right next to the code whether the new device gets *Full access*, *Read only* or *Receipts only*.
- **Really hidden** – with *Visible on the network* turned off, a device no longer answers network searches or pairing requests from other devices. Paired devices keep syncing, and while you show a pairing code it is findable for the pairing.

No database or sync schema change – 1.4.0 devices still sync.

### 1.4.0

- **Every currency** – all ISO currencies (e.g. LKR, INR, PKR) for accounts and the default currency, with their names.
- **Switch currency** – when you change the default currency and all accounts use one other currency, ZCashflow offers to switch accounts and all entries to the new one. Amounts stay the same.
- **Overview in the right currency** – the total balance and forecast follow the currency your accounts actually use, and accounts in other currencies are listed below the total.
- **Month view with carry-over** – ◀ month ▶ in the transactions list, the balance carried over from before the period and the balance at its end.
- **Suggestions while typing** – the description field suggests earlier descriptions, most used first, and fills in their category.
- **New settings** under *Settings → Amounts & transactions*: hide the currency symbol when you only use one currency, show expenses in red without a minus, and open transactions with the current month. The defaults stay as before.
- **Sync troubleshooting** for Windows, macOS, Linux, Android and iPhone on *Devices & sync*, with copyable firewall commands.

No database or sync schema change – 1.3.0 devices still sync.

See [changelog.md](changelog.md) for the full change list.

---

## 💡 Why ZCashflow?

|  |  |
|---|---|
| 🔒 **Private by design** | Everything is stored in a local SQLite database on your device. There is no server, no account, no analytics, no ads. |
| 🔁 **All your devices, in sync** | PC, laptop and phone sync live and end-to-end encrypted (Noise protocol) – only inside your own network, never through a cloud. |
| 🔮 **Knows what's coming** | Recurring payments, installments and savings goals feed a forecast: how much you'll have at the end of the month and how much you can safely spend per day. |
| 🧾 **Receipts that type themselves** | Snap a receipt – date, total and merchant are recognized on the device. Optionally refined by a local AI model. |
| ⚡ **Two minutes a day** | The *Simple* view is built for a daily routine: enter today's spending, drop today's receipts, done. |
| 🎨 **Yours** | Light, dark and midnight themes, 9 accent colors, 4 fonts, density, corner style, size, a privacy blur – and 9 languages. |

---

## ✨ Features

<table>
<tr>
<td width="50%" valign="top">

### 📊 Overview & forecast
- **Statistics** per category for a month, a year or any date range – donut chart, ranked list, subcategories to fold out
- Total balance with a **30-day balance forecast** chart – all accounts, a selection, or one curve per account
- Hover a day on the forecast to see every entry behind the change, transfers and entries booked ahead included
- **Safe to spend per day** until your next income – calculated from spendable accounts only
- *Keeping an eye on*: overdue debts, exceeded budgets, low balance ahead, payments waiting for confirmation
- Monthly income, expenses, net and fixed costs
- Cash-flow chart for the last 6 months
- Every widget can be hidden; choose your start page

</td>
<td width="50%" valign="top">

### ⚡ Simple daily mode
- One screen for the daily routine – switch **Simple / Full** in the title bar
- Amount + short note → <kbd>Enter</kbd> → done (or just type `Coffee 3.50`)
- **Week strip** with spending per day and "done" marks
- **"Again" chips** – re-add your regular coffee or bakery visit with one tap
- **Catch up** a whole period day by day (this month, last 2–6 months or any date) – with progress bar and resume
- Streaks, evening reminder, "Done for today"

</td>
</tr>
<tr>
<td valign="top">

### 💳 Transactions
- Income, expenses and transfers between accounts, with an optional **time of day**
- **Quick entry** understands `Kebab 8.50`, `+2500 salary yesterday`, `Fuel 60€ 03.10.`
- Categories are **learned** from your history and recognized by keyword from the very first entry (`REWE`, `Aral`, `Netflix` …)
- **Subcategories at any depth**, nested and put in your own order by drag & drop – or imported and exported as a JSON file. The category field folds them out and has a search
- 35 colors in seven groups and the full icon set with search for categories, accounts and goals
- **CSV import** from your bank's export or the ZCashflow template, with duplicate detection
- Full-text search across all months or just the one on screen, incl. receipt text, filters by account, date range and one or several categories – with the amount of each category right in the filter
- **Income, expenses and net** for the current filter, and per day in the list
- Tags, notes, references (`TX-2026-000123`), duplicate, right-click menus everywhere
- **Change several entries at once** – category, date or account, or delete them together

</td>
<td valign="top">

### 🧾 Receipts
- Photo, file picker or drag & drop anywhere in the window
- On-device OCR (built-in `ocrs` everywhere, Tesseract on desktop if installed)
- Detects date, time, total, merchant and **line items**; finds the matching transaction
- **Split by category**: one receipt, one entry per category
- Photos and PDF scans
- One click: **book** the receipt or **link** it to an existing entry
- Delete a receipt or remove it from its entry at any time; receipts of a deleted entry go back to the inbox, or are deleted with it if you prefer
- Optional **local AI** (Ollama, LM Studio …) refines values and suggests a category – nothing leaves your device

</td>
</tr>
<tr>
<td valign="top">

### 🔁 Recurring payments
- Salary, rent, subscriptions, insurance – weekly, monthly, every *n* months, yearly
- **One-time plans** for a single expected income or expense – part of the forecast until you mark them as done
- Booked **automatically** – optionally at a set time, e.g. salary at 09:00 – or **confirmed by you** for varying amounts
- Upcoming occurrences refresh every minute while their list is open, so payments that become due appear without restarting the app
- Pick *Repeat* right in the quick entry (e.g. insurance, twice a year)
- Got a bonus? Adjust this month's salary – or apply the new amount to all future months
- Fixed costs per month and per year at a glance

</td>
<td valign="top">

### 🎯 Debts, goals & budgets
- **Debts** in both directions with installment plans that stop by themselves and a projected payoff date
- **Savings goals** with target date, required monthly amount, your real pace and "on track / behind" – once reached, *Book as transaction* turns them into an expense
- **Budgets** per day, week, month or year with a projection to the end of the period and warnings from 80 %
- Include budgets in the month plan and forecast – all or a selection

</td>
</tr>
<tr>
<td valign="top">

### 🏦 Accounts
- Checking, cash, savings, credit card, other – multiple currencies, each with its own color and icon
- **Credit limit** for cards: used share, available credit and a warning when the card is over its limit
- **Your own order** by drag & drop or *Move up* / *Move down*, used in every account list
- **Deposits with interest** – monthly, quarterly, yearly or at the end, capitalized or paid to another account, booked automatically and shown in the Outlook. *Extend* adds a new term, *Close early* recalculates at the closing rate
- *Where your money is* distribution bar
- **Correct balance** (pencil icon): enter the balance shown by your bank, including zero or a negative balance – earlier entries become history and later transactions continue to update it

</td>
<td valign="top">

### 🔗 Devices & sync
- Live sync between all your devices on the same Wi-Fi
- **Finds devices automatically** – even on iPhone, where Bonjour isn't available
- **One-tap pairing**: tap *Pair* on the phone, the PC shows a 6-digit code
- Roles per device: full access, read-only, receipts-only
- Receipt photos are transferred too
- Corrected balances sync independently from account name and color changes
- Automatic bookings never replace an entry you edited or deleted on another device

</td>
</tr>
</table>

**Also included:** 9 languages (English, Deutsch, Español, Français, Italiano, Polski, Русский, Türkçe, 中文) · light / dark / midnight themes · accent colors, fonts, density, corner radius, interface size · privacy mode that blurs every amount (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>H</kbd>) · custom title bar · command palette · system notifications · CSV / ZIP export and CSV import · every ISO currency, optional hiding of the currency symbol and red expenses without a minus · full database backup · demo data to explore · factory reset with backup.

---

## 🖼 Screenshots

<table>
<tr>
<td width="50%"><img src="docs/screenshots/today.png" alt="Simple daily view" /><br/><sub><b>Simple view</b> – today's entries, week strip, quick entry, receipts</sub></td>
<td width="50%"><img src="docs/screenshots/outlook.png" alt="Outlook with month plan and payment calendar" /><br/><sub><b>Outlook</b> – month plan, what's left, payment calendar</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/transactions.png" alt="Transactions list" /><br/><sub><b>Transactions</b> – search, filters, grouped by day</sub></td>
<td><img src="docs/screenshots/recurring.png" alt="Recurring payments" /><br/><sub><b>Recurring</b> – fixed costs, confirmations, all rules</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/goals.png" alt="Savings goals" /><br/><sub><b>Savings goals</b> – pace, target date, monthly amount</sub></td>
<td><img src="docs/screenshots/budgets.png" alt="Budgets" /><br/><sub><b>Budgets</b> – limits with projection</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/debts.png" alt="Debts" /><br/><sub><b>Debts</b> – installments and payoff date</sub></td>
<td><img src="docs/screenshots/accounts.png" alt="Accounts" /><br/><sub><b>Accounts</b> – distribution and balance correction</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/catchup.png" alt="Catch up dialog" /><br/><sub><b>Catch up</b> – fill in past days one by one</sub></td>
<td><img src="docs/screenshots/devices.png" alt="Devices and sync" /><br/><sub><b>Devices & sync</b> – encrypted LAN sync</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/dashboard-light.png" alt="Overview in light theme" /><br/><sub><b>Light theme</b></sub></td>
<td><img src="docs/screenshots/appearance.png" alt="Appearance settings" /><br/><sub><b>Appearance</b> – theme, accent, font, density, size</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/onboarding.png" alt="Onboarding" /><br/><sub><b>Onboarding</b> – set up in a minute, or try demo data</sub></td>
<td><img src="docs/screenshots/about-light.png" alt="About" /><br/><sub><b>About</b></sub></td>
</tr>
</table>

<div align="center">
<img src="docs/screenshots/phones.png" alt="ZCashflow on a phone: simple view, overview, transactions" width="90%" />
<br/><sub>On the phone: Simple view · Overview · Transactions</sub>
</div>

---

## ⬇ Download

All builds are compiled by GitHub Actions straight from this repository. Get them from the
**[latest release](https://github.com/TheHolyOneZ/ZCashflow/releases/latest)** or from
**[zsync.eu/zcashflow](https://zsync.eu/zcashflow/)**.

| Platform | File | Notes |
|---|---|---|
| 🪟 **Windows 10 / 11** (x64) | `ZCashflow_<version>_windows_x64-setup.exe` | Installer, no admin rights needed |
| 🍎 **macOS 11+** (Apple Silicon M1–M4) | `ZCashflow_<version>_macos_apple-silicon.dmg` | Not notarized → [one extra step](#-macos-apple-silicon) |
| 🐧 **Debian / Ubuntu / Mint / Pop!_OS** | `ZCashflow_<version>_linux_amd64.deb` | |
| 🐧 **Fedora / openSUSE / RHEL** | `ZCashflow_<version>_linux_x86_64.rpm` | |
| 🐧 **Any Linux** (Arch, EndeavourOS, Manjaro, …) | `ZCashflow_<version>_linux_x86_64.AppImage` | Portable, no installation |
| 🤖 **Android 7+** | `ZCashflow_<version>_android.apk` | Signed, arm64 + armv7 |
| 📱 **iPhone / iPad** | `ZCashflow_<version>_ios_unsigned.ipa` | Free install via SideStore → [guide](#-iphone--ipad-ios) |
| 🔐 Checksums | `SHA256SUMS.txt` | [How to verify](#-verify-your-download) |

> **Which Linux file?** Debian-based → `.deb`, Fedora/openSUSE → `.rpm`, everything else (or if you're unsure) → `.AppImage`.

---

## 📦 Installation

### 🪟 Windows

1. Download `ZCashflow_<version>_windows_x64-setup.exe`.
2. Double-click it. Choose your language and click through the installer – it installs for your user only, no administrator rights required.
3. **"Windows protected your PC" (SmartScreen)?** The installer isn't signed with a paid code-signing certificate yet. Click **More info → Run anyway**.
4. Start ZCashflow from the Start menu.

When you first use sync, Windows asks whether ZCashflow may communicate on networks – allow **Private networks**.

Uninstall: *Settings → Apps → Installed apps → ZCashflow → Uninstall*.

> WebView2 is required and already part of Windows 10 (21H2+) and 11. On older systems the installer downloads it automatically.

### 🍎 macOS (Apple Silicon)

1. Download `ZCashflow_<version>_macos_apple-silicon.dmg`, open it and drag **ZCashflow** into **Applications**.
2. The app isn't notarized by Apple (that requires a paid developer account), so macOS blocks the first start. Open **Terminal** and run:
   ```sh
   xattr -cr /Applications/ZCashflow.app
   ```
3. Start ZCashflow normally.

<details>
<summary><b>Alternative without Terminal</b></summary>

Try to open ZCashflow once (it gets blocked), then go to **System Settings → Privacy & Security**, scroll down and click **Open Anyway** next to the ZCashflow message. Confirm with your password.
If macOS says the app *"is damaged and can't be opened"*, use the `xattr` command above – this message is shown for every unsigned download, the app is not actually damaged.
</details>

When you first use sync, allow incoming connections if macOS asks.

> Intel Macs are not covered by the prebuilt download. You can [build it yourself](#-build-from-source) on an Intel Mac.

### 🐧 Linux

**Debian, Ubuntu, Linux Mint, Pop!_OS, Zorin …**
```sh
sudo apt install ./ZCashflow_<version>_linux_amd64.deb
```

**Fedora, openSUSE, RHEL, Rocky, Alma …**
```sh
sudo dnf install ./ZCashflow_<version>_linux_x86_64.rpm      # Fedora / RHEL
sudo zypper install ./ZCashflow_<version>_linux_x86_64.rpm   # openSUSE
```

**Arch, EndeavourOS, Manjaro and every other distribution – AppImage**
```sh
chmod +x ZCashflow_<version>_linux_x86_64.AppImage
./ZCashflow_<version>_linux_x86_64.AppImage
```
<details>
<summary><b>AppImage tips</b></summary>

- If it doesn't start, install FUSE 2: `sudo pacman -S fuse2` (Arch) · `sudo apt install libfuse2` (Debian/Ubuntu 22.04) · `sudo apt install libfuse2t64` (Ubuntu 24.04+).
- To get a menu entry, use [Gear Lever](https://flathub.org/apps/it.mijorus.gearlever) or [AppImageLauncher](https://github.com/TheAssassin/AppImageLauncher), or move the file to `~/Applications`.
- Runtime dependencies (usually preinstalled on desktops): `webkit2gtk-4.1`, `gtk3`, `libayatana-appindicator` (optional).
</details>

**Firewall (needed for sync).** Most desktop distributions block incoming connections. Allow the sync port once:
```sh
sudo firewall-cmd --permanent --add-port=47811/tcp && sudo firewall-cmd --reload   # Fedora, EndeavourOS, openSUSE (firewalld)
sudo ufw allow 47811/tcp                                                            # Ubuntu, Mint (ufw)
```
ZCashflow shows exactly these commands, with a copy button, under *Devices & sync*.

### 🤖 Android

1. Open the release page on your phone and download `ZCashflow_<version>_android.apk`.
2. Tap the downloaded file. Android asks whether your browser/file manager may **install unknown apps** – allow it once.
3. Tap **Install**. If **Google Play Protect** shows a warning ("unknown developer"), choose **More details → Install anyway**. The APK is signed; the warning only appears because the app isn't distributed through the Play Store.
4. Open ZCashflow.

**Updating:** install the newer APK over the old one – your data stays. (All releases are signed with the same key.)

**Receipts:** *Take photo* uses the camera; Android asks for permission the first time.

### 📱 iPhone & iPad (iOS)

Apple only allows apps from the App Store – unless you **sideload** them with your own Apple ID. That's free and works with any Apple ID, but a free Apple ID signs apps for **7 days**. **SideStore** takes care of that: it renews the signature automatically in the background, on the phone itself. After the one-time setup below, you don't need a computer anymore.

> ⏱ The setup takes about 15 minutes, once. You need: your iPhone/iPad, a USB cable, a computer (Windows, macOS or Linux) and an Apple ID.

<details open>
<summary><b>Step 1 – Prepare an Apple ID</b></summary>

- You can use your normal Apple ID. Nothing in your iCloud changes – the app is only *signed* with it.
- Don't know your Apple ID email? On the iPhone: **Settings → [your name]** – the email under your name is your Apple ID.
- Don't know the password? **Settings → [your name] → Sign-In & Security → Change Password** – you only need your iPhone passcode.
- Prefer a separate Apple ID? Create one at [account.apple.com](https://account.apple.com). You can use the same phone number as for your main Apple ID.
</details>

<details open>
<summary><b>Step 2 – Install SideStore with iloader (on your computer)</b></summary>

[**iloader**](https://github.com/nab138/iloader) installs SideStore and sets up everything it needs (pairing file, certificate).

1. Install iloader:
   - **Windows / macOS:** download it from the [iloader releases](https://github.com/nab138/iloader/releases).
     On Windows also install [iTunes](https://www.apple.com/itunes/) (or *Apple Devices* from the Microsoft Store) so the iPhone is recognized over USB.
   - **Linux:** install `usbmuxd` first, then iloader – e.g. on Arch/EndeavourOS:
     ```sh
     sudo pacman -S usbmuxd
     yay -S iloader-bin
     ```
     (Other distributions: `sudo apt install usbmuxd` / `sudo dnf install usbmuxd`, then the AppImage/package from the iloader releases.)
2. Connect the iPhone with the USB cable, unlock it and tap **Trust** on *"Trust This Computer?"* (enter your passcode).
3. Open iloader and **sign in with your Apple ID**. Enter the verification code that appears on your iPhone.
4. Click **Install SideStore** and wait until iloader reports success (1–3 minutes). The **SideStore** icon appears on your home screen.
</details>

<details open>
<summary><b>Step 3 – Allow SideStore on the iPhone</b></summary>

These menu items only appear **after** SideStore has been installed:

1. **Settings → Privacy & Security →** scroll to the very bottom **→ Developer Mode → On** (iOS 16 and newer; on older versions skip this step). The iPhone restarts; after the restart tap **Turn On** and enter your passcode.
2. **Settings → General → VPN & Device Management →** tap your Apple ID **→ Trust**.
3. Install **LocalDevVPN** from the App Store (free – just search for "LocalDevVPN"). SideStore needs it to install and refresh apps directly on the phone. Open it once and tap **Connect** (allow the VPN configuration). It's a local loopback – no traffic leaves your phone.
4. Open **SideStore** and sign in with the **same Apple ID**.
</details>

<details open>
<summary><b>Step 4 – Install ZCashflow</b></summary>

1. On the iPhone, open the release page in Safari and download `ZCashflow_<version>_ios_unsigned.ipa` (it lands in **Files → Downloads**). Alternatively send it to yourself via AirDrop, a messenger or a cloud drive and **save it to Files**.
2. Make sure **LocalDevVPN is connected** (VPN icon in the status bar).
3. Open **SideStore → My Apps → +** (top left) and pick the `.ipa`.
4. After a few seconds ZCashflow is on your home screen. 🎉
</details>

<details>
<summary><b>Updating, refreshing & limits</b></summary>

- **Refresh:** SideStore renews the 7-day signature in the background over Wi-Fi as long as LocalDevVPN can connect. You can also open SideStore and tap **Refresh All** at any time. If an app expires, it doesn't lose data – just refresh it.
- **Update ZCashflow:** download the new `.ipa` and install it the same way (*My Apps → +*). Your data stays.
- **Limits of a free Apple ID:** up to 3 sideloaded apps at once (SideStore counts as one), signatures last 7 days (renewed automatically).
- **Sync on iPhone:** sideloaded apps can't use Bonjour. ZCashflow therefore scans your Wi-Fi directly – allow **Local Network** access when iOS asks. See [Sync](#-sync-between-devices).
</details>

<details>
<summary><b>iOS troubleshooting</b></summary>

| Problem | Fix |
|---|---|
| *Developer Mode* / your Apple ID under *VPN & Device Management* is missing | SideStore isn't installed yet – finish step 2 (iloader must report success). |
| iloader doesn't see the iPhone | Unlock it, tap *Trust*, try another cable/port. Linux: `sudo systemctl start usbmuxd`. Windows: install iTunes / Apple Devices. |
| SideStore: *"VPN Connection Error: No utun interface detected – LocalDevVPN is not connected"* | Open LocalDevVPN and tap **Connect**, then try again in SideStore. |
| *"Untrusted Developer"* when opening ZCashflow | Settings → General → VPN & Device Management → your Apple ID → Trust. |
| App won't open after a week | The signature expired. Connect LocalDevVPN, open SideStore → **Refresh All**. |
| *"Maximum number of apps"* | A free Apple ID allows 3 sideloaded apps – remove one in SideStore. |
</details>

### 🔐 Verify your download

Every release contains `SHA256SUMS.txt`. Compare the checksum of your file with the one listed:

```sh
sha256sum ZCashflow_*            # Linux
shasum -a 256 ZCashflow_*        # macOS
```
```powershell
Get-FileHash .\ZCashflow_*.exe -Algorithm SHA256   # Windows PowerShell
```

---

## 🚀 First steps

1. **Onboarding** – choose language, currency, theme and accent color, enter your current balances (as of *today*) and, optionally, salary and rent. Or click **Try it with demo data first** to explore six months of sample data (remove it later under *Settings → Data*).
2. **Pick your style** – *Simple* for a quick daily routine, *Full* for every section. Switch any time in the title bar (on phones: top right).
3. **Add your fixed costs once** – rent, subscriptions, insurance, salary under *Recurring* (or with *Repeat* right in the quick entry). From then on they're booked automatically and appear in the forecast.
4. **Starting mid-month?** Use **Catch up** in the Simple view to go through the past days one by one – with your bank statement or receipts next to you.
5. **Balance off?** Click the ✏️ next to *Total balance* and type what your banking app says. Past entries stay as history and no longer change today's balance.

---

## 🔗 Sync between devices

ZCashflow syncs directly between your devices – no server involved. Connections are authenticated and encrypted with the **Noise protocol** (`XX` handshake, pairing uses a pre-shared code); only paired devices can exchange data.

**Pair two devices (e.g. iPhone ↔ PC):**

1. Both devices on the **same Wi-Fi**, ZCashflow open on both.
2. On the PC, make sure the firewall allows port **47811/tcp** (see [Linux](#-linux); Windows/macOS ask on first use – *Devices & sync* has troubleshooting steps for every platform).
3. On the phone open **Devices & sync**. The PC appears under *On this network* within a few seconds (tap **Search** if not).
4. Tap **Pair**. The PC immediately shows a window *"iPhone wants to connect"* with a **6-digit code**.
5. Type the code on the phone – done. Both show **Live**, and every change appears on the other device within seconds.

From then on, devices reconnect automatically whenever they're on the same network – also after restarts or IP changes, and as soon as the app comes back to the foreground on the phone.

**Roles:** per paired device you can choose *Full access*, *Read only* (sees everything, can't change anything) or *Receipts only* (may only send receipt photos – handy for a family member's phone) – right next to the pairing code, or later in the list of paired devices.

**Only pair your own devices.** Paired devices share all data, and unpairing doesn't separate it again. Other ZCashflow users on the same Wi-Fi can't connect without the 6-digit code shown on your screen; the code is valid for 3 minutes and pairing closes after 5 wrong attempts. Turn off *Visible on the network* to stop other devices from seeing your device's name at all – it is then only findable while you show a pairing code.

<details>
<summary><b>Pairing manually by address</b></summary>

If automatic discovery doesn't find the other device (e.g. guest networks with client isolation), use **By address**: type the IP shown on the other device under *This device is reachable at* (e.g. `192.168.1.23` or `192.168.1.23:47811`) and tap **Request code**.
</details>

---

## 🧾 Receipts, OCR & local AI

- **Built-in OCR** (`ocrs`) works offline on every platform, no setup needed.
- **Tesseract** (desktop, optional) is used automatically when installed and is often more accurate:
  - Debian/Ubuntu: `sudo apt install tesseract-ocr tesseract-ocr-deu`
  - Fedora: `sudo dnf install tesseract tesseract-langpack-deu`
  - Arch: `sudo pacman -S tesseract tesseract-data-deu tesseract-data-eng`
  - macOS: `brew install tesseract tesseract-lang`
  - Windows: [UB Mannheim installer](https://github.com/UB-Mannheim/tesseract/wiki) (tick the languages you need)
- **Local AI refinement** (optional): run [Ollama](https://ollama.com) or [LM Studio](https://lmstudio.ai), then enable it under *Settings → Receipt recognition & AI* (default address `http://localhost:11434`). Pick a model; vision models like `qwen2.5vl` or `llava` can read the photo directly. Your data never leaves your machine.

---

## 💾 Your data

| | Location |
|---|---|
| Windows | `%APPDATA%\dev.zcashflow.app\` |
| macOS | `~/Library/Application Support/dev.zcashflow.app/` |
| Linux | `~/.local/share/dev.zcashflow.app/` |
| Android / iOS | App sandbox (removed when the app is uninstalled) |

- `zcashflow.db` – the SQLite database; `attachments/` – receipt photos.
- **Password protection:** with a password set under *Settings → Security*, the database is stored encrypted as `zcashflow.vault` instead, and the files in `attachments/` and `thumbs/` are encrypted too. *Save backup* then writes an encrypted `.zcvault` file, which *Restore backup* opens with the password that was set when it was saved. Restoring keeps the password of the device it is restored on. Don't copy a `zcashflow.db` into the data folder of a protected device by hand – next to `zcashflow.vault` it is treated as a leftover and deleted when the app is unlocked; use *Restore backup* instead.
- **Backup:** *Settings → Data → Save backup* writes a complete copy of the database (without receipt photos), and *Restore backup* puts one back – on any platform, including phones. **Export:** *Settings → Data → Export data* saves all data or a selection as CSV (several selections as one ZIP) – expenses with a minus or as positive amounts, categories in one column or split into main and subcategory, and optionally the carried-over and end balance as the first and last row. **Import:** *Import CSV* reads the ZCashflow template, its own exports in either category layout, or a bank export, and shows a preview first.
- **Reset:** *Settings → Reset* resets the appearance or deletes everything (optionally saving a backup first).
- Syncing devices is *not* a backup – deleting on one device deletes everywhere. Keep a backup.

---

## ⌨ Keyboard shortcuts

| Shortcut | Action |
|---|---|
| <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> | Search & quick entry (`Coffee 3.50`) |
| <kbd>N</kbd> | New transaction |
| <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Enter</kbd> | Save the transaction form |
| <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>1</kbd> … <kbd>9</kbd> | Jump to section |
| <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>B</kbd> | Toggle sidebar |
| <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>,</kbd> | Settings |
| <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Shift</kbd> + <kbd>H</kbd> | Hide / show all amounts |
| <kbd>F11</kbd> | Full screen (desktop) |
| <kbd>?</kbd> | Show all shortcuts |

---

## 🛠 Build from source

**Stack:** [Tauri 2](https://tauri.app) (Rust) · React 19 · TypeScript · Vite · Tailwind CSS 4 · TanStack Router & Query · Zustand · i18next · SQLite (rusqlite) · Noise protocol (`snow`) · mDNS · `ocrs`.

### Prerequisites

| | |
|---|---|
| **Rust** | stable, via [rustup](https://rustup.rs) |
| **Node.js** | 22+ and **pnpm** 10 (`npm i -g pnpm` or `corepack enable`) |
| **Linux** | `webkit2gtk-4.1`, `gtk3`, `librsvg`, `patchelf`, build tools – e.g. Debian/Ubuntu:<br/>`sudo apt install libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf build-essential curl wget file libssl-dev`<br/>Arch: `sudo pacman -S webkit2gtk-4.1 base-devel curl wget file openssl appmenu-gtk-module libappindicator-gtk3 librsvg` |
| **Windows** | [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) ("Desktop development with C++") and WebView2 (preinstalled on Windows 10/11) |
| **macOS** | Xcode Command Line Tools: `xcode-select --install` |

See the [Tauri prerequisites](https://tauri.app/start/prerequisites/) for details.

### Run & build

```sh
git clone https://github.com/TheHolyOneZ/ZCashflow.git
cd ZCashflow
pnpm install

pnpm tauri dev          # run in development mode (hot reload)
pnpm tauri build        # release build → src-tauri/target/release/bundle/
```

Useful extras:
```sh
pnpm test                         # frontend tests (vitest)
pnpm typecheck                    # TypeScript
cd src-tauri && cargo test        # backend tests
cd src-tauri && cargo clippy --all-targets -- -D warnings
ZC_DATA_DIR=/tmp/zc pnpm tauri dev   # use a separate data folder (e.g. to run two instances side by side)
```

### Android

Requirements: Android SDK + NDK 27, JDK 17, `ANDROID_HOME` / `NDK_HOME` / `JAVA_HOME` set, and the Rust targets:
```sh
rustup target add aarch64-linux-android armv7-linux-androideabi
pnpm tauri android init
pnpm android:setup                 # permissions + Wi-Fi multicast lock for sync
pnpm tauri android build --apk --target aarch64 --target armv7
```
The APK lands in `src-tauri/gen/android/app/build/outputs/apk/universal/release/`. To sign it, put your keystore at `src-tauri/gen/android/release.jks` and a `keystore.properties` (`keyAlias`, `password`, `storeFile`) next to it before building.

### iOS (macOS + Xcode)

```sh
rustup target add aarch64-apple-ios aarch64-apple-ios-sim
pnpm tauri ios init
pnpm tauri ios dev                 # simulator or connected device
```
For an unsigned IPA (to sideload), see the `ios` job in [`.github/workflows/build.yml`](.github/workflows/build.yml) – `scripts/ios-unsigned.py` disables code signing in the generated Xcode project.

### Releases via GitHub Actions

You don't need every toolchain locally – GitHub builds everything:

- **CI** (`.github/workflows/ci.yml`) runs typecheck, tests, build, `cargo test` and clippy on every push.
- **Build** (`.github/workflows/build.yml`):
  - *Actions → Build → Run workflow* builds **all** platforms and creates a **draft release** with consistently named files, `SHA256SUMS.txt` and the changelog section of the current version. Publishing the draft creates the tag.
  - With a platform unticked, the run only leaves the builds as artifacts.
  - Android signing uses the repository secrets `ANDROID_KEYSTORE_B64` (base64 of the keystore) and `ANDROID_KEY_PASSWORD`.

### Project structure

```
src/                     React frontend
  app/                   shell, title bar, router, command palette, shortcuts
  features/              one folder per area (today, transactions, receipts, recurring, debts,
                         goals, budgets, accounts, devices, settings, onboarding, …)
  components/            shared UI (selects, dialogs, inputs, charts)
  locales/               de, en, es, fr, it, pl, tr
src-tauri/               Rust backend
  src/domain/            business logic (transactions, recurring, forecast, insights, …)
  src/sync/              LAN sync: discovery, pairing, Noise channel, row replication
  src/ocr/               OCR engines and receipt parsing
  migrations/            SQLite schema migrations
scripts/                 Android/iOS build helpers
docs/                    screenshots, mobile notes, roadmap
```

---

## ❓ FAQ & troubleshooting

<details>
<summary><b>Is ZCashflow really free? Where's the catch?</b></summary>

It's free and open source under the GPL-3.0. There's no account, no subscription, no ads and no data collection. If you like it, you can [buy me a coffee on Ko-fi](https://ko-fi.com/theholyonez).
</details>

<details>
<summary><b>Can ZCashflow connect to my bank?</b></summary>

No – by design. Banking APIs require a cloud service in between. You enter transactions yourself (it takes seconds with quick entry and *Again* chips) or let receipts fill them in. The *Correct balance* button keeps your balance in line with your bank.
</details>

<details>
<summary><b>The two devices don't find each other</b></summary>

- Same Wi-Fi? Guest networks often isolate devices – use your main network.
- PC firewall: allow port **47811/tcp**. *Devices & sync → Devices don't find each other or don't sync?* shows the steps and copyable commands for every platform. On Windows, allow ZCashflow for *private* networks, set your Wi-Fi to *Private*, or run once in PowerShell as administrator:
  `New-NetFirewallRule -DisplayName "ZCashflow" -Direction Inbound -Protocol TCP -LocalPort 47811 -Action Allow -Profile Private`
- VPNs and router "AP / client isolation" block devices from seeing each other – turn them off.
- Phones pause apps in the background – keep ZCashflow open on both devices while they sync.
- iPhone: allow **Local Network** access (*Settings → Privacy & Security → Local Network → ZCashflow*).
- Android 17: allow **Nearby devices** (*Settings → Apps → ZCashflow → Permissions*). Without it Android blocks the local network for the app.
- Still nothing? Use **By address** with the IP shown on the other device.
- *"update both devices"*: both devices need the same ZCashflow version – update the older one.
</details>

<details>
<summary><b>The overview shows 0 or the wrong currency</b></summary>

The overview sums up the accounts in your main currency. If you picked the wrong currency at the start, choose the right one under *Settings → General → Default currency* – ZCashflow offers to switch all accounts and entries to it. The amounts stay the same; only the currency changes.
</details>

<details>
<summary><b>My balance is wrong after catching up on past days</b></summary>

Click the ✏️ next to *Total balance* (or *Accounts → Correct balance*) and enter today's real balance. From then on, entries before that date are history and don't change today's balance.
</details>

<details>
<summary><b>Windows SmartScreen / macOS Gatekeeper / Play Protect warn me</b></summary>

The builds are not signed with paid certificates (Apple Developer Program, Windows code-signing). The warnings are expected; follow the steps in [Installation](#-installation). You can [verify the checksums](#-verify-your-download) or build the app yourself.
</details>

<details>
<summary><b>How do I move to a new computer?</b></summary>

Either pair the new device with an existing one (everything syncs over), or copy a backup: *Settings → Data → Save backup* on the old device, then replace `zcashflow.db` in the [data folder](#-your-data) of the new one while ZCashflow is closed.
</details>

---

## 🤝 Contributing

Bug reports, ideas and translations are welcome – please open an [issue](https://github.com/TheHolyOneZ/ZCashflow/issues).
For code changes: fork, create a branch, make sure `pnpm typecheck`, `pnpm test`, `cargo test` and `cargo clippy -- -D warnings` pass, and open a pull request.

**Translations** live in `src/locales/*.json`. Copy `en.json`, translate the values (keep `{{placeholders}}` and the plural suffixes `_one`/`_other`, plus `_few`/`_many` where your language needs them), and register it in `src/lib/i18n.ts`. `pnpm test` checks completeness automatically.

---

## 📜 License, author & support

ZCashflow is free software, licensed under the **[GNU General Public License v3.0 or later](LICENSE)**.

<div align="center">

Made with ❤️ by **[TheHolyOneZ](https://github.com/TheHolyOneZ)**

[🌐 More projects – zsync.eu](https://zsync.eu) · [🎮 Game modifications – zlogic.eu](https://zlogic.eu/) · [☕ Support on Ko-fi](https://ko-fi.com/theholyonez)

<a href="https://ko-fi.com/theholyonez"><img src="https://ko-fi.com/img/githubbutton_sm.svg" alt="Support me on Ko-fi" /></a>

</div>
