use chrono::NaiveDate;
use rusqlite::{named_params, params, Connection, Row};
use serde::{Deserialize, Deserializer, Serialize};

use crate::db::{new_id, now_rfc3339, Db};
use crate::error::{AppError, AppResult};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Account {
    pub id: String,
    pub name: String,
    pub system_key: Option<String>,
    pub kind: String,
    pub currency: String,
    pub opening_minor: i64,
    pub balance_minor: i64,
    pub color: Option<String>,
    pub archived: bool,
    pub anchor_on: Option<String>,
    pub icon: Option<String>,
    pub credit_limit_minor: Option<i64>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AccountInput {
    pub id: Option<String>,
    pub name: String,
    pub kind: String,
    pub currency: String,
    pub opening_minor: i64,
    pub color: Option<String>,
    #[serde(default)]
    pub archived: bool,
    #[serde(default, deserialize_with = "present")]
    pub icon: Option<Option<String>>,
    #[serde(default, deserialize_with = "present")]
    pub credit_limit_minor: Option<Option<i64>>,
}

fn present<'de, D: Deserializer<'de>, T: Deserialize<'de>>(d: D) -> Result<Option<Option<T>>, D::Error> {
    Option::<T>::deserialize(d).map(Some)
}

const SELECT: &str = "
    SELECT a.id, a.name, a.system_key, a.kind, a.currency, a.opening_minor, a.color, a.archived,
           CASE WHEN b.anchor_at IS NULL THEN a.opening_minor ELSE b.anchor_minor END + coalesce((
               SELECT sum(CASE
                   WHEN t.kind = 'income'   AND t.account_id    = a.id THEN t.amount_minor
                   WHEN t.kind = 'expense'  AND t.account_id    = a.id THEN -t.amount_minor
                   WHEN t.kind = 'transfer' AND t.account_id    = a.id THEN -t.amount_minor
                   WHEN t.kind = 'transfer' AND t.to_account_id = a.id THEN coalesce(t.to_amount_minor, t.amount_minor)
                   ELSE 0 END * CASE
                   WHEN b.anchor_at IS NULL
                        OR t.occurred_on > b.anchor_on
                        OR (t.occurred_on = b.anchor_on AND t.created_at > b.anchor_at)
                   THEN t.occurred_on <= :today
                   ELSE -(t.occurred_on > :today) END)
               FROM transactions t
               WHERE t.deleted = 0 AND (t.account_id = a.id OR t.to_account_id = a.id)
           ), 0) AS balance,
           b.anchor_on, a.icon, a.credit_limit_minor
    FROM accounts a
    LEFT JOIN account_balance_anchors b ON b.account_id = a.id
    WHERE a.deleted = 0";

fn from_row(r: &Row) -> rusqlite::Result<Account> {
    Ok(Account {
        id: r.get(0)?,
        name: r.get(1)?,
        system_key: r.get(2)?,
        kind: r.get(3)?,
        currency: r.get(4)?,
        opening_minor: r.get(5)?,
        color: r.get(6)?,
        archived: r.get(7)?,
        balance_minor: r.get(8)?,
        anchor_on: r.get(9)?,
        icon: r.get(10)?,
        credit_limit_minor: r.get(11)?,
    })
}

pub fn list(conn: &Connection) -> AppResult<Vec<Account>> {
    list_as_of(conn, chrono::Local::now().date_naive())
}

pub fn list_as_of(conn: &Connection, today: NaiveDate) -> AppResult<Vec<Account>> {
    let mut stmt = conn.prepare(&format!("{SELECT} ORDER BY a.archived, a.sort_order IS NULL, a.sort_order, a.created_at"))?;
    let rows = stmt.query_map(named_params! { ":today": today.to_string() }, from_row)?;
    Ok(rows.collect::<Result<_, _>>()?)
}

pub fn get(conn: &Connection, id: &str) -> AppResult<Account> {
    get_as_of(conn, id, chrono::Local::now().date_naive())
}

pub fn get_as_of(conn: &Connection, id: &str, today: NaiveDate) -> AppResult<Account> {
    conn.query_row(&format!("{SELECT} AND a.id = :id"), named_params! { ":today": today.to_string(), ":id": id }, from_row)
        .map_err(|e| match e {
            rusqlite::Error::QueryReturnedNoRows => AppError::NotFound(format!("account {id}")),
            e => e.into(),
        })
}

pub fn upsert(db: &Db, input: AccountInput) -> AppResult<Account> {
    let name = input.name.trim();
    if name.is_empty() {
        return Err(AppError::Invalid("account name is required".into()));
    }
    let currency = input.currency.trim().to_uppercase();
    if currency.len() != 3 {
        return Err(AppError::Invalid(format!("invalid currency code {currency:?}")));
    }
    if input.credit_limit_minor.flatten().is_some_and(|l| l <= 0) {
        return Err(AppError::Invalid("credit limit must be positive".into()));
    }
    let icon = input.icon.clone().map(|i| i.map(|s| s.trim().to_owned()).filter(|s| !s.is_empty()));
    let limit = if input.kind == "credit" { input.credit_limit_minor } else { Some(None) };
    let conn = db.conn();
    let hlc = db.hlc.tick();
    let id = match input.id {
        Some(id) => {
            let n = conn.execute(
                "UPDATE accounts SET name = ?2, system_key = NULL, kind = ?3, currency = ?4,
                        opening_minor = ?5, color = ?6, archived = ?7, updated_hlc = ?8,
                        icon = CASE WHEN ?9 THEN ?10 ELSE icon END,
                        credit_limit_minor = CASE WHEN ?11 THEN ?12 ELSE credit_limit_minor END
                 WHERE id = ?1 AND deleted = 0",
                params![
                    id, name, input.kind, currency, input.opening_minor, input.color, input.archived, hlc,
                    icon.is_some(), icon.clone().flatten(), limit.is_some(), limit.flatten()
                ],
            )?;
            if n == 0 {
                return Err(AppError::NotFound(format!("account {id}")));
            }
            id
        }
        None => {
            let id = new_id();
            conn.execute(
                "INSERT INTO accounts (id, name, kind, currency, opening_minor, color, archived,
                                       created_at, device_id, updated_hlc, icon, credit_limit_minor)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)",
                params![
                    id, name, input.kind, currency, input.opening_minor, input.color,
                    input.archived, now_rfc3339(), db.device_id(), hlc, icon.flatten(), limit.flatten()
                ],
            )?;
            id
        }
    };
    get(&conn, &id)
}

pub fn set_balance(db: &Db, id: &str, balance_minor: i64, today: &str) -> AppResult<Account> {
    let on = NaiveDate::parse_from_str(today, "%Y-%m-%d").map_err(|_| AppError::Invalid(format!("invalid date {today:?}")))?;
    let mut conn = db.conn();
    let tx = conn.transaction()?;
    let n = tx.execute(
        "INSERT INTO account_balance_anchors (account_id, anchor_minor, anchor_on, anchor_at, device_id, updated_hlc)
         SELECT id, ?2, ?3, ?4, ?5, ?6 FROM accounts WHERE id = ?1 AND deleted = 0
         ON CONFLICT(account_id) DO UPDATE SET anchor_minor = excluded.anchor_minor,
             anchor_on = excluded.anchor_on, anchor_at = excluded.anchor_at,
             device_id = excluded.device_id, updated_hlc = excluded.updated_hlc",
        params![id, balance_minor, today, now_rfc3339(), db.device_id(), db.hlc.tick()],
    )?;
    if n == 0 {
        return Err(AppError::NotFound(format!("account {id}")));
    }
    tx.commit()?;
    get_as_of(&conn, id, on)
}

pub fn reorder(db: &Db, order: &[String]) -> AppResult<Vec<Account>> {
    let mut conn = db.conn();
    let tx = conn.transaction()?;
    let hlc = db.hlc.tick();
    for (i, id) in order.iter().enumerate() {
        tx.execute(
            "UPDATE accounts SET sort_order = ?2, updated_hlc = ?3 WHERE id = ?1 AND deleted = 0 AND sort_order IS NOT ?2",
            params![id, i as i64, hlc],
        )?;
    }
    tx.commit()?;
    list(&conn)
}

pub fn delete(db: &Db, id: &str) -> AppResult<()> {
    let conn = db.conn();
    let used: i64 = conn.query_row(
        "SELECT count(*) FROM transactions WHERE deleted = 0 AND (account_id = ?1 OR to_account_id = ?1)",
        [id],
        |r| r.get(0),
    )?;
    if used > 0 {
        return Err(AppError::Invalid("account has transactions; archive it instead".into()));
    }
    let deposits: i64 = conn.query_row(
        "SELECT count(*) FROM deposits WHERE deleted = 0 AND (account_id = ?1 OR payout_account_id = ?1)",
        [id],
        |r| r.get(0),
    )?;
    if deposits > 0 {
        return Err(AppError::Invalid("account is used by a deposit; delete the deposit first".into()));
    }
    let n = conn.execute(
        "UPDATE accounts SET deleted = 1, updated_hlc = ?2 WHERE id = ?1 AND deleted = 0",
        params![id, db.hlc.tick()],
    )?;
    if n == 0 {
        return Err(AppError::NotFound(format!("account {id}")));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn add(db: &Db, name: &str) -> String {
        upsert(
            db,
            AccountInput { id: None, name: name.into(), kind: "checking".into(), currency: "EUR".into(), opening_minor: 0, color: None, archived: false, icon: None, credit_limit_minor: None },
        )
        .unwrap()
        .id
    }

    fn names(db: &Db) -> Vec<String> {
        list(&db.conn()).unwrap().into_iter().map(|a| a.name).collect()
    }

    #[test]
    fn keeps_creation_order_until_reordered() {
        let db = Db::open_in_memory().unwrap();
        let cash = list(&db.conn()).unwrap()[0].id.clone();
        let card = add(&db, "Card");
        let savings = add(&db, "Savings");
        assert_eq!(names(&db), ["Cash", "Card", "Savings"]);

        reorder(&db, &[savings.clone(), cash.clone(), card.clone()]).unwrap();
        assert_eq!(names(&db), ["Savings", "Cash", "Card"]);

        add(&db, "Invest");
        assert_eq!(names(&db), ["Savings", "Cash", "Card", "Invest"], "new accounts go to the end");

        let a = get(&db.conn(), &cash).unwrap();
        upsert(
            &db,
            AccountInput { id: Some(cash), name: a.name, kind: a.kind, currency: a.currency, opening_minor: 0, color: None, archived: true, icon: None, credit_limit_minor: None },
        )
        .unwrap();
        assert_eq!(names(&db), ["Savings", "Card", "Invest", "Cash"], "archived accounts stay at the bottom");
    }

    #[test]
    fn reorder_only_touches_rows_that_move() {
        let db = Db::open_in_memory().unwrap();
        let cash = list(&db.conn()).unwrap()[0].id.clone();
        let card = add(&db, "Card");
        reorder(&db, &[cash.clone(), card.clone()]).unwrap();
        let hlc = |id: &str| -> String {
            db.conn().query_row("SELECT updated_hlc FROM accounts WHERE id = ?1", [id], |r| r.get(0)).unwrap()
        };
        let before = (hlc(&cash), hlc(&card));
        reorder(&db, &[cash.clone(), card.clone()]).unwrap();
        assert_eq!((hlc(&cash), hlc(&card)), before);
    }

    fn input(json: serde_json::Value) -> AccountInput {
        serde_json::from_value(json).unwrap()
    }

    #[test]
    fn icon_and_credit_limit_are_kept_unless_sent() {
        let db = Db::open_in_memory().unwrap();
        let card = upsert(
            &db,
            input(serde_json::json!({
                "name": "Card", "kind": "credit", "currency": "EUR", "openingMinor": 0,
                "icon": "credit-card", "creditLimitMinor": 5_000_000
            })),
        )
        .unwrap();
        assert_eq!(card.icon.as_deref(), Some("credit-card"));
        assert_eq!(card.credit_limit_minor, Some(5_000_000));

        let older = upsert(
            &db,
            input(serde_json::json!({ "id": card.id, "name": "Visa", "kind": "credit", "currency": "EUR", "openingMinor": 0 })),
        )
        .unwrap();
        assert_eq!(older.name, "Visa");
        assert_eq!(older.icon.as_deref(), Some("credit-card"), "a client that doesn't know the field keeps it");
        assert_eq!(older.credit_limit_minor, Some(5_000_000));

        let cleared = upsert(
            &db,
            input(serde_json::json!({
                "id": card.id, "name": "Visa", "kind": "credit", "currency": "EUR", "openingMinor": 0,
                "icon": null, "creditLimitMinor": null
            })),
        )
        .unwrap();
        assert_eq!(cleared.icon, None);
        assert_eq!(cleared.credit_limit_minor, None);
    }

    #[test]
    fn credit_limit_only_for_cards_and_positive() {
        let db = Db::open_in_memory().unwrap();
        let giro = upsert(
            &db,
            input(serde_json::json!({ "name": "Giro", "kind": "checking", "currency": "EUR", "openingMinor": 0, "creditLimitMinor": 100_000 })),
        )
        .unwrap();
        assert_eq!(giro.credit_limit_minor, None);
        let bad = upsert(
            &db,
            input(serde_json::json!({ "name": "Card", "kind": "credit", "currency": "EUR", "openingMinor": 0, "creditLimitMinor": 0 })),
        );
        assert!(matches!(bad, Err(AppError::Invalid(_))));

        let card = upsert(
            &db,
            input(serde_json::json!({ "name": "Card", "kind": "credit", "currency": "EUR", "openingMinor": 0, "creditLimitMinor": 100_000 })),
        )
        .unwrap();
        let moved = upsert(
            &db,
            input(serde_json::json!({ "id": card.id, "name": "Card", "kind": "checking", "currency": "EUR", "openingMinor": 0 })),
        )
        .unwrap();
        assert_eq!(moved.credit_limit_minor, None, "a limit is dropped when the account is no longer a card");
    }
}
