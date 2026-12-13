use chrono::{Datelike, Duration, Months, NaiveDate};
use rusqlite::{params, Connection, OptionalExtension, Row};
use serde::{Deserialize, Serialize};

use super::recurring::Occurrence;
use super::{accounts, transactions};
use crate::clock::AUTO_PREFIX;
use crate::db::{det_id, new_id, now_rfc3339, Db};
use crate::error::{AppError, AppResult};

pub const MAX_RATE_PPM: i64 = 10_000_000;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Deposit {
    pub id: String,
    pub name: String,
    pub account_id: String,
    pub payout_account_id: Option<String>,
    pub category_id: Option<String>,
    pub rate_ppm: i64,
    pub every: String,
    pub start_on: String,
    pub first_payment_on: Option<String>,
    pub end_on: Option<String>,
    pub post_from: String,
    pub closed_on: Option<String>,
    pub close_rate_ppm: Option<i64>,
    pub renewed_from: Option<String>,
    pub renewed_by: Option<String>,
    pub note: Option<String>,
    pub currency: String,
    pub status: String,
    pub interest_minor: i64,
    pub payment_count: u32,
    pub next_payment_on: Option<String>,
    pub next_payment_minor: Option<i64>,
    #[serde(skip)]
    pub updated_hlc: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DepositInput {
    pub id: Option<String>,
    pub name: String,
    pub account_id: String,
    pub payout_account_id: Option<String>,
    pub category_id: Option<String>,
    pub rate_ppm: i64,
    pub every: String,
    pub start_on: String,
    pub first_payment_on: Option<String>,
    pub end_on: Option<String>,
    pub note: Option<String>,
    #[serde(default)]
    pub backfill: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClosePreview {
    pub booked_minor: i64,
    pub recalculated_minor: i64,
    pub difference_minor: i64,
}

const SELECT: &str = "
    SELECT d.id, d.name, d.account_id, d.payout_account_id, d.category_id, d.rate_ppm, d.every, d.start_on,
           d.first_payment_on, d.end_on, d.post_from, d.closed_on, d.close_rate_ppm, d.renewed_from,
           (SELECT n.id FROM deposits n WHERE n.renewed_from = d.id AND n.deleted = 0 LIMIT 1),
           d.note, a.currency, d.updated_hlc
    FROM deposits d JOIN accounts a ON a.id = d.account_id
    WHERE d.deleted = 0 AND a.deleted = 0";

fn from_row(r: &Row) -> rusqlite::Result<Deposit> {
    Ok(Deposit {
        id: r.get(0)?,
        name: r.get(1)?,
        account_id: r.get(2)?,
        payout_account_id: r.get(3)?,
        category_id: r.get(4)?,
        rate_ppm: r.get(5)?,
        every: r.get(6)?,
        start_on: r.get(7)?,
        first_payment_on: r.get(8)?,
        end_on: r.get(9)?,
        post_from: r.get(10)?,
        closed_on: r.get(11)?,
        close_rate_ppm: r.get(12)?,
        renewed_from: r.get(13)?,
        renewed_by: r.get(14)?,
        note: r.get(15)?,
        currency: r.get(16)?,
        status: String::new(),
        interest_minor: 0,
        payment_count: 0,
        next_payment_on: None,
        next_payment_minor: None,
        updated_hlc: r.get(17)?,
    })
}

fn date(s: &str) -> NaiveDate {
    NaiveDate::parse_from_str(s, "%Y-%m-%d").unwrap_or_default()
}

fn parse_date(s: &str, field: &str) -> AppResult<NaiveDate> {
    NaiveDate::parse_from_str(s, "%Y-%m-%d").map_err(|_| AppError::Invalid(format!("invalid {field} {s:?}")))
}

fn months(every: &str) -> AppResult<Option<u32>> {
    Ok(match every {
        "month" => Some(1),
        "quarter" => Some(3),
        "year" => Some(12),
        "end" => None,
        _ => return Err(AppError::Invalid(format!("unknown interest period {every:?}"))),
    })
}

fn prefix(id: &str) -> String {
    format!("deposit:{id}:")
}

fn payment_key(id: &str, on: NaiveDate) -> String {
    format!("deposit:{id}:{on}")
}

fn close_key(id: &str) -> String {
    format!("deposit:{id}:close")
}

impl Deposit {
    fn start(&self) -> NaiveDate {
        date(&self.start_on)
    }

    fn end(&self) -> Option<NaiveDate> {
        self.end_on.as_deref().map(date)
    }

    fn closed(&self) -> Option<NaiveDate> {
        self.closed_on.as_deref().map(date)
    }

    fn interest_account(&self) -> &str {
        self.payout_account_id.as_deref().unwrap_or(&self.account_id)
    }

    fn capitalized(&self) -> bool {
        self.payout_account_id.is_none()
    }

    pub fn payment_dates(&self, until: NaiveDate) -> Vec<NaiveDate> {
        let start = self.start();
        let end = self.end();
        let closed = self.closed();
        let open = |p: NaiveDate| p > start && end.is_none_or(|e| p <= e) && closed.is_none_or(|c| p < c);
        let mut out = Vec::new();
        if let Ok(Some(step)) = months(&self.every) {
            let (base, offset) = match self.first_payment_on.as_deref() {
                Some(f) => (date(f), 0),
                None => (start, 1),
            };
            let mut n: u32 = offset;
            while let Some(p) = n.checked_mul(step).and_then(|m| base.checked_add_months(Months::new(m))) {
                if p > until || !open(p) {
                    break;
                }
                out.push(p);
                n += 1;
            }
        }
        if let Some(e) = end {
            if e <= until && open(e) && out.last() != Some(&e) {
                out.push(e);
            }
        }
        out
    }
}

fn days_in_year(day: NaiveDate) -> f64 {
    if NaiveDate::from_ymd_opt(day.year(), 2, 29).is_some() {
        366.0
    } else {
        365.0
    }
}

pub fn accrue(
    start_balance: i64,
    from: NaiveDate,
    changes: &[(NaiveDate, i64)],
    pays: &[NaiveDate],
    rate_ppm: i64,
    capitalize: bool,
) -> Vec<i64> {
    let mut out = Vec::with_capacity(pays.len());
    let mut balance = start_balance;
    let mut acc = 0f64;
    let mut c = 0;
    let mut day = from;
    for &pay in pays {
        while day < pay {
            while c < changes.len() && changes[c].0 <= day {
                balance += changes[c].1;
                c += 1;
            }
            acc += balance.max(0) as f64 * rate_ppm as f64 / 1_000_000.0 / days_in_year(day);
            day += Duration::days(1);
        }
        let amount = acc.round() as i64;
        out.push(amount);
        acc = 0.0;
        if capitalize {
            balance += amount;
        }
    }
    out
}

fn changes(conn: &Connection, account_id: &str, after: NaiveDate, before: NaiveDate, skip: Option<&str>) -> AppResult<Vec<(NaiveDate, i64)>> {
    let mut stmt = conn.prepare_cached(
        "SELECT occurred_on,
                CASE WHEN kind = 'income' AND account_id = ?1 THEN amount_minor
                     WHEN kind = 'expense' AND account_id = ?1 THEN -amount_minor
                     WHEN kind = 'transfer' AND account_id = ?1 THEN -amount_minor
                     WHEN kind = 'transfer' AND to_account_id = ?1 THEN coalesce(to_amount_minor, amount_minor)
                     ELSE 0 END,
                coalesce(occurrence_key, '')
         FROM transactions
         WHERE deleted = 0 AND (account_id = ?1 OR to_account_id = ?1) AND occurred_on > ?2 AND occurred_on < ?3
         ORDER BY occurred_on",
    )?;
    let rows = stmt.query_map(params![account_id, after.to_string(), before.to_string()], |r| {
        Ok((r.get::<_, String>(0)?, r.get::<_, i64>(1)?, r.get::<_, String>(2)?))
    })?;
    let mut out = Vec::new();
    for row in rows {
        let (on, delta, key) = row?;
        if skip.is_some_and(|p| key.starts_with(p)) {
            continue;
        }
        out.push((date(&on), delta));
    }
    Ok(out)
}

fn own_interest(conn: &Connection, dep: &Deposit, account_id: &str, until: NaiveDate) -> AppResult<i64> {
    let p = prefix(&dep.id);
    Ok(conn.query_row(
        "SELECT coalesce(sum(CASE WHEN kind = 'income' THEN amount_minor ELSE -amount_minor END), 0)
         FROM transactions
         WHERE deleted = 0 AND account_id = ?1 AND occurred_on <= ?2 AND substr(occurrence_key, 1, ?3) = ?4",
        params![account_id, until.to_string(), p.len() as i64, p],
        |r| r.get(0),
    )?)
}

fn interest_between(conn: &Connection, dep: &Deposit, from: NaiveDate, pays: &[NaiveDate], rate_ppm: i64, principal_only: bool) -> AppResult<Vec<i64>> {
    let Some(&last) = pays.last() else { return Ok(Vec::new()) };
    let p = prefix(&dep.id);
    let skip = principal_only.then_some(p.as_str());
    let mut start = accounts::get_as_of(conn, &dep.account_id, from)?.balance_minor;
    if principal_only {
        start -= own_interest(conn, dep, &dep.account_id, from)?;
    }
    let moves = changes(conn, &dep.account_id, from, last, skip)?;
    Ok(accrue(start, from, &moves, pays, rate_ppm, !principal_only && dep.capitalized()))
}

fn key_exists(conn: &Connection, key: &str) -> AppResult<bool> {
    Ok(conn
        .query_row("SELECT 1 FROM transactions WHERE occurrence_key = ?1", [key], |_| Ok(()))
        .optional()?
        .is_some())
}

fn put(
    db: &Db,
    conn: &Connection,
    dep: &Deposit,
    key: &str,
    on: NaiveDate,
    signed_minor: i64,
    stamp: Option<String>,
) -> AppResult<()> {
    let id = det_id("deposit", key);
    let exists = conn.query_row("SELECT 1 FROM transactions WHERE id = ?1", [&id], |_| Ok(())).optional()?.is_some();
    if signed_minor == 0 {
        if exists {
            conn.execute(
                "UPDATE transactions SET deleted = 1, occurrence_key = NULL, updated_hlc = ?2 WHERE id = ?1 AND deleted = 0",
                params![id, db.hlc.tick()],
            )?;
        }
        return Ok(());
    }
    let input = transactions::TransactionInput {
        kind: if signed_minor > 0 { "income" } else { "expense" }.into(),
        amount_minor: signed_minor.abs(),
        currency: None,
        occurred_on: on.to_string(),
        occurred_time: None,
        account_id: dep.interest_account().to_owned(),
        to_account_id: None,
        to_amount_minor: None,
        category_id: dep.category_id.clone(),
        counterparty: None,
        title: dep.name.clone(),
        note: None,
        tags: vec![],
        debt_id: None,
        goal_id: None,
    };
    if !exists {
        transactions::insert(
            db,
            conn,
            &input,
            transactions::SystemLinks { id: Some(id), recurring_rule_id: None, occurrence_key: Some(key), stamp },
        )?;
        return Ok(());
    }
    let currency = accounts::get(conn, &input.account_id)?.currency;
    conn.execute(
        "UPDATE transactions SET kind = ?2, amount_minor = ?3, currency = ?4, occurred_on = ?5, account_id = ?6,
                category_id = ?7, title = ?8, occurrence_key = ?9, deleted = 0, updated_hlc = ?10
         WHERE id = ?1",
        params![
            id, input.kind, input.amount_minor, currency, input.occurred_on, input.account_id,
            input.category_id, input.title, key, db.hlc.tick()
        ],
    )?;
    Ok(())
}

fn load(conn: &Connection) -> AppResult<Vec<Deposit>> {
    let mut stmt = conn.prepare(&format!("{SELECT} ORDER BY d.start_on, d.created_at"))?;
    let rows = stmt.query_map([], from_row)?;
    Ok(rows.collect::<Result<_, _>>()?)
}

fn load_one(conn: &Connection, id: &str) -> AppResult<Deposit> {
    conn.query_row(&format!("{SELECT} AND d.id = ?1"), [id], from_row)
        .optional()?
        .ok_or_else(|| AppError::NotFound(format!("deposit {id}")))
}

fn projection(conn: &Connection, dep: &Deposit, today: NaiveDate, to: NaiveDate) -> AppResult<Vec<(NaiveDate, i64)>> {
    if dep.closed_on.is_some() || dep.rate_ppm == 0 {
        return Ok(Vec::new());
    }
    let dates = dep.payment_dates(to);
    let due_from = today.max(date(&dep.post_from));
    let mut first = None;
    for (i, p) in dates.iter().enumerate() {
        if *p >= due_from && !key_exists(conn, &payment_key(&dep.id, *p))? {
            first = Some(i);
            break;
        }
    }
    let Some(i) = first else { return Ok(Vec::new()) };
    let from = if i == 0 { dep.start() } else { dates[i - 1] };
    let pays = &dates[i..];
    let amounts = interest_between(conn, dep, from, pays, dep.rate_ppm, false)?;
    Ok(pays.iter().copied().zip(amounts).collect())
}

fn status(dep: &Deposit, today: NaiveDate) -> &'static str {
    if dep.closed_on.is_some() {
        "closed"
    } else if dep.start() > today {
        "upcoming"
    } else if dep.end().is_some_and(|e| e <= today) {
        if dep.renewed_by.is_some() {
            "renewed"
        } else {
            "matured"
        }
    } else {
        "active"
    }
}

fn enrich(conn: &Connection, mut dep: Deposit, today: NaiveDate) -> AppResult<Deposit> {
    let p = prefix(&dep.id);
    let (sum, count): (i64, i64) = conn.query_row(
        "SELECT coalesce(sum(CASE WHEN kind = 'income' THEN amount_minor ELSE -amount_minor END), 0),
                coalesce(sum(occurrence_key <> ?3), 0)
         FROM transactions WHERE deleted = 0 AND substr(occurrence_key, 1, ?1) = ?2",
        params![p.len() as i64, p, close_key(&dep.id)],
        |r| Ok((r.get(0)?, r.get(1)?)),
    )?;
    dep.interest_minor = sum;
    dep.payment_count = count as u32;
    dep.status = status(&dep, today).into();
    let horizon = dep.end().unwrap_or(today).max(today) + Duration::days(366);
    if let Some(next) = dep.payment_dates(horizon).into_iter().find(|d| *d >= today.max(date(&dep.post_from))) {
        if let Some((on, minor)) = projection(conn, &dep, today, next)?.into_iter().next() {
            dep.next_payment_on = Some(on.to_string());
            dep.next_payment_minor = Some(minor);
        }
    }
    Ok(dep)
}

pub fn list(conn: &Connection, today: NaiveDate) -> AppResult<Vec<Deposit>> {
    load(conn)?.into_iter().map(|d| enrich(conn, d, today)).collect()
}

pub fn get(conn: &Connection, id: &str, today: NaiveDate) -> AppResult<Deposit> {
    enrich(conn, load_one(conn, id)?, today)
}

fn stop(dep: &Deposit) -> Option<NaiveDate> {
    dep.closed().or(dep.end())
}

fn check_overlap(conn: &Connection, id: Option<&str>, account_id: &str, start: NaiveDate, end: Option<NaiveDate>) -> AppResult<()> {
    for other in load(conn)?.iter().filter(|d| d.account_id == account_id && Some(d.id.as_str()) != id) {
        let starts_before_other_ends = stop(other).is_none_or(|s| start < s);
        let other_starts_before_end = end.is_none_or(|e| other.start() < e);
        if starts_before_other_ends && other_starts_before_end {
            return Err(AppError::Invalid(format!("the account already has the deposit {:?} for this time", other.name)));
        }
    }
    Ok(())
}

pub fn upsert(db: &Db, input: DepositInput, today: NaiveDate) -> AppResult<Deposit> {
    let name = input.name.trim();
    if name.is_empty() {
        return Err(AppError::Invalid("deposit name is required".into()));
    }
    if !(0..=MAX_RATE_PPM).contains(&input.rate_ppm) {
        return Err(AppError::Invalid("interest rate must be between 0 and 1000 %".into()));
    }
    let step = months(&input.every)?;
    let start = parse_date(&input.start_on, "start date")?;
    let end = input.end_on.as_deref().map(|s| parse_date(s, "end date")).transpose()?;
    if end.is_some_and(|e| e <= start) {
        return Err(AppError::Invalid("end date must be after the start date".into()));
    }
    if step.is_none() && end.is_none() {
        return Err(AppError::Invalid("interest at the end needs an end date".into()));
    }
    let first = match (step, input.first_payment_on.as_deref()) {
        (Some(_), Some(s)) => Some(parse_date(s, "first payment")?),
        _ => None,
    };
    if first.is_some_and(|f| f <= start || end.is_some_and(|e| f > e)) {
        return Err(AppError::Invalid("first payment must be after the start date and not after the end date".into()));
    }
    let payout = input.payout_account_id.filter(|p| !p.is_empty() && *p != input.account_id);

    let mut conn = db.conn();
    let tx = conn.transaction()?;
    let account = accounts::get(&tx, &input.account_id)?;
    if let Some(p) = &payout {
        if accounts::get(&tx, p)?.currency != account.currency {
            return Err(AppError::Invalid("the interest account must have the same currency as the deposit".into()));
        }
    }
    check_overlap(&tx, input.id.as_deref(), &input.account_id, start, end)?;
    let post_from = if input.backfill { start } else { today.max(start) }.to_string();
    let first = first.map(|f| f.to_string());
    let note = input.note.as_deref().map(str::trim).filter(|n| !n.is_empty());
    let hlc = db.hlc.tick();
    let id = match &input.id {
        Some(id) => {
            let n = tx.execute(
                "UPDATE deposits SET name = ?2, account_id = ?3, payout_account_id = ?4, category_id = ?5,
                        rate_ppm = ?6, every = ?7, start_on = ?8, first_payment_on = ?9, end_on = ?10,
                        note = ?11, updated_hlc = ?12, post_from = CASE WHEN ?13 THEN ?14 ELSE post_from END
                 WHERE id = ?1 AND deleted = 0",
                params![
                    id, name, input.account_id, payout, input.category_id, input.rate_ppm, input.every,
                    input.start_on, first, input.end_on, note, hlc, input.backfill, post_from
                ],
            )?;
            if n == 0 {
                return Err(AppError::NotFound(format!("deposit {id}")));
            }
            id.clone()
        }
        None => {
            let id = new_id();
            tx.execute(
                "INSERT INTO deposits (id, name, account_id, payout_account_id, category_id, rate_ppm, every,
                        start_on, first_payment_on, end_on, post_from, note, created_at, device_id, updated_hlc)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)",
                params![
                    id, name, input.account_id, payout, input.category_id, input.rate_ppm, input.every,
                    input.start_on, first, input.end_on, post_from, note, now_rfc3339(), db.device_id(), hlc
                ],
            )?;
            id
        }
    };
    tx.commit()?;
    drop(conn);
    materialize_due(db, today)?;
    get(&db.conn(), &id, today)
}

pub fn delete(db: &Db, id: &str) -> AppResult<()> {
    let n = db.conn().execute(
        "UPDATE deposits SET deleted = 1, updated_hlc = ?2 WHERE id = ?1 AND deleted = 0",
        params![id, db.hlc.tick()],
    )?;
    if n == 0 {
        return Err(AppError::NotFound(format!("deposit {id}")));
    }
    Ok(())
}

pub fn renew(db: &Db, id: &str, end_on: &str, rate_ppm: i64, today: NaiveDate) -> AppResult<Deposit> {
    let new_end = parse_date(end_on, "end date")?;
    if !(0..=MAX_RATE_PPM).contains(&rate_ppm) {
        return Err(AppError::Invalid("interest rate must be between 0 and 1000 %".into()));
    }
    let new_id = {
        let mut conn = db.conn();
        let tx = conn.transaction()?;
        let dep = load_one(&tx, id)?;
        let Some(old_end) = dep.end() else {
            return Err(AppError::Invalid("only a deposit with an end date can be extended".into()));
        };
        if dep.closed_on.is_some() {
            return Err(AppError::Invalid("a closed deposit cannot be extended".into()));
        }
        if dep.renewed_by.is_some() {
            return Err(AppError::Invalid("this deposit has already been extended".into()));
        }
        if new_end <= old_end {
            return Err(AppError::Invalid("the new end date must be after the current one".into()));
        }
        let new_id = new_id();
        tx.execute(
            "INSERT INTO deposits (id, name, account_id, payout_account_id, category_id, rate_ppm, every,
                    start_on, end_on, post_from, renewed_from, note, created_at, device_id, updated_hlc)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?8, ?10, ?11, ?12, ?13, ?14)",
            params![
                new_id, dep.name, dep.account_id, dep.payout_account_id, dep.category_id, rate_ppm, dep.every,
                old_end.to_string(), new_end.to_string(), dep.id, dep.note, now_rfc3339(), db.device_id(), db.hlc.tick()
            ],
        )?;
        tx.commit()?;
        new_id
    };
    materialize_due(db, today)?;
    get(&db.conn(), &new_id, today)
}

fn close_numbers(conn: &Connection, dep: &Deposit, on: NaiveDate, rate_ppm: i64) -> AppResult<ClosePreview> {
    let post_from = date(&dep.post_from);
    let mut from = dep.start();
    for p in dep.payment_dates(on - Duration::days(1)) {
        if p >= post_from {
            break;
        }
        from = p;
    }
    let p = prefix(&dep.id);
    let booked: i64 = conn.query_row(
        "SELECT coalesce(sum(CASE WHEN kind = 'income' THEN amount_minor ELSE -amount_minor END), 0)
         FROM transactions
         WHERE deleted = 0 AND occurred_on < ?1 AND substr(occurrence_key, 1, ?2) = ?3 AND occurrence_key <> ?4",
        params![on.to_string(), p.len() as i64, p, close_key(&dep.id)],
        |r| r.get(0),
    )?;
    let recalculated = if on > from { interest_between(conn, dep, from, &[on], rate_ppm, true)?[0] } else { 0 };
    Ok(ClosePreview { booked_minor: booked, recalculated_minor: recalculated, difference_minor: recalculated - booked })
}

fn check_close(dep: &Deposit, on: NaiveDate, rate_ppm: i64, today: NaiveDate) -> AppResult<()> {
    if dep.closed_on.is_some() {
        return Err(AppError::Invalid("the deposit is already closed".into()));
    }
    if !(0..=MAX_RATE_PPM).contains(&rate_ppm) {
        return Err(AppError::Invalid("interest rate must be between 0 and 1000 %".into()));
    }
    if on < dep.start() || on > today {
        return Err(AppError::Invalid("the closing date must be between the start date and today".into()));
    }
    if dep.end().is_some_and(|e| on >= e) {
        return Err(AppError::Invalid("the closing date must be before the end date".into()));
    }
    Ok(())
}

pub fn close_preview(conn: &Connection, id: &str, on: &str, rate_ppm: i64, today: NaiveDate) -> AppResult<ClosePreview> {
    let on = parse_date(on, "closing date")?;
    let dep = load_one(conn, id)?;
    check_close(&dep, on, rate_ppm, today)?;
    let mut open = dep.clone();
    open.closed_on = Some(on.to_string());
    let mut numbers = close_numbers(conn, &open, on, rate_ppm)?;
    let later: i64 = conn.query_row(
        "SELECT coalesce(sum(CASE WHEN kind = 'income' THEN amount_minor ELSE -amount_minor END), 0)
         FROM transactions
         WHERE deleted = 0 AND occurred_on >= ?1 AND substr(occurrence_key, 1, ?2) = ?3",
        params![on.to_string(), prefix(id).len() as i64, prefix(id)],
        |r| r.get(0),
    )?;
    numbers.booked_minor += later;
    numbers.difference_minor -= later;
    Ok(numbers)
}

pub fn close(db: &Db, id: &str, on: &str, rate_ppm: i64, today: NaiveDate) -> AppResult<Deposit> {
    let on = parse_date(on, "closing date")?;
    {
        let mut conn = db.conn();
        let tx = conn.transaction()?;
        let mut dep = load_one(&tx, id)?;
        check_close(&dep, on, rate_ppm, today)?;
        let p = prefix(id);
        tx.execute(
            "UPDATE transactions SET deleted = 1, occurrence_key = NULL, updated_hlc = ?4
             WHERE deleted = 0 AND occurred_on >= ?1 AND substr(occurrence_key, 1, ?2) = ?3",
            params![on.to_string(), p.len() as i64, p, db.hlc.tick()],
        )?;
        dep.closed_on = Some(on.to_string());
        let numbers = close_numbers(&tx, &dep, on, rate_ppm)?;
        put(db, &tx, &dep, &close_key(id), on, numbers.difference_minor, None)?;
        tx.execute(
            "UPDATE deposits SET closed_on = ?2, close_rate_ppm = ?3, updated_hlc = ?4 WHERE id = ?1",
            params![id, on.to_string(), rate_ppm, db.hlc.tick()],
        )?;
        tx.commit()?;
    }
    get(&db.conn(), id, today)
}

pub fn reopen(db: &Db, id: &str, today: NaiveDate) -> AppResult<Deposit> {
    {
        let mut conn = db.conn();
        let tx = conn.transaction()?;
        let dep = load_one(&tx, id)?;
        if dep.closed_on.is_none() {
            return Err(AppError::Invalid("the deposit is not closed".into()));
        }
        put(db, &tx, &dep, &close_key(id), date(dep.closed_on.as_deref().unwrap_or_default()), 0, None)?;
        tx.execute(
            "UPDATE deposits SET closed_on = NULL, close_rate_ppm = NULL, updated_hlc = ?2 WHERE id = ?1",
            params![id, db.hlc.tick()],
        )?;
        tx.commit()?;
    }
    materialize_due(db, today)?;
    get(&db.conn(), id, today)
}

fn book_due(db: &Db, conn: &Connection, dep: &Deposit, today: NaiveDate) -> AppResult<usize> {
    if dep.rate_ppm == 0 {
        return Ok(0);
    }
    let post_from = date(&dep.post_from);
    let dates = dep.payment_dates(today);
    let mut posted = 0;
    for (i, &p) in dates.iter().enumerate() {
        let key = payment_key(&dep.id, p);
        if p < post_from || key_exists(conn, &key)? {
            continue;
        }
        let from = if i == 0 { dep.start() } else { dates[i - 1] };
        let amount = interest_between(conn, dep, from, &[p], dep.rate_ppm, false)?[0];
        if amount > 0 {
            put(db, conn, dep, &key, p, amount, Some(db.hlc.auto(&dep.updated_hlc)))?;
            posted += 1;
        }
    }
    Ok(posted)
}

pub fn materialize_due(db: &Db, today: NaiveDate) -> AppResult<usize> {
    let mut conn = db.conn();
    let tx = conn.transaction()?;
    let mut posted = 0;
    for dep in load(&tx)? {
        match book_due(db, &tx, &dep, today) {
            Ok(n) => posted += n,
            Err(e) => eprintln!("deposits: {} not booked: {e}", dep.id),
        }
    }
    tx.commit()?;
    Ok(posted)
}

pub fn drop_outdated(db: &Db, conn: &Connection) -> AppResult<usize> {
    let mut dropped = 0;
    for dep in load(conn)? {
        let Some(closed_on) = &dep.closed_on else { continue };
        let p = prefix(&dep.id);
        dropped += conn.execute(
            "UPDATE transactions SET deleted = 1, occurrence_key = NULL, updated_hlc = ?5
             WHERE deleted = 0 AND occurred_on >= ?1 AND substr(occurrence_key, 1, ?2) = ?3 AND occurrence_key <> ?4
               AND substr(updated_hlc, 1, ?6) = ?7",
            params![
                closed_on, p.len() as i64, p, close_key(&dep.id), db.hlc.auto(&dep.updated_hlc),
                AUTO_PREFIX.len() as i64, AUTO_PREFIX
            ],
        )?;
    }
    Ok(dropped)
}

pub fn occurrences(conn: &Connection, today: NaiveDate, to: NaiveDate) -> AppResult<Vec<Occurrence>> {
    let mut out = Vec::new();
    for dep in load(conn)? {
        for (on, amount) in projection(conn, &dep, today, to)? {
            if amount <= 0 {
                continue;
            }
            out.push(Occurrence {
                rule_id: format!("deposit:{}", dep.id),
                date: on.to_string(),
                time: None,
                title: dep.name.clone(),
                kind: "income".into(),
                amount_minor: amount,
                currency: dep.currency.clone(),
                account_id: dep.interest_account().to_owned(),
                to_account_id: None,
                category_id: dep.category_id.clone(),
                debt_id: None,
                auto_post: true,
                overdue: false,
                planned: false,
            });
        }
    }
    out.sort_by(|a, b| a.date.cmp(&b.date));
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn d(s: &str) -> NaiveDate {
        date(s)
    }

    fn account(db: &Db, name: &str, opening: i64) -> String {
        accounts::upsert(
            db,
            accounts::AccountInput {
                id: None,
                name: name.into(),
                kind: "savings".into(),
                currency: "EUR".into(),
                opening_minor: opening,
                color: None,
                archived: false,
                icon: None,
                credit_limit_minor: None,
            },
        )
        .unwrap()
        .id
    }

    fn input(account_id: &str, rate_pct: i64, every: &str, start: &str, end: Option<&str>) -> DepositInput {
        DepositInput {
            id: None,
            name: "Festgeld".into(),
            account_id: account_id.into(),
            payout_account_id: None,
            category_id: None,
            rate_ppm: rate_pct * 10_000,
            every: every.into(),
            start_on: start.into(),
            first_payment_on: None,
            end_on: end.map(str::to_owned),
            note: None,
            backfill: true,
        }
    }

    fn postings(db: &Db, id: &str) -> Vec<(String, String, i64, String)> {
        let p = prefix(id);
        db.conn()
            .prepare(
                "SELECT occurred_on, kind, amount_minor, account_id FROM transactions
                 WHERE deleted = 0 AND substr(occurrence_key, 1, ?1) = ?2 ORDER BY occurred_on, kind",
            )
            .unwrap()
            .query_map(params![p.len() as i64, p], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)))
            .unwrap()
            .collect::<Result<_, _>>()
            .unwrap()
    }

    fn deposit_money(db: &Db, to: &str, cents: i64, on: &str) {
        let from = accounts::list(&db.conn()).unwrap().into_iter().find(|a| a.name == "Cash").unwrap().id;
        transactions::create(
            db,
            transactions::TransactionInput {
                kind: "transfer".into(),
                amount_minor: cents,
                currency: None,
                occurred_on: on.into(),
                occurred_time: None,
                account_id: from,
                to_account_id: Some(to.into()),
                to_amount_minor: None,
                category_id: None,
                counterparty: None,
                title: "Top-up".into(),
                note: None,
                tags: vec![],
                debt_id: None,
                goal_id: None,
            },
        )
        .unwrap();
    }

    #[test]
    fn accrues_day_by_day_with_actual_days() {
        let jan = d("2025-01-01");
        assert_eq!(accrue(10_000_000, jan, &[], &[d("2025-02-01")], 120_000, false), [101_918]);
        let two = accrue(10_000_000, jan, &[], &[d("2025-02-01"), d("2025-03-01")], 120_000, true);
        assert_eq!(two[0], 101_918);
        assert_eq!(two[1], (10_101_918.0f64 * 0.12 * 28.0 / 365.0).round() as i64, "second month earns on the capitalized balance");
        let simple = accrue(10_000_000, jan, &[], &[d("2025-02-01"), d("2025-03-01")], 120_000, false);
        assert_eq!(simple[1], (10_000_000.0f64 * 0.12 * 28.0 / 365.0).round() as i64);
        let leap = accrue(10_000_000, d("2024-01-01"), &[], &[d("2024-02-01")], 120_000, false);
        assert_eq!(leap, [(10_000_000.0f64 * 0.12 * 31.0 / 366.0).round() as i64]);
        let topped = accrue(10_000_000, jan, &[(d("2025-01-16"), 5_000_000)], &[d("2025-02-01")], 120_000, false);
        let expected = (10_000_000.0f64 * 0.12 * 15.0 / 365.0 + 15_000_000.0 * 0.12 * 16.0 / 365.0).round() as i64;
        assert_eq!(topped, [expected], "a top-up earns from the day it arrives");
        assert_eq!(accrue(-500, jan, &[], &[d("2025-02-01")], 120_000, false), [0]);
    }

    #[test]
    fn schedule_follows_period_first_payment_and_end() {
        let db = Db::open_in_memory().unwrap();
        let acc = account(&db, "Deposit", 0);
        let id = upsert(&db, input(&acc, 10, "quarter", "2025-01-31", Some("2025-12-15")), d("2025-01-31")).unwrap().id;
        let mut dep = load_one(&db.conn(), &id).unwrap();
        let s = |v: Vec<NaiveDate>| v.iter().map(|d| d.to_string()).collect::<Vec<_>>();
        assert_eq!(s(dep.payment_dates(d("2030-01-01"))), ["2025-04-30", "2025-07-31", "2025-10-31", "2025-12-15"]);
        dep.every = "month".into();
        dep.first_payment_on = Some("2025-02-28".into());
        assert_eq!(s(dep.payment_dates(d("2025-05-01"))), ["2025-02-28", "2025-03-28", "2025-04-28"]);
        dep.every = "end".into();
        assert_eq!(s(dep.payment_dates(d("2030-01-01"))), ["2025-12-15"]);
        dep.closed_on = Some("2025-12-15".into());
        assert!(dep.payment_dates(d("2030-01-01")).is_empty());
    }

    #[test]
    fn books_capitalized_interest_once_and_compounds() {
        let db = Db::open_in_memory().unwrap();
        let acc = account(&db, "Deposit", 10_000_000);
        let today = d("2025-03-10");
        let dep = upsert(&db, input(&acc, 12, "month", "2025-01-01", Some("2026-01-01")), today).unwrap();
        let got = postings(&db, &dep.id);
        assert_eq!(got.len(), 2);
        assert_eq!((got[0].0.as_str(), got[0].2), ("2025-02-01", 101_918));
        let second = (10_101_918.0f64 * 0.12 * 28.0 / 365.0).round() as i64;
        assert_eq!((got[1].0.as_str(), got[1].2), ("2025-03-01", second));
        assert!(got.iter().all(|p| p.1 == "income" && p.3 == acc));
        assert_eq!(materialize_due(&db, today).unwrap(), 0, "nothing twice");

        let listed = get(&db.conn(), &dep.id, today).unwrap();
        assert_eq!(listed.status, "active");
        assert_eq!(listed.interest_minor, 101_918 + second);
        assert_eq!(listed.payment_count, 2);
        assert_eq!(listed.next_payment_on.as_deref(), Some("2025-04-01"));
        let april = ((10_101_918 + second) as f64 * 0.12 * 31.0 / 365.0).round() as i64;
        assert_eq!(listed.next_payment_minor, Some(april));

        let ahead = occurrences(&db.conn(), today, d("2025-05-31")).unwrap();
        assert_eq!(ahead.iter().map(|o| o.date.as_str()).collect::<Vec<_>>(), ["2025-04-01", "2025-05-01"]);
        assert_eq!(ahead[0].amount_minor, april);
        assert!(ahead[1].amount_minor > april * 30 / 31, "May earns on April's interest too");
    }

    #[test]
    fn pays_to_another_account_without_compounding() {
        let db = Db::open_in_memory().unwrap();
        let acc = account(&db, "Deposit", 10_000_000);
        let checking = account(&db, "Checking", 0);
        let mut i = input(&acc, 12, "month", "2025-01-01", None);
        i.payout_account_id = Some(checking.clone());
        let dep = upsert(&db, i, d("2025-03-10")).unwrap();
        let got = postings(&db, &dep.id);
        assert_eq!(got.iter().map(|p| (p.2, p.3.as_str())).collect::<Vec<_>>(), [(101_918, checking.as_str()), ((10_000_000.0f64 * 0.12 * 28.0 / 365.0).round() as i64, checking.as_str())]);
    }

    #[test]
    fn without_backfill_only_future_payments_are_booked() {
        let db = Db::open_in_memory().unwrap();
        let acc = account(&db, "Deposit", 10_000_000);
        let mut i = input(&acc, 12, "month", "2025-01-01", None);
        i.backfill = false;
        let dep = upsert(&db, i, d("2025-03-10")).unwrap();
        assert!(postings(&db, &dep.id).is_empty());
        assert_eq!(materialize_due(&db, d("2025-04-01")).unwrap(), 1);
        let got = postings(&db, &dep.id);
        assert_eq!((got[0].0.as_str(), got[0].2), ("2025-04-01", (10_000_000.0f64 * 0.12 * 31.0 / 365.0).round() as i64));
    }

    #[test]
    fn deleted_payment_stays_deleted() {
        let db = Db::open_in_memory().unwrap();
        let acc = account(&db, "Deposit", 10_000_000);
        let dep = upsert(&db, input(&acc, 12, "month", "2025-01-01", None), d("2025-02-01")).unwrap();
        let tx = transactions::list(&db.conn(), &Default::default()).unwrap().into_iter().find(|t| t.title == "Festgeld").unwrap();
        transactions::delete(&db, &tx.id, false).unwrap();
        assert_eq!(materialize_due(&db, d("2025-02-01")).unwrap(), 0);
        assert!(postings(&db, &dep.id).is_empty());
    }

    #[test]
    fn refuses_overlapping_deposits_and_bad_input() {
        let db = Db::open_in_memory().unwrap();
        let acc = account(&db, "Deposit", 0);
        let today = d("2025-01-01");
        upsert(&db, input(&acc, 5, "month", "2025-01-01", Some("2026-01-01")), today).unwrap();
        assert!(upsert(&db, input(&acc, 5, "month", "2025-06-01", None), today).is_err());
        assert!(upsert(&db, input(&acc, 5, "month", "2026-01-01", None), today).is_ok(), "a follow-up from the end date fits");
        let other = account(&db, "Other", 0);
        assert!(upsert(&db, input(&other, 5, "end", "2025-01-01", None), today).is_err(), "end needs an end date");
        assert!(upsert(&db, input(&other, 5, "month", "2025-01-01", Some("2024-12-01")), today).is_err());
        assert!(upsert(&db, input(&other, 2000, "month", "2025-01-01", None), today).is_err());
        let usd = accounts::upsert(
            &db,
            accounts::AccountInput { id: None, name: "USD".into(), kind: "checking".into(), currency: "USD".into(), opening_minor: 0, color: None, archived: false, icon: None, credit_limit_minor: None },
        )
        .unwrap()
        .id;
        let mut i = input(&other, 5, "month", "2025-01-01", None);
        i.payout_account_id = Some(usd);
        assert!(upsert(&db, i, today).is_err());
    }

    #[test]
    fn renewal_starts_a_new_term_at_the_end_date() {
        let db = Db::open_in_memory().unwrap();
        let acc = account(&db, "Deposit", 10_000_000);
        let today = d("2025-04-01");
        let dep = upsert(&db, input(&acc, 12, "end", "2025-01-01", Some("2025-04-01")), today).unwrap();
        let first = postings(&db, &dep.id);
        assert_eq!(first.len(), 1);
        assert_eq!(first[0].2, (10_000_000.0f64 * 0.12 * 90.0 / 365.0).round() as i64);

        let next = renew(&db, &dep.id, "2025-07-01", 100_000, today).unwrap();
        assert_eq!((next.start_on.as_str(), next.end_on.as_deref(), next.rate_ppm), ("2025-04-01", Some("2025-07-01"), 100_000));
        assert_eq!(next.renewed_from.as_deref(), Some(dep.id.as_str()));
        assert_eq!(get(&db.conn(), &dep.id, today).unwrap().status, "renewed");
        assert!(renew(&db, &dep.id, "2025-10-01", 100_000, today).is_err(), "only once");

        materialize_due(&db, d("2025-07-01")).unwrap();
        let second = postings(&db, &next.id);
        let base = 10_000_000 + first[0].2;
        assert_eq!(second[0].2, (base as f64 * 0.10 * 91.0 / 365.0).round() as i64, "the new term earns on the capitalized balance");
    }

    #[test]
    fn early_closure_recalculates_booked_interest() {
        let db = Db::open_in_memory().unwrap();
        let acc = account(&db, "Deposit", 10_000_000);
        let today = d("2025-03-15");
        let dep = upsert(&db, input(&acc, 12, "month", "2025-01-01", Some("2026-01-01")), today).unwrap();
        let booked: i64 = postings(&db, &dep.id).iter().map(|p| p.2).sum();

        let preview = close_preview(&db.conn(), &dep.id, "2025-03-15", 0, today).unwrap();
        assert_eq!((preview.booked_minor, preview.recalculated_minor, preview.difference_minor), (booked, 0, -booked));
        let closed = close(&db, &dep.id, "2025-03-15", 0, today).unwrap();
        assert_eq!(closed.status, "closed");
        assert_eq!(closed.interest_minor, 0);
        assert_eq!(accounts::get_as_of(&db.conn(), &acc, today).unwrap().balance_minor, 10_000_000);
        let got = postings(&db, &dep.id);
        assert_eq!(got.last().map(|p| (p.0.as_str(), p.1.as_str(), p.2)), Some(("2025-03-15", "expense", booked)));
        assert_eq!(materialize_due(&db, d("2025-06-01")).unwrap(), 0, "no interest after closing");
        assert!(occurrences(&db.conn(), today, d("2025-12-31")).unwrap().is_empty());

        let reopened = reopen(&db, &dep.id, today).unwrap();
        assert_eq!(reopened.interest_minor, booked);
        let closed = close(&db, &dep.id, "2025-03-15", 10_000, today).unwrap();
        let at_demand = (10_000_000.0f64 * 0.01 * 73.0 / 365.0).round() as i64;
        assert_eq!(closed.interest_minor, at_demand, "everything is recalculated at the closing rate on the money paid in");
    }

    #[test]
    fn closing_in_the_past_removes_later_payments() {
        let db = Db::open_in_memory().unwrap();
        let acc = account(&db, "Deposit", 0);
        deposit_money(&db, &acc, 10_000_000, "2025-01-01");
        let today = d("2025-04-10");
        let dep = upsert(&db, input(&acc, 12, "month", "2025-01-01", None), today).unwrap();
        assert_eq!(postings(&db, &dep.id).len(), 3);
        let preview = close_preview(&db.conn(), &dep.id, "2025-02-15", 0, today).unwrap();
        let all: i64 = postings(&db, &dep.id).iter().map(|p| p.2).sum();
        assert_eq!(preview.booked_minor, all);
        let closed = close(&db, &dep.id, "2025-02-15", 0, today).unwrap();
        assert_eq!(closed.interest_minor, 0);
        assert_eq!(postings(&db, &dep.id).iter().map(|p| p.0.as_str()).collect::<Vec<_>>(), ["2025-02-01", "2025-02-15"]);
        assert!(close(&db, &dep.id, "2025-02-20", 0, today).is_err(), "already closed");
        reopen(&db, &dep.id, today).unwrap();
        assert_eq!(postings(&db, &dep.id).len(), 3, "reopening books the removed payments again");
    }

    #[test]
    fn forecast_lists_projected_interest() {
        let db = Db::open_in_memory().unwrap();
        let acc = account(&db, "Deposit", 10_000_000);
        let today = d("2025-01-10");
        upsert(&db, input(&acc, 12, "month", "2025-01-01", None), today).unwrap();
        let fc = super::super::forecast::forecast(&db.conn(), "EUR", today, 40).unwrap();
        let interest: Vec<_> = fc.events.iter().filter(|e| e.rule_id.starts_with("deposit:")).collect();
        assert_eq!(interest.len(), 1);
        assert_eq!(interest[0].date, "2025-02-01");
        assert!(fc.next_income.is_none(), "interest is not the next income for safe-to-spend");
        let last = fc.accounts.iter().find(|a| a.account_id == acc).unwrap().balances.last().copied().unwrap();
        assert_eq!(last, 10_000_000 + 101_918);
    }
}
