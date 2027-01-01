# Changelog

## 1.8.16

The transactions search looks at every month, a new transaction keeps the time you picked, and phones show the month's balances in two lines again.

### Added

- Searching on the *Transactions* page while a month is shown now looks through all transactions (#69). While you search, *Search in* switches between *All time* and the month on screen, and the app remembers what you picked. Clearing the search brings the month back.
- *Settings → Amounts & transactions → Time on other dates* (#67). With *Current time*, a new transaction on a date other than today also gets the current time. The default stays *Leave empty*.

### Changed

- With *Create more*, the next transaction keeps the time you picked, together with the date (#67). A time you didn't touch is still filled in again for each entry.
- On phones, *Carried over* and the balance below it always have a line each (#70). Before, short amounts ended up next to each other in one line.

### Fixed

- The preview and the font samples under *Settings → Appearance* always showed euros. They now use the default currency you picked (#68).
- Duplicating a transaction in a currency without decimals, such as JPY, filled in a hundredth of the amount.

### Notes

- No database or sync schema change. 1.8.15 and older 1.7/1.8 devices still sync.

## 1.8.15

### Fixed

- A recurring payment you had already changed on one device went back to the planned amount when another device booked it later and then synced (#66). Automatic bookings no longer replace an entry you edited or deleted, no matter which device was opened last. Interest from deposits works the same way.
- When a recurring payment was changed or deleted on one device before it was due, another device that hadn't synced yet could still book the old amount, the old date or the deleted payment. With the next sync such a booking now gets the new amount or goes away, unless you changed it yourself. Payments booked before you changed the plan stay as they are.
- A device whose clock runs behind could lose its own edits in a sync after the app was restarted.

### Changed

- *Search* in the *More* menu on phones sits a bit higher, so it's no longer right above the *More* tab (#65).

### Notes

- No database or sync schema change. 1.8.14 and older 1.7/1.8 devices still sync. Update all your devices though, because an older one still books recurring payments the old way and can undo an edit made on another device.

## 1.8.14

### Changed

- With *Settings → Data → Category columns → Main + sub* the export only has the `main_category` and `subcategory` columns, the `category` column is gone in that mode (#14). The CSV import reads the two columns and puts every entry back into its subcategory, so these files can still be imported. Files from earlier versions with all three columns import as before.

### Fixed

- On phones a second touch right after tapping *More* could land on *Search* in the menu that had just opened, and the search panel came up instead of the menu (#65). A tap in the first moment after a menu or dialog opens is now ignored, so the same can't happen with *+* and the new transaction form either.

### Notes

- No database or sync schema change. 1.8.13 and older 1.7/1.8 devices still sync.

## 1.8.13

### Added

- *Custom* period on the *Statistics* page (#64). Next to *Month* and *Year* you can pick any start and end date. The arrows move the range by its own length, so 1–15 December goes to 16–30 November, and whole months stay whole months. Tapping a category opens its transactions for the same range.
- *Settings → Data → Carried over and end balance* (#61), also in the export dialog. With *As rows*, an exported list of transactions starts with a *Carried over* row and ends with a *Balance at the end* row for each currency. The amounts are the ones the Transactions page shows for the same period and account, so carried over plus the income and expenses gives the end balance and a month adds up in the spreadsheet without typing anything in. Like on the Transactions page, there are no balance rows when the export is narrowed by a search, a type or a category. Off by default, and importing such a file skips both rows.
- The month plan on the *Outlook* page shows *Already received this month* and *Already spent this month* above *Balance today* (#62). Both are already part of the balance, which is why *Expected income* and the fixed costs only count what's still to come.

### Changed

- The category field in the transaction form folds out like the category filter (#63). A main category with subcategories opens with a tap, and its first entry, marked *no subcategory*, books on the main category itself. When you edit a transaction, its category is already unfolded and ticked. With nine or more categories there's a search field that finds subcategories by name and shows their main category below. On the computer the arrow keys move through the list, → and ← open and close a main category, and Enter picks. The same field is used for recurring payments, one-time plans, receipts, budgets, deposits, booked goals and when changing several entries at once.

### Notes

- No database or sync schema change. 1.8.12 and older 1.7/1.8 devices still sync.

## 1.8.12

### Added

- ZCashflow in Simplified Chinese (#60). Pick *中文* under *Settings → General → Language* or during setup. New setups in Chinese suggest the yuan (CNY) as currency, and the Windows installer can be shown in Chinese too. The translation is by Vannnesa, thanks a lot.

### Notes

- No database or sync schema change. 1.8.11 and older 1.7/1.8 devices still sync.

## 1.8.11

### Added

- One-time plans (#59). *Outlook → One-time plans → New plan* takes a single income or expense you expect, such as a cash-on-delivery order or a refund, with amount, expected date, account, category and description. It counts in the balance forecast, the month plan and the payment calendar, marked *Planned*, but it doesn't change any balance. *Mark as done* books it as a normal transaction with the date and amount you enter, early or late. *Edit* moves it to another date, *Delete* cancels it. One-time plans aren't listed with the recurring payments, aren't counted as monthly fixed costs and aren't used as the next payday for *safe to spend*.
- Credit limit for credit card accounts (#54). The account form has an optional *Credit limit*. The account list then shows a bar with the used share, the credit still available and the limit, and turns red when the card is over its limit. Changing the limit doesn't touch the balance or the history.
- Accounts can have their own icon (#55), like categories and goals. Without one they keep the icon of their type.
- *More icons* in every icon picker (#55) opens the full icon set, about 1,900 icons, with a search by the English name (e.g. *car*, *gift*, *heart*). The icons in the picker stay as they are, and category files can use these names too.
- A reached savings goal can be booked as a transaction (requested via the website). *Savings goals → Book as transaction* on a reached goal, or in the right-click menu of any goal, books an expense with the goal's name, the saved amount, the goal's account and a category you pick, all editable. The goal is archived afterwards, keeps its savings history and shows when it was booked and for how much.
- 35 colors for categories, accounts and goals (#56): gray, red, orange, yellow, green, blue and purple, each in five shades from light to dark. The 13 earlier colors are part of it, and a color from an imported category file stays selectable.

### Fixed

- On Android and iPhone the page content scrolled under the status bar, so the clock and icons were drawn over the app (#57). The app now starts below the status bar.
- The deposit row on narrow phones squeezed the name, rate and dates into a thin column next to the interest (#58). On phones the details now use the full width and the interest goes below them.

### Notes

- Database migration 012 adds the account icon and the credit limit. The sync schema stays compatible: 1.8.10 and older 1.7/1.8 devices still sync, they don't show the account icon or the limit, and editing an account there keeps both. A category icon from the full set shows as an empty circle on those devices until they're updated. One-time plans reach them as recurring payments that run once and wait for confirmation.
- A credit card's balance stays what you owe (a negative amount), so totals and net worth don't count the limit as money. Available credit is shown next to it.

## 1.8.10

### Added

- Accounts can be put in any order (#53). Drag an account on the *Accounts* page by its handle onto the upper or lower half of another one, or use *Move up* / *Move down* in the right-click menu. The order is used in every account list and picker and syncs to paired devices. Accounts you haven't moved keep the order they were created in, and archived accounts stay at the bottom.
- Deposits with interest (#52). *Accounts → Deposits → New deposit* takes the deposit account, the rate per year, when interest is paid (monthly, quarterly, yearly or at the end), the start date, an optional end date and an optional first payment date. ZCashflow books the interest on each payment date as income, calculated day by day from the account balance, so top-ups and withdrawals count from the day they happen. With *Add interest to the deposit* on, the interest is capitalized and earns interest itself, otherwise it's paid to another account in the same currency. Upcoming interest is part of the Outlook, and accounts with a running deposit show their rate.
- *Extend* starts a new term on the end date with its own rate (#52). The earlier term stays listed under *Ended*.
- *Close early* recalculates the interest of the whole term at the rate for early closure, often 0 %, and books the difference on the closing date (#52). The dialog shows the interest booked so far, the recalculated interest and the difference before you confirm. *Reopen* undoes it.
- A deposit started in the past can book its earlier interest payments too (*Book past interest payments too*). Off by default, for balances that already include them.

### Notes

- Database migration 011 adds deposits and the account order. The sync schema stays compatible: 1.8.9 and older 1.7/1.8 devices still sync, but they keep the old account order and don't show deposits. Interest booked on an updated device reaches them as normal income.
- Interest uses the actual number of days in the year (365 or 366). Taxes on interest aren't deducted. A booked interest payment can be edited like any other transaction, and later payments are calculated from the corrected balance.

## 1.8.9

### Added

- *Settings → Amounts & transactions → Thousands separators while typing* (#50). Amounts such as *1.250.000* are shown with separators as you type them, in the transaction form, the Simple view and every other amount field. Off by default. The typed decimal mark follows your language, and deleting a digit keeps the amount as it is.
- *Settings → Amounts & transactions → Suggest descriptions in search* (#51). The search on the Transactions page lists matching descriptions while you type. Picking one, e.g. *Uber home*, shows only transactions with exactly that description and leaves out *Uber office* or *Uber park*. Typing without picking searches as before. Off by default.

### Fixed

- Amounts with more than six digits were cut off in the transaction form on the computer (#49). The amount now has its own row there as well, like on phones, so the date and time sit below it. In the Simple view the amount field grows with the number, and very long amounts get a smaller font instead of scrolling.

### Notes

- No database or sync schema change; devices on 1.8.8 and older 1.7/1.8 versions still sync.

## 1.8.8

### Added

- *Settings → Amounts & transactions → Account for new transactions* (#46): *First account* (as before), *Last used*, or a fixed account. The transaction form now also remembers the last account used, the same way the Simple view already did.

### Fixed

- Android's back button closed the app while a transaction or another dialog was open (#48). Back now closes the open dialog, menu or list first, then goes back through the pages you visited, and only closes the app on the first page.
- The Outlook didn't fit on narrow phones (#47). The account filter and month switch moved below the title instead of squeezing it, the page no longer scrolls sideways, and the forecast period is a dropdown on small screens. Page headers in general now wrap their buttons below the title when there isn't enough room.
- Long axis labels were cut off in the charts, e.g. *140,0 тыс. ₽* in Russian (#47). The axis now gets as much room as its longest label needs.

### Notes

- No database or sync schema change; devices on 1.8.7 and older 1.7/1.8 versions still sync.

## 1.8.7

### Added

- Booked receipts can be deleted (#45). Right-click or long-press a receipt under *Recently booked* or in a transaction, or open it: *Delete* asks once more before the file is removed. *Remove from transaction* moves a receipt back to the inbox instead.
- *Settings → Amounts & transactions → Delete receipts with their transaction*. Off by default.

### Fixed

- Receipts of a deleted transaction stayed under *Recently booked* without a title and couldn't be deleted (#45). Deleting a transaction now moves its receipts back to the receipt inbox, or deletes them when the new setting is on. Receipts left behind by earlier versions show up in the inbox again after the update.

### Notes

- No database or sync schema change; devices on 1.8.6 and older 1.7/1.8 versions still sync.

## 1.8.6

### Added

- *Settings → Amounts & transactions → Skip From / To* (#41). With *Enter: Next field*, Enter then goes from the category straight to Save. From / To can still be tapped or clicked. Off by default.
- The Outlook shows what moves the balance (#42). Hovering a day on the forecast chart lists every entry of that day with its effect, including transfers and entries already booked ahead, the change from the day before, and the part that comes from estimated everyday spending and budgets. More than six entries are summed up as *+N more* with their total.
- The account picker on the Outlook now filters the whole page (#42), not only the chart: the month plan, the payment calendar and the list of planned payments count only the selected accounts, including transfers into or out of them. Budgets and savings goals still apply to all accounts, and the page says so.
- Calendar days on the Outlook show all their entries and the day's total when hovered, and an opened day shows its total.

### Fixed

- Enter in the transaction form looped on the category (#39). When a saved description had already filled in the category, Enter landed on the category field, opened it, and picking the same category again led back to the field. A category that is already chosen is now skipped, and picking from the list always moves on.
- On phones, Enter in the description jumped to From / To instead of following the order set under *Enter: Next field*. The keyboard now follows the same order as on the computer: amount, description, category (if none yet), From / To, then Save.
- The bar for editing several transactions was hard to tell apart from the list (#38). It now has an accent border and a filled count, the selection boxes are clearly visible in light and dark mode, selected rows are marked, and the list leaves room so the bar no longer covers the last entries.
- Password managers on Android, e.g. KeePassDX, could not recognise the app lock (#43). The password fields now carry the usual login-form names and a fixed user name, so autofill services can offer and save the password.

### Notes

- No database or sync schema change; devices on 1.8.5 and older 1.7/1.8 versions still sync.

## 1.8.5

### Added

- Transfers between accounts in different currencies have a new *Amount received* field (#34). It holds what actually arrived in the target account, for example 1,000 RUB sent and 37 BYN received. The target account is credited with that amount, and the form shows the resulting rate (*1 RUB = 0.037 BYN*). Nothing is converted automatically and no exchange rates are downloaded. The transaction list shows the received amount under the sent one, and CSV export and import have a new *to_amount* column.

### Fixed

- Sync on Android 17 (#35). Apps built for Android 17 need the new *Nearby devices* (local network) permission before they can find or reach other devices on the Wi-Fi, so pairing and sync silently found nothing. ZCashflow now asks for it on start and only opens its network connections once it is granted, also when it's allowed later in the Android settings. Until then *Devices & sync* explains what's missing, and everything else keeps working offline. This follows the fix robysnc worked out and tested on Android 17 in a fork – thanks for tracking it down. If it was denied, allow it under *Settings → Apps → ZCashflow → Permissions → Nearby devices*.
- Amount fields select their whole value when focused, so typing replaces the amount instead of adding digits to it (#36).

### Notes

- Database migration 010 adds the received amount to transactions. The sync schema stays compatible: 1.8.4 and older 1.7/1.8 devices still sync, but they credit the sent amount for transfers between different currencies until they're updated.
- Release notes now list the issue numbers they address (#37).

## 1.8.4

### Added

- Russian (*Русский*) as interface language, including the Windows installer. Numbers, amounts and dates follow the Russian format (*1 234,56 ₽*, *9 нояб. 2026 г.*), with all Russian plural forms.
- The welcome wizard suggests a currency that matches the chosen language where it is unambiguous – RUB for Russian, PLN for Polish, TRY for Turkish – until a currency is picked by hand. Other languages keep EUR as before.
- CSV import recognises Russian column names (e.g. *Дата операции*, *Сумма операции*, *Сумма в валюте счёта*, *Описание*, *Получатель*, *Категория*) and type values (*Списание*, *Зачисление*, *Перевод* …), and amounts written like *1 234,56 руб.*
- Quick entry understands *сегодня*, *вчера* and *позавчера*, and amounts with *₽*, *RUB* or *руб*.

### Fixed

- Choosing a currency in the welcome wizard without entering a starting cash amount left the built-in *Cash* account in EUR, so the app kept showing EUR as the main currency. The existing accounts now take the chosen currency.
- CSV import ignored letters outside the basic Latin alphabet when matching column names, so headers like *Libellé*, *Categoría*, *Açıklama* or any Cyrillic header weren't recognised. Accented letters are now matched to their plain form and other alphabets are kept.
- *Skip entries that already exist* treated rows with the same date and amount as duplicates when their descriptions only differed in non-Latin letters.
- Month headings capitalise only the first letter, so Russian headings read *Ноябрь 2026 г.* instead of *Ноябрь 2026 Г.*

### Notes

- No database or sync schema change; devices on 1.8.3 and older 1.7/1.8 versions still sync.
- Receipt text recognition (built-in and Tesseract) still works best with Latin-script receipts.

## 1.8.3

### Added

- Keyboard shortcuts to scroll the current page, also when nothing on it has focus: <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>↑</kbd>/<kbd>↓</kbd> and <kbd>Home</kbd>/<kbd>End</kbd> jump to the top or bottom, <kbd>Page Up</kbd>/<kbd>Page Down</kbd> move by one screen. They don't apply while typing in a field, in open dialogs and menus, or to controls that use these keys themselves. The shortcut overview (<kbd>?</kbd>) lists them, with the key names of the selected language.

### Fixed

- *Take photo* on Android opened the file manager instead of the camera. The Android WebView only starts the camera for photo fields that accept `image/*`, and the camera fields listed the individual image formats instead. *Take photo* now starts the phone's camera app directly; ZCashflow needs no camera permission of its own for this. *Choose files* still accepts images and PDFs.

### Notes

- No database or sync schema change; devices on 1.8.2, 1.8.1, 1.8.0 and 1.7.0 still sync.

## 1.8.2

### Added

- Time picker in all time fields (transactions, recurring payments, receipts and bulk changes): the clock icon opens a grid for the hour and minute, with buttons to change the time by one minute and to take the current time. Typing a time works as before.
- New setting *Settings → Amounts & transactions → Time format*, per device: *24-hour* (default) or *12-hour*, which shows AM/PM in time fields, the picker and lists.

### Changed

- *Statistics* keeps the month or year, the income or expense tab, the currency and the unfolded categories while the app is open, so they are still there when you come back from a category's transactions.
- Times now always follow the *Time format* setting. With the English language, lists used to show 12-hour times; they now show 24-hour times unless *12-hour* is selected.

### Notes

- No database or sync schema change; devices on 1.8.1, 1.8.0 and 1.7.0 still sync.

## 1.8.1

### Added

- *Restore backup* under *Settings → Data*, on all platforms including Android and iOS:
  - Pick a backup file (`.db`, or `.zcvault` for backups saved with a password). Before anything changes, the dialog shows how many entries and accounts the backup holds and the period it covers; encrypted backups first ask for the password that was set when they were saved.
  - By default the current data is saved as a backup first.
  - The backup replaces entries, accounts, categories and settings on this device. The device keeps its own identity, password (if set), pairings and device-specific settings (sync, OCR and AI). On a protected device the restored data is stored encrypted right away.
  - Paired devices take over the restored data with the next sync; entries added on them after the backup are kept. Backups from older versions are updated on the fly; backups from newer versions are refused with a message.
  - Receipt photos aren't part of a backup. Paired devices send missing photos again.
- The *Data* settings explain what a backup contains and that backups made with a password are encrypted. After saving a backup, a message says where to restore it.

### Fixed

- Sync could connect and drop again every few seconds without exchanging anything. Changes arrive in batches of 500, and a batch that referenced a row from a later batch – typically a category changed after the entries that use it – failed as a whole and was retried endlessly. Changes are now applied regardless of order, and a single row that can't be applied is skipped and logged instead of stopping the sync.
- *Delete everything* with *Save a backup first* now saves an encrypted `.zcvault` backup on a protected device, named accordingly.

### Notes

- No sync schema change; devices on 1.8.0 and 1.7.0 still sync. Update all devices to get the sync fix on both ends.

## 1.8.0

### Added

- Password protection with encryption, per device, under *Settings → Security*:
  - With a password set, the database is stored as one encrypted file (`zcashflow.vault`) and receipt photos and thumbnails are encrypted as well. Encryption uses XChaCha20-Poly1305; the key is derived from the password with Argon2id. The unencrypted database file is removed.
  - While the app runs, the data is kept in memory and written back encrypted about a second after every change, when the app goes to the background and when it quits.
  - The app asks for the password when it starts. It can also lock itself as soon as it goes to the background or after 1, 5 or 15 minutes without use (default: 5 minutes), and *Lock now* is available in the title bar, the phone header and the settings.
  - The password can be changed or removed again; removing it stores the data unencrypted as before.
  - The password only applies to the device it was set on and is never synced. Paired devices keep syncing while the app is unlocked, and each device can have its own password or none.
  - A forgotten password can't be recovered. The lock screen offers to reset the device, which deletes all data on it; paired devices keep their data, so the device can be paired again to get it back.
  - With a password set, *Save backup* writes an encrypted backup (`.zcvault`) that needs the same password.
- When a period contains a balance correction, the transactions list shows *Balance corrected on …* in place of the carried-over value, with a hint why there is none.

### Fixed

- Balances before a balance correction (*Correct balance*, or an import with *Keep today's balances*) are counted back from the corrected amount. Before, every earlier month and day showed the corrected amount itself as its balance and carried-over value.
- The carried-over value is only hidden for periods that contain the correction; months before it show it again.

### Notes

- No sync schema change; devices on 1.7.0 still sync. The database gains no new columns.
- A device with a password can't be opened by older versions of ZCashflow. Remove the password before going back to an older version.

## 1.7.0

### Added

- Several transactions can be changed at once. Choose *Select* in the right-click menu of a transaction (long-press on phones and tablets), or <kbd>Ctrl</kbd>/<kbd>⌘</kbd>-click it; <kbd>Shift</kbd>-click selects a range. A bar at the bottom changes the category, date (optionally with a time) or account of all selected entries, or deletes them. Transfers keep their accounts and have no category, and an account is only changed for entries in its currency; skipped entries are counted in the message. <kbd>Esc</kbd> clears the selection.
- *Create more* in the new-transaction dialog: after saving, the dialog stays open with an empty form, keeping type, date and account. The choice is remembered per device.
- New setting *Settings → Amounts & transactions → Enter in the transaction form*, per device: *Saves* (default, as before) or *Next field*, which goes from amount to description and category and then to *Save*.
- <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Enter</kbd> saves the transaction form from any field.
- On touch screens, swiping left or right in the transactions list (when a month is shown) and on *Statistics* switches to the next or previous period.
- Categories can be exported to and imported from a JSON file on the *Categories* page – with any depth of subcategories, icons and colors. `out` holds expense categories, `in` income categories and `both` categories for both; every entry has a `name`, an optional `symbol` and `color`, and `subcategories`. Existing categories are matched by name within the same parent, so a file can be imported again without duplicates; new categories are added after the existing ones, and the order in the file is kept. A preview shows new, changed and unchanged categories and points out unknown icons or colors before anything is saved. Common icon names such as `water_drop` or `cable` are mapped to the app's icons, and the dialog lists all available icon names.
- Two new category icons: droplet and zap.
- The carried-over balance in the transactions list explains that it is already part of the account balance, so it doesn't need to be booked as income.

### Fixed

- On Windows the close button sometimes needed a second click, e.g. in full screen. It now leaves full screen and quits the app directly.

### Notes

- No database or sync schema change; devices on 1.6.0 still sync.

## 1.6.0

### Added

- New *Statistics* page: expenses and income per category for a month or a year, with ◀ ▶ to switch periods, a donut chart and the categories ranked by amount with their share. Main categories fold out to their subcategories, shown with their share of the main category; amounts booked directly on a main category are listed separately. Tapping a category opens the matching transactions for that period. With several currencies, the currency can be chosen.
- The category filter in the transactions list opens a panel with *Expenses* and *Income* tabs, the total of each tab and the amount of every category for the current period, largest first. Subcategories fold out, and several categories can be selected at once. Entries without a category can be filtered too.
- Categories can be put in any order: drag a category by its handle onto the upper or lower edge of another one to place it before or after it, or use *Move up* / *Move down* in the right-click menu. Dropping onto the middle still makes it a subcategory. The order is used in every category list and picker and syncs to paired devices.
- Two export options under *Settings → Data* and in the export dialog, per device. The defaults stay as before:
  - *Expense amounts*: with a minus (as before) or as positive amounts; the *type* column tells income and expenses apart.
  - *Category columns*: one column with the path (as before) or additional *main_category* and *subcategory* columns for filters and pivot tables. The *category* column stays, so the file can still be imported.

### Changed

- *Statistics* has no number shortcut, so <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>1</kbd> … <kbd>9</kbd> keep jumping to the same sections as before.

### Notes

- The database gets a new optional column for the category order. The sync schema stays at version 6, so devices on 1.5.0 still sync; they show categories in their previous order and keep the order set on an updated device.

## 1.5.0

### Added

- The pairing code, the pairing request and the *By address* dialog warn to only pair your own devices: paired devices share all data – transactions, accounts and receipts – and unpairing doesn't separate it again.
- The role of a new device (*Full access*, *Read only*, *Receipts only*) can be chosen right next to the pairing code. Before, it could only be changed after pairing.

### Fixed

- With *Visible on the network* turned off, a device still answered network searches with its name and still showed pairing requests from other devices. A hidden device now stays silent for searches and pairing requests. It becomes findable only while a pairing code is shown, and is hidden again as soon as pairing finishes, is cancelled or the code expires.

### Notes

- Paired devices keep syncing while hidden. If both devices are hidden and their network addresses change, show a pairing code on one of them for a moment, or connect by address, so they find each other again.
- No database or sync schema change; devices on 1.4.0 still sync.

## 1.4.0

### Added

- All ISO currencies can be chosen for accounts, the default currency and during setup – e.g. LKR, INR or PKR – shown with their names. Before, only 11 currencies were available.
- When the default currency is changed and all accounts use one other currency, ZCashflow offers to switch the accounts and all entries, recurring payments, budgets, goals and debts to the new currency. Amounts stay the same; only the currency changes. Not offered between currencies with a different number of decimal places.
- New settings section *Amounts & transactions*, per device. The defaults stay as before:
  - *Currency symbol*: hide it while all accounts use the same currency.
  - *Expenses*: show them in red without a minus sign. Balances keep their minus sign.
  - *Transactions open with*: the current month instead of all time.
- The transactions list shows ◀ month ▶ arrows when a full month is selected, and *Month view* to jump to the current month.
- The totals in the transactions list show the balance carried over from before the period and the balance at its end, when no category, type or search filter is set. The carried-over balance is left out for accounts corrected within the period, since their earlier history is not known.
- The description field in the transaction dialog and the *Simple* view suggests earlier descriptions while typing, most used first. Picking one fills in its category. The typed part is highlighted in suggestions.
- *Devices & sync* has a troubleshooting section for Windows, macOS, Linux, Android and iPhone, with copyable firewall commands. Before, only Linux had a hint.

### Fixed

- The overview showed a total balance of 0 when the default currency differed from the currency of the accounts. The overview, forecast, month plan and insights now use the currency the accounts actually use, and balances of accounts in other currencies are listed below the total.

### Notes

- No database or sync schema change; devices on 1.3.0 still sync. The default currency is stored per device, so after switching currencies on one device, choose the same default currency on the others.

## 1.3.0

### Added

- The transactions list shows income, expenses and net at the top, for exactly what the filters select: everything, one account, one category, or a period set with *From* and *To*. With several currencies, each currency gets its own line.
- Every day in the transactions list shows that day's income and expenses in its header.
- Transactions can have a time. New entries made for today get the current time automatically – in the transaction dialog, the quick entry (Ctrl+K) and the *Simple* view. The time can be changed or removed, and older or past entries can stay without one.
- The time is shown in the transactions list and in the *Simple* view, and entries of the same day are sorted by it.
- Receipt recognition reads the time printed on the receipt and books the entry with it. Opening hours on the receipt are ignored.
- The time is exported as its own CSV column and can be imported – from a *time* / *Uhrzeit* column or from a date like `26.10.2026 14:30`.
- Recurring payments can have an optional time, e.g. 09:00 for a salary. Automatic bookings get that time, and on the due day they are booked once that time has passed. The time is shown in the recurring list, the planner and the pending confirmations, and included in the CSV export of recurring payments.

### Changed

- The number of transactions in the page header counts all matches, not only the entries loaded into the list.
- Due recurring payments are checked every minute instead of every ten minutes, and again whenever the app comes back to the foreground – so on phones they are booked as soon as the app is opened.

### Notes

- The database gets new optional time columns for transactions and recurring payments; existing entries keep working without a time. The sync schema stays at version 6, so devices on 1.2.0 still sync. A device on 1.2.0 doesn't show or change the time, and its edits keep the time set on an updated device. A device on 1.2.0 books timed recurring payments at the start of the day without a time, so please update all paired devices.

## 1.2.0

### Added

- Categories can be nested as deep as you like. Drag a category by its handle onto another one to make it a subcategory, or onto the drop zone to make it a main category. Works with mouse and touch. The context menu also offers *Add subcategory* and *Make main category*.
- Budgets, the transaction filter and the category totals include all levels of subcategories.
- Export dialog: export everything or a selection (transactions, accounts, categories, recurring payments, budgets, savings goals, debts) for all time, this year, the last 12 months or a custom period. Several selections are saved as one ZIP file with a CSV file each. The *Excel (;)* format uses semicolons and decimal commas for European Excel; *Standard (,)* uses commas and decimal points.
- The transactions page exports the current filtered list, and the recurring page exports all recurring payments.
- CSV import with a downloadable ZCashflow template. Bank exports work directly: column names such as *Buchungstag*, *Betrag*, *Verwendungszweck* or *Empfänger* are recognised, as are dates like `26.10.2026` and amounts like `-1.234,56`. The preview shows rows, duplicates, errors and new accounts or categories before anything is saved. Optional: suggest categories, skip entries that already exist, and keep today's account balances so imported history doesn't change them.
- Receipts can be split into line items. Recognised items can be edited, each item can get its own category, and items of the same category can be combined. Booking creates one entry per category, all linked to the same photo.
- Line items are recognised from receipt text; a local AI model returns them too. Known store names (REWE, Lidl, dm …) are preferred as merchant.
- Receipts can be imported from PDF scans made with phone scanner apps.
- Forecast charts on the overview and in the planner can show selected accounts only, or one curve per account.
- Budgets can be included in the month plan, forecast and safe-to-spend – all of them or a selection. For the current period, at least the normal budget rate for the remaining days is planned.
- Minimize, maximize and quit stay available in narrow windows, and F11 toggles full screen.

### Fixed

- Importing a receipt on Android failed with "expected raw image bytes".
- HEIC/HEIF photos now show a clear message instead of a generic error.
- Exporting and saving a backup on Android write to the chosen location.

### Notes

- No database or sync schema change. Devices on older versions sync as before, but they don't show categories below the second level, so please update all paired devices.

## 1.1.1

### Fixed

- Correcting an account balance no longer appears to revert when the account has transactions dated after today. Today's balance now only counts transactions dated up to today, so it shows exactly the balance you entered.
- Transactions dated in the future count towards the balance on their date. The forecast, month preview and "safe to spend" include them on that day.
- Removed a doubled colon after "Difference" in the balance correction dialog.

## 1.1.0

### Added

- The balance correction dialog now compares the recorded balance immediately before correction with the bank balance entered by the user and displays the difference. The difference can help identify missing or incorrect entries; it does not guess which transaction is missing or reconstruct an opening balance.

### Fixed

- Correcting an account balance now saves the entered balance instead of reverting to the previous figure. Zero and negative balances are accepted.
- Transactions after the correction date continue to adjust the corrected balance; earlier transactions remain history.
- Account balance corrections sync separately from account details, so editing an account's name or color on another device does not overwrite the correction.
- Upcoming recurring occurrences refresh every 60 seconds while the relevant query is active, so a payment that becomes due appears without restarting or navigating away.

### Preserved

- Ordinary transaction and recurring-payment amounts must still be greater than zero.
- Existing balance corrections are carried forward by the database migration.
- Deleted recurring occurrences are not recreated automatically.
- Sync uses schema version 6; paired devices must both support that schema.
