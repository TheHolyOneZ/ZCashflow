use std::collections::HashMap;

use rusqlite::types::{Value as SqlValue, ValueRef};
use rusqlite::{params_from_iter, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};

use crate::db::Db;
use crate::domain::{deposits, recurring};
use crate::error::AppResult;

pub const TABLES: &[(&str, &str)] = &[
    ("accounts", "id"),
    ("account_balance_anchors", "account_id"),
    ("categories", "id"),
    ("counterparties", "id"),
    ("recurring_rules", "id"),
    ("debts", "id"),
    ("goals", "id"),
    ("budgets", "id"),
    ("deposits", "id"),
    ("transactions", "id"),
    ("notes", "id"),
    ("attachments", "id"),
    ("recurring_skips", "occurrence_key"),
    ("goal_allocations", "id"),
];

fn pk_of(tbl: &str) -> Option<&'static str> {
    TABLES.iter().find(|(t, _)| *t == tbl).map(|(_, pk)| *pk)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RowChange {
    pub tbl: String,
    pub row: Map<String, Value>,
}

fn to_json(v: ValueRef) -> Value {
    match v {
        ValueRef::Null => Value::Null,
        ValueRef::Integer(i) => Value::from(i),
        ValueRef::Real(f) => Value::from(f),
        ValueRef::Text(t) => Value::from(String::from_utf8_lossy(t).into_owned()),
        ValueRef::Blob(_) => Value::Null,
    }
}

fn to_sql(v: &Value) -> SqlValue {
    match v {
        Value::Null => SqlValue::Null,
        Value::Bool(b) => SqlValue::Integer(i64::from(*b)),
        Value::Number(n) => n.as_i64().map(SqlValue::Integer).unwrap_or_else(|| SqlValue::Real(n.as_f64().unwrap_or(0.0))),
        Value::String(s) => SqlValue::Text(s.clone()),
        other => SqlValue::Text(other.to_string()),
    }
}

pub fn max_seq(conn: &Connection) -> AppResult<i64> {
    Ok(conn.query_row("SELECT coalesce(max(seq), 0) FROM sync_changes", [], |r| r.get(0))?)
}

pub fn changes_since(conn: &Connection, since: i64, limit: usize) -> AppResult<(Vec<RowChange>, i64, bool)> {
    let entries: Vec<(i64, String, String)> = conn
        .prepare("SELECT seq, tbl, row_id FROM sync_changes WHERE seq > ?1 ORDER BY seq LIMIT ?2")?
        .query_map(rusqlite::params![since, limit as i64 + 1], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)))?
        .collect::<Result<_, _>>()?;
    let more = entries.len() > limit;
    let mut upto = since;
    let mut rows = Vec::new();
    for (seq, tbl, row_id) in entries.into_iter().take(limit) {
        upto = seq;
        let Some(pk) = pk_of(&tbl) else { continue };
        let mut stmt = conn.prepare_cached(&format!("SELECT * FROM {tbl} WHERE {pk} = ?1"))?;
        let names: Vec<String> = stmt.column_names().into_iter().map(str::to_owned).collect();
        let row = stmt
            .query_row([&row_id], |r| {
                let mut m = Map::new();
                for (i, n) in names.iter().enumerate() {
                    m.insert(n.clone(), to_json(r.get_ref(i)?));
                }
                Ok(m)
            })
            .optional()?;
        if let Some(row) = row {
            rows.push(RowChange { tbl, row });
        }
    }
    Ok((rows, upto, more))
}

#[derive(Debug, Default, Clone, Serialize)]
pub struct ApplyStats {
    pub applied: usize,
    pub skipped: usize,
    pub failed: usize,
}

fn columns(conn: &Connection, tbl: &str, cache: &mut HashMap<String, Vec<String>>) -> AppResult<Vec<String>> {
    if let Some(c) = cache.get(tbl) {
        return Ok(c.clone());
    }
    let cols: Vec<String> = conn
        .prepare(&format!("PRAGMA table_info({tbl})"))?
        .query_map([], |r| r.get::<_, String>(1))?
        .collect::<Result<_, _>>()?;
    cache.insert(tbl.to_owned(), cols.clone());
    Ok(cols)
}

fn upsert(conn: &Connection, tbl: &str, pk: &str, row: &Map<String, Value>, cols: &[String]) -> rusqlite::Result<usize> {
    let used: Vec<&String> = cols.iter().filter(|c| row.contains_key(c.as_str())).collect();
    let names = used.iter().map(|c| c.as_str()).collect::<Vec<_>>().join(", ");
    let marks = (1..=used.len()).map(|i| format!("?{i}")).collect::<Vec<_>>().join(", ");
    let updates = used
        .iter()
        .filter(|c| c.as_str() != pk)
        .map(|c| format!("{c} = excluded.{c}"))
        .collect::<Vec<_>>()
        .join(", ");
    let sql = format!("INSERT INTO {tbl} ({names}) VALUES ({marks}) ON CONFLICT({pk}) DO UPDATE SET {updates}");
    conn.execute(&sql, params_from_iter(used.iter().map(|c| to_sql(&row[c.as_str()]))))
}

pub fn apply(db: &Db, changes: &[RowChange], only: Option<&[&str]>) -> AppResult<ApplyStats> {
    let mut conn = db.conn();
    conn.pragma_update(None, "foreign_keys", "OFF")?;
    let result = apply_rows(db, &mut conn, changes, only);
    conn.pragma_update(None, "foreign_keys", "ON")?;
    result
}

fn apply_rows(db: &Db, conn: &mut Connection, changes: &[RowChange], only: Option<&[&str]>) -> AppResult<ApplyStats> {
    let tx = conn.transaction()?;
    let mut cache = HashMap::new();
    let mut stats = ApplyStats::default();

    let mut ordered: Vec<&RowChange> = changes.iter().collect();
    ordered.sort_by_key(|c| TABLES.iter().position(|(t, _)| *t == c.tbl).unwrap_or(usize::MAX));

    for change in ordered {
        let Some(pk) = pk_of(&change.tbl) else {
            stats.skipped += 1;
            continue;
        };
        if only.is_some_and(|o| !o.contains(&change.tbl.as_str())) {
            stats.skipped += 1;
            continue;
        }
        let (Some(Value::String(id)), Some(Value::String(incoming))) = (change.row.get(pk), change.row.get("updated_hlc")) else {
            stats.skipped += 1;
            continue;
        };
        let mut local: Option<String> = tx
            .query_row(&format!("SELECT updated_hlc FROM {} WHERE {pk} = ?1", change.tbl), [id], |r| r.get(0))
            .optional()?;
        if let Some(key) = change.row.get("occurrence_key").and_then(Value::as_str).filter(|_| change.tbl == "transactions") {
            let twin: Option<String> = tx
                .query_row("SELECT updated_hlc FROM transactions WHERE occurrence_key = ?1 AND id <> ?2", [key, id], |r| r.get(0))
                .optional()?;
            local = local.max(twin);
        }
        if local.as_deref().is_some_and(|l| l >= incoming.as_str()) {
            stats.skipped += 1;
            continue;
        }
        db.hlc.observe(incoming);
        let cols = columns(&tx, &change.tbl, &mut cache)?;
        tx.execute_batch("SAVEPOINT row_change")?;
        let written = match upsert(&tx, &change.tbl, pk, &change.row, &cols) {
            Ok(_) => Ok(()),
            Err(rusqlite::Error::SqliteFailure(e, Some(msg)))
                if e.code == rusqlite::ErrorCode::ConstraintViolation && msg.contains("occurrence_key") =>
            {
                tx.execute(
                    "UPDATE transactions SET occurrence_key = NULL, deleted = 1, updated_hlc = ?2
                     WHERE occurrence_key = ?1 AND id <> ?3",
                    rusqlite::params![change.row.get("occurrence_key").and_then(Value::as_str), db.hlc.tick(), id],
                )
                .and_then(|_| upsert(&tx, &change.tbl, pk, &change.row, &cols))
                .map(|_| ())
            }
            Err(e) => Err(e),
        };
        match written {
            Ok(()) => {
                tx.execute_batch("RELEASE row_change")?;
                stats.applied += 1;
            }
            Err(e) => {
                tx.execute_batch("ROLLBACK TO row_change; RELEASE row_change")?;
                eprintln!("sync: skipped {} {id}: {e}", change.tbl);
                stats.failed += 1;
            }
        }
    }
    if only.is_none() {
        recurring::revise_outdated(db, &tx)?;
        deposits::drop_outdated(db, &tx)?;
    }
    tx.commit()?;
    Ok(stats)
}

pub fn missing_blobs(db: &Db) -> AppResult<Vec<String>> {
    let shas: Vec<String> = db
        .conn()
        .prepare("SELECT DISTINCT sha256 FROM attachments WHERE deleted = 0")?
        .query_map([], |r| r.get(0))?
        .collect::<Result<_, _>>()?;
    Ok(shas.into_iter().filter(|s| !crate::domain::attachments::original_path(db, s).exists()).collect())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::domain::{accounts, transactions};

    fn expense(db: &Db, title: &str) -> transactions::Transaction {
        let acc = accounts::list(&db.conn()).unwrap()[0].id.clone();
        transactions::create(
            db,
            transactions::TransactionInput {
                kind: "expense".into(),
                amount_minor: 500,
                currency: None,
                occurred_on: "2026-10-08".into(),
                occurred_time: None,
                account_id: acc,
                to_account_id: None,
                to_amount_minor: None,
                category_id: None,
                counterparty: Some("Bäckerei".into()),
                title: title.into(),
                note: None,
                tags: vec![],
                debt_id: None,
                goal_id: None,
            },
        )
        .unwrap()
    }

    fn sync(from: &Db, to: &Db, cursor: &mut i64) -> ApplyStats {
        let (rows, upto, _) = changes_since(&from.conn(), *cursor, 10_000).unwrap();
        *cursor = upto;
        apply(to, &rows, None).unwrap()
    }

    #[test]
    fn deposits_and_account_order_reach_the_other_device() {
        use crate::domain::deposits;
        let a = Db::open_in_memory().unwrap();
        let b = Db::open_in_memory().unwrap();
        let (mut ca, mut cb) = (0, 0);
        sync(&a, &b, &mut ca);
        sync(&b, &a, &mut cb);
        let cash = accounts::list(&a.conn()).unwrap()[0].id.clone();
        let savings = accounts::upsert(
            &a,
            accounts::AccountInput { id: None, name: "Savings".into(), kind: "savings".into(), currency: "EUR".into(), opening_minor: 100_000, color: None, archived: false, icon: None, credit_limit_minor: None },
        )
        .unwrap()
        .id;
        accounts::reorder(&a, &[savings.clone(), cash.clone()]).unwrap();
        let today = chrono::NaiveDate::from_ymd_opt(2026, 3, 1).unwrap();
        let dep = deposits::upsert(
            &a,
            deposits::DepositInput {
                id: None,
                name: "Deposit".into(),
                account_id: savings.clone(),
                payout_account_id: None,
                category_id: None,
                rate_ppm: 50_000,
                every: "month".into(),
                start_on: "2026-01-01".into(),
                first_payment_on: None,
                end_on: None,
                note: None,
                backfill: true,
            },
            today,
        )
        .unwrap();
        assert_eq!(dep.payment_count, 2);
        sync(&a, &b, &mut ca);

        let order: Vec<String> = accounts::list(&b.conn()).unwrap().into_iter().map(|x| x.id).collect();
        assert_eq!(order, [savings, cash]);
        let on_b = deposits::get(&b.conn(), &dep.id, today).unwrap();
        assert_eq!((on_b.interest_minor, on_b.payment_count), (dep.interest_minor, 2));
        assert_eq!(deposits::materialize_due(&b, today).unwrap(), 0, "the other device doesn't book the same interest again");
    }

    #[test]
    fn account_icon_and_credit_limit_reach_the_other_device() {
        let a = Db::open_in_memory().unwrap();
        let b = Db::open_in_memory().unwrap();
        let (mut ca, mut cb) = (0, 0);
        sync(&a, &b, &mut ca);
        sync(&b, &a, &mut cb);
        let card = accounts::upsert(
            &a,
            accounts::AccountInput {
                id: None,
                name: "Card".into(),
                kind: "credit".into(),
                currency: "EUR".into(),
                opening_minor: 0,
                color: None,
                archived: false,
                icon: Some(Some("credit-card".into())),
                credit_limit_minor: Some(Some(5_000_000)),
            },
        )
        .unwrap();
        sync(&a, &b, &mut ca);
        let on_b = accounts::get(&b.conn(), &card.id).unwrap();
        assert_eq!(on_b.icon.as_deref(), Some("credit-card"));
        assert_eq!(on_b.credit_limit_minor, Some(5_000_000));

        let mut old = serde_json::Map::new();
        for (k, v) in [
            ("id", serde_json::json!(card.id)),
            ("name", serde_json::json!("Visa")),
            ("kind", serde_json::json!("credit")),
            ("currency", serde_json::json!("EUR")),
            ("opening_minor", serde_json::json!(0)),
            ("archived", serde_json::json!(0)),
            ("created_at", serde_json::json!("2026-01-01T00:00:00Z")),
            ("device_id", serde_json::json!("old-device")),
            ("updated_hlc", serde_json::json!(b.hlc.tick())),
            ("deleted", serde_json::json!(0)),
        ] {
            old.insert(k.into(), v);
        }
        let conn = b.conn();
        let cols = columns(&conn, "accounts", &mut HashMap::new()).unwrap();
        upsert(&conn, "accounts", "id", &old, &cols).unwrap();
        drop(conn);
        let after = accounts::get(&b.conn(), &card.id).unwrap();
        assert_eq!(after.name, "Visa");
        assert_eq!(after.credit_limit_minor, Some(5_000_000), "a row from an older device without the columns keeps them");
    }

    fn monthly_rule(db: &Db, id: Option<String>, start_on: &str, amount_minor: i64, today: chrono::NaiveDate) -> String {
        let acc = accounts::list(&db.conn()).unwrap()[0].id.clone();
        recurring::upsert(
            db,
            recurring::RecurringInput {
                id,
                title: "Rent".into(),
                kind: "expense".into(),
                amount_minor,
                account_id: acc,
                to_account_id: None,
                category_id: None,
                counterparty: None,
                freq: "monthly".into(),
                interval_n: 1,
                start_on: start_on.into(),
                end_on: None,
                max_count: None,
                auto_post: true,
                backfill: false,
                occurred_time: None,
                note: None,
            },
            today,
        )
        .unwrap()
        .id
    }

    fn with_amount(t: &transactions::Transaction, amount_minor: i64) -> transactions::TransactionInput {
        transactions::TransactionInput {
            kind: t.kind.clone(),
            amount_minor,
            currency: None,
            occurred_on: t.occurred_on.clone(),
            occurred_time: None,
            account_id: t.account_id.clone(),
            to_account_id: None,
            to_amount_minor: None,
            category_id: None,
            counterparty: None,
            title: t.title.clone(),
            note: None,
            tags: vec![],
            debt_id: None,
            goal_id: None,
        }
    }

    fn booked(db: &Db) -> Vec<(String, i64)> {
        let mut out: Vec<(String, i64)> = transactions::list(&db.conn(), &Default::default())
            .unwrap()
            .into_iter()
            .map(|t| (t.occurred_on, t.amount_minor))
            .collect();
        out.sort();
        out
    }

    fn paired() -> (Db, Db, i64, i64) {
        let phone = Db::open_in_memory().unwrap();
        let pc = Db::open_in_memory().unwrap();
        let (mut c_phone, mut c_pc) = (0, 0);
        sync(&phone, &pc, &mut c_phone);
        sync(&pc, &phone, &mut c_pc);
        (phone, pc, c_phone, c_pc)
    }

    fn day(s: &str) -> chrono::NaiveDate {
        s.parse().unwrap()
    }

    #[test]
    fn late_automatic_booking_does_not_undo_an_edit() {
        for pc_first in [true, false] {
            let (phone, pc, mut c_phone, mut c_pc) = paired();
            monthly_rule(&phone, None, "2099-01-10", 1_000_000, day("2099-01-01"));
            sync(&phone, &pc, &mut c_phone);

            recurring::materialize_due(&phone, day("2099-02-10")).unwrap();
            let all = transactions::list(&phone.conn(), &Default::default()).unwrap();
            let jan = all.iter().find(|t| t.occurred_on == "2099-01-10").unwrap();
            let feb = all.iter().find(|t| t.occurred_on == "2099-02-10").unwrap();
            transactions::update(&phone, &jan.id, with_amount(jan, 500_000)).unwrap();
            transactions::delete(&phone, &feb.id, false).unwrap();
            std::thread::sleep(std::time::Duration::from_millis(5));
            assert_eq!(recurring::materialize_due(&pc, day("2099-02-10")).unwrap(), 2);

            if pc_first {
                sync(&pc, &phone, &mut c_pc);
                sync(&phone, &pc, &mut c_phone);
            } else {
                sync(&phone, &pc, &mut c_phone);
                sync(&pc, &phone, &mut c_pc);
            }
            for db in [&phone, &pc] {
                assert_eq!(booked(db), [("2099-01-10".to_string(), 500_000)]);
            }
        }
    }

    #[test]
    fn bookings_made_from_an_outdated_rule_follow_the_new_one() {
        let (phone, pc, mut c_phone, mut c_pc) = paired();
        let start = day("2099-01-01");
        let raised = monthly_rule(&phone, None, "2099-01-10", 1_000, start);
        let moved = monthly_rule(&phone, None, "2099-01-11", 2_000, start);
        let cancelled = monthly_rule(&phone, None, "2099-01-12", 3_000, start);
        sync(&phone, &pc, &mut c_phone);

        monthly_rule(&phone, Some(raised), "2099-01-10", 1_500, start);
        monthly_rule(&phone, Some(moved), "2099-01-15", 2_000, start);
        recurring::delete(&phone, &cancelled).unwrap();
        std::thread::sleep(std::time::Duration::from_millis(5));
        assert_eq!(recurring::materialize_due(&pc, day("2099-01-20")).unwrap(), 3);

        sync(&pc, &phone, &mut c_pc);
        sync(&phone, &pc, &mut c_phone);
        for db in [&phone, &pc] {
            recurring::materialize_due(db, day("2099-01-20")).unwrap();
        }
        sync(&pc, &phone, &mut c_pc);
        sync(&phone, &pc, &mut c_phone);
        for db in [&phone, &pc] {
            assert_eq!(booked(db), [("2099-01-10".to_string(), 1_500), ("2099-01-15".to_string(), 2_000)]);
        }
    }

    #[test]
    fn changing_a_rule_later_keeps_what_was_booked() {
        let (phone, pc, mut c_phone, mut c_pc) = paired();
        let rule = monthly_rule(&phone, None, "2026-01-10", 1_000, day("2026-01-10"));
        sync(&phone, &pc, &mut c_phone);
        recurring::materialize_due(&pc, day("2026-02-10")).unwrap();
        monthly_rule(&phone, Some(rule.clone()), "2026-01-10", 1_500, day("2026-01-10"));
        recurring::delete(&phone, &rule).unwrap();
        sync(&pc, &phone, &mut c_pc);
        sync(&phone, &pc, &mut c_phone);
        for db in [&phone, &pc] {
            assert_eq!(booked(db), [("2026-01-10".to_string(), 1_000), ("2026-02-10".to_string(), 1_000)]);
        }
    }

    #[test]
    fn late_interest_does_not_undo_an_edit_or_a_closed_deposit() {
        let (phone, pc, mut c_phone, mut c_pc) = paired();
        let start = day("2026-01-01");
        let savings = accounts::upsert(
            &phone,
            accounts::AccountInput { id: None, name: "Savings".into(), kind: "savings".into(), currency: "EUR".into(), opening_minor: 10_000_000, color: None, archived: false, icon: None, credit_limit_minor: None },
        )
        .unwrap()
        .id;
        let dep = deposits::upsert(
            &phone,
            deposits::DepositInput {
                id: None,
                name: "Deposit".into(),
                account_id: savings,
                payout_account_id: None,
                category_id: None,
                rate_ppm: 50_000,
                every: "month".into(),
                start_on: "2026-01-01".into(),
                first_payment_on: None,
                end_on: None,
                note: None,
                backfill: true,
            },
            start,
        )
        .unwrap();
        sync(&phone, &pc, &mut c_phone);

        deposits::materialize_due(&phone, day("2026-02-01")).unwrap();
        let t = transactions::list(&phone.conn(), &Default::default()).unwrap().remove(0);
        transactions::update(&phone, &t.id, with_amount(&t, 12_345)).unwrap();
        deposits::close(&phone, &dep.id, "2026-02-15", 50_000, day("2026-02-15")).unwrap();
        let expected = booked(&phone);
        std::thread::sleep(std::time::Duration::from_millis(5));
        assert_eq!(deposits::materialize_due(&pc, day("2026-03-01")).unwrap(), 2);

        sync(&pc, &phone, &mut c_pc);
        sync(&phone, &pc, &mut c_phone);
        assert!(expected.contains(&("2026-02-01".to_string(), 12_345)));
        assert_eq!(booked(&phone), expected);
        assert_eq!(booked(&pc), expected);
    }

    #[test]
    fn one_payment_under_two_ids_keeps_the_newer_row_on_both_devices() {
        let (phone, pc, mut c_phone, mut c_pc) = paired();
        let rule = monthly_rule(&phone, None, "2099-01-10", 1_000, day("2099-01-01"));
        sync(&phone, &pc, &mut c_phone);
        recurring::materialize_due(&phone, day("2099-01-10")).unwrap();
        phone.conn().execute("UPDATE transactions SET id = 'other', amount_minor = 700, updated_hlc = ?1 WHERE recurring_rule_id = ?2", [&phone.hlc.tick(), &rule]).unwrap();
        recurring::materialize_due(&pc, day("2099-01-10")).unwrap();
        sync(&pc, &phone, &mut c_pc);
        sync(&phone, &pc, &mut c_phone);
        sync(&pc, &phone, &mut c_pc);
        for db in [&phone, &pc] {
            assert_eq!(booked(db), [("2099-01-10".to_string(), 700)]);
        }
    }

    #[test]
    fn two_devices_converge() {
        let a = Db::open_in_memory().unwrap();
        let b = Db::open_in_memory().unwrap();

        let (mut ca, mut cb) = (0, 0);
        sync(&a, &b, &mut ca);
        sync(&b, &a, &mut cb);
        assert_eq!(accounts::list(&a.conn()).unwrap().len(), 1, "seeded cash account merged, not duplicated");

        let t = expense(&a, "Brötchen");
        sync(&a, &b, &mut ca);
        let on_b = transactions::get(&b.conn(), &t.id).unwrap();
        assert_eq!(on_b.title, "Brötchen");
        assert_eq!(on_b.counterparty_name.as_deref(), Some("Bäckerei"));

        let mut input_a = transactions::TransactionInput {
            kind: "expense".into(),
            amount_minor: 600,
            currency: None,
            occurred_on: "2026-10-08".into(),
            occurred_time: None,
            account_id: t.account_id.clone(),
            to_account_id: None,
            to_amount_minor: None,
            category_id: None,
            counterparty: None,
            title: "A edit".into(),
            note: None,
            tags: vec![],
            debt_id: None,
            goal_id: None,
        };
        transactions::update(&a, &t.id, input_a.clone()).unwrap();
        std::thread::sleep(std::time::Duration::from_millis(5));
        input_a.title = "B edit".into();
        transactions::update(&b, &t.id, input_a).unwrap();
        sync(&a, &b, &mut ca);
        sync(&b, &a, &mut cb);
        assert_eq!(transactions::get(&a.conn(), &t.id).unwrap().title, "B edit");
        assert_eq!(transactions::get(&b.conn(), &t.id).unwrap().title, "B edit");

        transactions::delete(&a, &t.id, false).unwrap();
        sync(&a, &b, &mut ca);
        assert!(transactions::get(&b.conn(), &t.id).is_err());

        let stats = sync(&b, &a, &mut cb);
        assert_eq!(stats.applied, 0);
    }

    #[test]
    fn deletions_made_offline_on_both_devices_are_all_kept() {
        let pc = Db::open_in_memory().unwrap();
        let phone = Db::open_in_memory().unwrap();
        let (mut c_pc, mut c_phone) = (0, 0);
        let all: Vec<String> = (1..=20).map(|i| expense(&pc, &format!("#{i}")).id).collect();
        sync(&pc, &phone, &mut c_pc);
        sync(&phone, &pc, &mut c_phone);

        for id in &all[14..18] {
            transactions::delete(&phone, id, false).unwrap();
        }
        for id in &all[9..14] {
            transactions::delete(&pc, id, false).unwrap();
        }
        sync(&pc, &phone, &mut c_pc);
        sync(&phone, &pc, &mut c_phone);

        let left = |db: &Db| {
            let mut t: Vec<u32> = transactions::list(&db.conn(), &Default::default())
                .unwrap()
                .iter()
                .map(|t| t.title[1..].parse().unwrap())
                .collect();
            t.sort();
            t
        };
        let expected: Vec<u32> = (1..=9).chain(19..=20).collect();
        assert_eq!(left(&pc), expected);
        assert_eq!(left(&phone), expected);
    }

    #[test]
    fn edits_from_older_versions_keep_the_time() {
        let a = Db::open_in_memory().unwrap();
        let t = expense(&a, "Kaffee");
        a.conn()
            .execute("UPDATE transactions SET occurred_time = '09:15', updated_hlc = ?1 WHERE id = ?2", rusqlite::params![a.hlc.tick(), t.id])
            .unwrap();
        let (rows, _, _) = changes_since(&a.conn(), 0, 10_000).unwrap();
        let mut old = rows.into_iter().find(|r| r.tbl == "transactions").unwrap();
        old.row.remove("occurred_time");
        old.row.insert("title".into(), Value::from("Kaffee groß"));
        old.row.insert("updated_hlc".into(), Value::from(a.hlc.tick()));
        old.row.insert("column_from_the_future".into(), Value::from(1));
        assert_eq!(apply(&a, &[old], None).unwrap().applied, 1);
        let now = transactions::get(&a.conn(), &t.id).unwrap();
        assert_eq!((now.title.as_str(), now.occurred_time.as_deref()), ("Kaffee groß", Some("09:15")));
    }

    #[test]
    fn capture_peers_only_deliver_receipts() {
        let a = Db::open_in_memory().unwrap();
        let b = Db::open_in_memory().unwrap();
        expense(&a, "nope");
        a.conn()
            .execute(
                "INSERT INTO attachments (id, sha256, mime, created_at, device_id, updated_hlc)
                 VALUES ('att1', 'abc', 'image/jpeg', '2026-10-08', 'a', ?1)",
                [a.hlc.tick()],
            )
            .unwrap();
        let (rows, _, _) = changes_since(&a.conn(), 0, 10_000).unwrap();
        apply(&b, &rows, Some(&["attachments"])).unwrap();
        assert!(transactions::list(&b.conn(), &Default::default()).unwrap().is_empty());
        assert_eq!(missing_blobs(&b).unwrap(), vec!["abc".to_string()]);
    }

    #[test]
    fn same_recurring_occurrence_on_two_devices_is_one_row() {
        use crate::domain::recurring::{materialize_due, upsert, RecurringInput};
        let a = Db::open_in_memory().unwrap();
        let b = Db::open_in_memory().unwrap();
        let today = chrono::NaiveDate::from_ymd_opt(2026, 10, 8).unwrap();
        let acc = accounts::list(&a.conn()).unwrap()[0].id.clone();
        let rule = upsert(
            &a,
            RecurringInput {
                id: None,
                title: "Miete".into(),
                kind: "expense".into(),
                amount_minor: 80_000,
                account_id: acc,
                to_account_id: None,
                category_id: None,
                counterparty: None,
                freq: "monthly".into(),
                interval_n: 1,
                start_on: "2026-10-08".into(),
                end_on: None,
                max_count: None,
                auto_post: true,
                backfill: false,
                occurred_time: None,
                note: None,
            },
            today,
        )
        .unwrap();

        let (rows, _, _) = changes_since(&a.conn(), 0, 10_000).unwrap();
        let rule_only: Vec<_> = rows.into_iter().filter(|r| r.tbl != "transactions").collect();
        apply(&b, &rule_only, None).unwrap();
        materialize_due(&b, today).unwrap();
        let (mut ca, mut cb) = (0, 0);
        sync(&a, &b, &mut ca);
        sync(&b, &a, &mut cb);
        for db in [&a, &b] {
            let n = transactions::list(&db.conn(), &Default::default())
                .unwrap()
                .iter()
                .filter(|t| t.recurring_rule_id.as_deref() == Some(rule.id.as_str()))
                .count();
            assert_eq!(n, 1);
        }
    }

    #[test]
    fn small_batches_apply_even_when_a_category_arrives_after_its_entries() {
        use crate::domain::categories::{self, CategoryInput};
        let a = Db::open_in_memory().unwrap();
        let b = Db::open_in_memory().unwrap();
        let mut cursor = 0;
        sync(&a, &b, &mut cursor);

        let cat = categories::upsert(&a, CategoryInput { id: None, parent_id: None, name: "Imported".into(), kind: "expense".into(), icon: None, color: None }).unwrap();
        let acc = accounts::list(&a.conn()).unwrap()[0].id.clone();
        let mut input = transactions::TransactionInput {
            kind: "expense".into(),
            amount_minor: 700,
            currency: None,
            occurred_on: "2026-10-08".into(),
            occurred_time: None,
            account_id: acc,
            to_account_id: None,
            to_amount_minor: None,
            category_id: Some(cat.id.clone()),
            counterparty: None,
            title: "Old entry".into(),
            note: None,
            tags: vec![],
            debt_id: None,
            goal_id: None,
        };
        let t = transactions::create(&a, input.clone()).unwrap();
        input.title = "Second".into();
        transactions::create(&a, input).unwrap();
        categories::upsert(&a, CategoryInput { id: Some(cat.id.clone()), parent_id: None, name: "Imported (renamed)".into(), kind: "expense".into(), icon: None, color: None }).unwrap();

        loop {
            let (rows, upto, more) = changes_since(&a.conn(), cursor, 1).unwrap();
            apply(&b, &rows, None).expect("a batch must not fail because a referenced row comes later");
            cursor = upto;
            if !more {
                break;
            }
        }
        assert_eq!(transactions::get(&b.conn(), &t.id).unwrap().category_id.as_deref(), Some(cat.id.as_str()));
        assert!(categories::list(&b.conn()).unwrap().iter().any(|c| c.name == "Imported (renamed)"));
        let broken: i64 = b.conn().query_row("SELECT count(*) FROM pragma_foreign_key_check", [], |r| r.get(0)).unwrap();
        assert_eq!(broken, 0);
        assert_eq!(b.conn().query_row("PRAGMA foreign_keys", [], |r| r.get::<_, i64>(0)).unwrap(), 1);
    }

    #[test]
    fn one_broken_row_does_not_stop_the_rest() {
        let a = Db::open_in_memory().unwrap();
        let b = Db::open_in_memory().unwrap();
        let mut cursor = 0;
        sync(&a, &b, &mut cursor);
        let good = expense(&a, "Good");
        let bad = expense(&a, "Bad");
        let (mut rows, _, _) = changes_since(&a.conn(), cursor, 100).unwrap();
        for r in rows.iter_mut().filter(|r| r.row.get("id").and_then(Value::as_str) == Some(bad.id.as_str())) {
            r.row.insert("amount_minor".into(), Value::from(-5));
        }
        let stats = apply(&b, &rows, None).unwrap();
        assert_eq!(stats.failed, 1);
        assert_eq!(transactions::get(&b.conn(), &good.id).unwrap().title, "Good");
        assert!(transactions::get(&b.conn(), &bad.id).is_err());
    }
}
