//! 桌面端在线取数命令。
//!
//! Rust 只负责「把原始数据搬回来」：不做字段映射、不做计算。
//! 字段映射与评分仍在 TypeScript 的 src/core 里，与构建脚本共用一套规则。

use serde::Serialize;
use serde_json::Value;

const USER_AGENT: &str =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
const SEARCH_TOKEN: &str = "D43BF722C8E33BDC906FB84D85E326E8";

fn client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(20))
        .user_agent(USER_AGENT)
        .build()
        .map_err(|error| format!("初始化网络客户端失败：{error}"))
}

#[derive(Serialize)]
pub struct Candidate {
    pub name: String,
    pub code: String,
    /// A / HK
    pub market: String,
    /// 沪A / 深A / 港股 …
    pub kind: String,
}

#[derive(Serialize)]
pub struct RawReport {
    pub report_name: String,
    pub rows: Vec<Value>,
}

#[derive(Serialize)]
pub struct StatementSet {
    pub balance: RawReport,
    pub income: RawReport,
    pub cashflow: RawReport,
}

fn to_secucode(a_code: &str) -> String {
    let suffix = if a_code.starts_with('6') { "SH" } else { "SZ" };
    format!("{a_code}.{suffix}")
}

async fn get(url: &str) -> Result<reqwest::Response, String> {
    let response = client()?
        .get(url)
        .send()
        .await
        .map_err(|error| format!("网络请求失败：{error}"))?;
    if !response.status().is_success() {
        return Err(format!("接口返回 HTTP {}", response.status()));
    }
    Ok(response)
}

#[tauri::command]
pub async fn search_stock(query: String) -> Result<Vec<Candidate>, String> {
    let keyword = query.trim();
    if keyword.is_empty() {
        return Ok(Vec::new());
    }
    let url = format!(
        "https://searchapi.eastmoney.com/api/suggest/get?input={}&type=14&token={}&count=10",
        urlencoding::encode(keyword),
        SEARCH_TOKEN
    );
    let payload: Value = get(&url)
        .await?
        .json()
        .await
        .map_err(|error| format!("搜索接口解析失败：{error}"))?;

    let items = payload
        .get("QuotationCodeTable")
        .and_then(|table| table.get("Data"))
        .and_then(|data| data.as_array())
        .cloned()
        .unwrap_or_default();

    let mut candidates = Vec::new();
    for item in items {
        let kind = item.get("SecurityTypeName").and_then(|v| v.as_str()).unwrap_or("");
        let market = if kind.contains("港股") {
            "HK"
        } else if kind.contains("A股") || kind.contains("沪A") || kind.contains("深A") {
            "A"
        } else {
            continue;
        };
        let code = item.get("Code").and_then(|v| v.as_str()).unwrap_or("");
        let name = item.get("Name").and_then(|v| v.as_str()).unwrap_or("");
        if code.is_empty() || name.is_empty() {
            continue;
        }
        candidates.push(Candidate {
            name: name.to_string(),
            code: code.to_string(),
            market: market.to_string(),
            kind: kind.to_string(),
        });
    }

    Ok(candidates)
}

async fn fetch_report(
    names: &[&str],
    secucode: &str,
) -> Result<RawReport, String> {
    let filter_raw = format!("(SECUCODE=\"{secucode}\")(REPORT_TYPE=\"年报\")");
    let filter = urlencoding::encode(&filter_raw).into_owned();
    let mut tried = Vec::new();

    for report_name in names {
        let url = format!(
            "https://datacenter-web.eastmoney.com/api/data/v1/get?reportName={report_name}&columns=ALL&pageNumber=1&pageSize=8&filter={filter}&sortColumns=REPORT_DATE&sortTypes=-1"
        );
        let payload: Value = get(&url)
            .await?
            .json()
            .await
            .map_err(|error| format!("{report_name} 解析失败：{error}"))?;

        let rows = payload
            .get("result")
            .and_then(|result| result.get("data"))
            .and_then(|data| data.as_array())
            .cloned()
            .unwrap_or_default();

        if !rows.is_empty() {
            return Ok(RawReport {
                report_name: report_name.to_string(),
                rows,
            });
        }
        tried.push(*report_name);
    }

    Err(format!("所有报表接口都为空：{}", tried.join("、")))
}

#[tauri::command]
pub async fn fetch_statements(a_code: String) -> Result<StatementSet, String> {
    let secucode = to_secucode(a_code.trim());
    let balance = fetch_report(
        &[
            "RPT_F10_FINANCE_GBALANCE",
            "RPT_F10_FINANCE_IBALANCE",
            "RPT_F10_FINANCE_BBALANCE",
            "RPT_F10_FINANCE_SBALANCE",
        ],
        &secucode,
    )
    .await?;
    let income = fetch_report(
        &[
            "RPT_F10_FINANCE_GINCOME",
            "RPT_F10_FINANCE_IINCOME",
            "RPT_F10_FINANCE_BINCOME",
            "RPT_F10_FINANCE_SINCOME",
        ],
        &secucode,
    )
    .await?;
    let cashflow = fetch_report(
        &[
            "RPT_F10_FINANCE_GCASHFLOW",
            "RPT_F10_FINANCE_ICASHFLOW",
            "RPT_F10_FINANCE_BCASHFLOW",
            "RPT_F10_FINANCE_SCASHFLOW",
        ],
        &secucode,
    )
    .await?;

    Ok(StatementSet {
        balance,
        income,
        cashflow,
    })
}

#[tauri::command]
pub async fn fetch_market(hk_code: String) -> Result<Value, String> {
    let code = hk_code.trim();
    if code.len() != 5 {
        return Err("港股代码必须是 5 位".into());
    }
    let url = format!("https://qt.gtimg.cn/q=hk{code}");
    let bytes = get(&url)
        .await?
        .bytes()
        .await
        .map_err(|error| format!("行情读取失败：{error}"))?;
    let (text, _, _) = encoding_rs::GBK.decode(&bytes);

    let body = text
        .split("=\"")
        .nth(1)
        .ok_or_else(|| "行情格式异常".to_string())?
        .trim_end_matches(|c| c == '"' || c == ';' || c == '\n')
        .to_string();
    let parts: Vec<&str> = body.split('~').collect();
    if parts.len() < 60 {
        return Err(format!("行情字段不足（{}）", parts.len()));
    }

    let num = |index: usize| -> Option<f64> {
        parts
            .get(index)
            .map(|raw| raw.trim())
            .filter(|raw| !raw.is_empty() && *raw != "-")
            .and_then(|raw| raw.parse::<f64>().ok())
    };

    Ok(serde_json::json!({
        "hkCode": code,
        "price": num(3),
        "pe": num(39),
        "marketCap": num(45).map(|value| value * 1e8),
        "pb": num(58),
        "currency": "HKD",
        "source": format!("tencent:hk{code}")
    }))
}

#[tauri::command]
pub async fn fetch_a_market(a_code: String) -> Result<Value, String> {
    let code = a_code.trim();
    if code.len() != 6 {
        return Err("A 股代码必须是 6 位".into());
    }
    // 东财 push2 对非浏览器 TLS 指纹会直接断连（实测），改用腾讯行情，与港股同源。
    let prefix = if code.starts_with('6') { "sh" } else { "sz" };
    let url = format!("https://qt.gtimg.cn/q={prefix}{code}");
    let bytes = get(&url)
        .await?
        .bytes()
        .await
        .map_err(|error| format!("行情读取失败：{error}"))?;
    let (text, _, _) = encoding_rs::GBK.decode(&bytes);

    let body = text
        .split("=\"")
        .nth(1)
        .ok_or_else(|| "行情格式异常".to_string())?
        .trim_end_matches(|c| c == '"' || c == ';' || c == '\n')
        .to_string();
    let parts: Vec<&str> = body.split('~').collect();
    if parts.len() < 60 {
        return Err(format!("行情字段不足（{}）", parts.len()));
    }
    if parts.get(2).map(|value| value.trim()) != Some(code) {
        return Err(format!("代码不匹配：期望 {code}"));
    }

    let num = |index: usize| -> Option<f64> {
        parts
            .get(index)
            .map(|raw| raw.trim())
            .filter(|raw| !raw.is_empty() && *raw != "-")
            .and_then(|raw| raw.parse::<f64>().ok())
    };

    Ok(serde_json::json!({
        "aCode": code,
        "price": num(3),
        "pe": num(39),
        "marketCap": num(45).map(|value| value * 1e8),
        "pb": num(46),
        "currency": "CNY",
        "source": format!("tencent:{prefix}{code}")
    }))
}

#[tauri::command]
pub async fn fetch_company(a_code: String) -> Result<Value, String> {
    let secucode = to_secucode(a_code.trim());
    let filter_raw = format!("(SECUCODE=\"{secucode}\")");
    let filter = urlencoding::encode(&filter_raw).into_owned();
    let url = format!(
        "https://datacenter.eastmoney.com/securities/api/data/v1/get?reportName=RPT_F10_BASIC_ORGINFO&columns=ALL&pageNumber=1&pageSize=1&filter={filter}"
    );
    let payload: Value = get(&url)
        .await?
        .json()
        .await
        .map_err(|error| format!("公司信息解析失败：{error}"))?;
    let row = payload
        .get("result")
        .and_then(|result| result.get("data"))
        .and_then(|data| data.as_array())
        .and_then(|rows| rows.first())
        .ok_or_else(|| "公司信息为空".to_string())?;

    Ok(serde_json::json!({
        "name": row.get("SECURITY_NAME_ABBR").and_then(|value| value.as_str()),
        "industry": row.get("INDUSTRYCSRC1").and_then(|value| value.as_str())
    }))
}

#[tauri::command]
pub async fn fetch_hk_statements(hk_code: String) -> Result<Value, String> {
    let code = hk_code.trim();
    if code.len() != 5 {
        return Err("港股代码必须是 5 位".into());
    }
    let secucode = format!("{code}.HK");
    let filter_raw = format!("(SECUCODE=\"{secucode}\")");
    let filter = urlencoding::encode(&filter_raw).into_owned();

    let mut result = serde_json::Map::new();
    for (key, report_name) in [
        ("balance", "RPT_HKF10_FN_BALANCE"),
        ("income", "RPT_HKF10_FN_INCOME"),
        ("cashflow", "RPT_HKF10_FN_CASHFLOW_PC"),
    ] {
        let mut rows: Vec<Value> = Vec::new();
        for page in 1..=4 {
            let url = format!(
                "https://datacenter.eastmoney.com/securities/api/data/v1/get?reportName={report_name}&columns=ALL&pageNumber={page}&pageSize=500&filter={filter}&sortColumns=REPORT_DATE&sortTypes=-1"
            );
            let payload: Value = get(&url)
                .await?
                .json()
                .await
                .map_err(|error| format!("{report_name} 解析失败：{error}"))?;
            let batch = payload
                .get("result")
                .and_then(|result| result.get("data"))
                .and_then(|data| data.as_array())
                .cloned()
                .unwrap_or_default();
            let count = batch.len();
            rows.extend(batch);
            if count < 500 {
                break;
            }
        }

        // 现金流量表没有 REPORT_TYPE，只能按日期判断年报
        let annual: Vec<Value> = rows
            .into_iter()
            .filter(|row| {
                let date = row
                    .get("REPORT_DATE")
                    .and_then(|value| value.as_str())
                    .unwrap_or("");
                let is_annual_date = date.len() >= 10 && date[..10].ends_with("12-31");
                if report_name == "RPT_HKF10_FN_CASHFLOW_PC" {
                    is_annual_date
                } else {
                    row.get("REPORT_TYPE").and_then(|value| value.as_str()) == Some("年报")
                }
            })
            .collect();

        result.insert(
            key.to_string(),
            serde_json::json!({ "reportName": report_name, "rows": annual }),
        );
    }

    Ok(Value::Object(result))
}
