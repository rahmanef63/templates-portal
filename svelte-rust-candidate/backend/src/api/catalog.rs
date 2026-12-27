use axum::{
    Json, Router,
    extract::{DefaultBodyLimit, rejection::JsonRejection},
    http::StatusCode,
    routing::post,
};

use crate::catalog::{Catalog, INVALID, MAX_BYTES, Problem, Query, TOO_LARGE, select};

pub(super) fn router() -> Router {
    Router::new()
        .route("/catalog", post(lookup))
        .layer(DefaultBodyLimit::max(MAX_BYTES))
}

async fn lookup(
    input: Result<Json<Query>, JsonRejection>,
) -> Result<Json<Catalog>, (StatusCode, Json<Problem>)> {
    let result = match input {
        Ok(Json(query)) => select(query),
        Err(error) if error.status() == StatusCode::PAYLOAD_TOO_LARGE => Err(TOO_LARGE),
        Err(_) => Err(INVALID),
    };
    result
        .map(Json)
        .map_err(|(status, problem)| (status, Json(problem)))
}

#[cfg(test)]
mod tests {
    use super::{MAX_BYTES, StatusCode};
    use crate::catalog::MAX_ENTRIES;
    use axum::{
        body::{Body, to_bytes},
        http::Request,
    };
    use serde_json::{Value, json};
    use tower::ServiceExt;

    fn entry(slug: &str) -> Value {
        json!({
            "slug": slug, "title": "Karya — Studio", "vertical": "Design",
            "blurb": "A synthetic project.", "thumb": format!("/thumbs/{slug}.webp"),
            "demo": "https://preview.example.org", "repo": "https://example.org/org/project",
            "features": ["Gallery", "Contact"]
        })
    }

    async fn send(body: String, status: StatusCode) -> Value {
        let request = Request::post("/catalog")
            .header("content-type", "application/json")
            .body(Body::from(body))
            .unwrap();
        let response = crate::api::router().oneshot(request).await.unwrap();
        assert_eq!(response.status(), status);
        let bytes = to_bytes(response.into_body(), MAX_BYTES * 2).await.unwrap();
        serde_json::from_slice(&bytes).unwrap()
    }

    #[tokio::test]
    async fn preserves_order_and_fields_with_or_without_selection() {
        let mut blank = entry("blank");
        blank["thumb"] = json!("/thumbs/blank.png");
        blank["demo"] = json!("");
        blank.as_object_mut().unwrap().remove("repo");
        let rows = json!([entry("studio"), blank]);
        let mut query = json!({"templates": rows});
        for slug in [None, Some(Value::Null), Some(json!("blank"))] {
            let selected = if slug == Some(json!("blank")) {
                &blank
            } else {
                &Value::Null
            };
            if let Some(value) = slug {
                query["slug"] = value;
            }
            assert_eq!(
                send(query.to_string(), StatusCode::OK).await,
                json!({"templates": rows, "selected": selected})
            );
        }
    }

    #[tokio::test]
    async fn missing_template_and_malformed_catalog_are_distinct() {
        send(
            json!({"templates": [], "slug": "missing"}).to_string(),
            StatusCode::NOT_FOUND,
        )
        .await;
        for payload in [
            "{".to_string(),
            json!({"templates": [entry("same"), entry("same")]}).to_string(),
            json!({"templates": [entry("bad--slug")]}).to_string(),
            json!({"templates": [], "slug": "../"}).to_string(),
            json!({"templates": [], "secret": "unexpected"}).to_string(),
        ] {
            assert_eq!(
                send(payload, StatusCode::UNPROCESSABLE_ENTITY).await,
                json!({"error": "invalid_catalog"})
            );
        }
    }

    #[tokio::test]
    async fn validates_every_row_without_reflecting_bad_input() {
        for (field, bad) in [
            ("demo", json!("http://example.org")),
            ("demo", json!("javascript:alert(1)")),
            ("repo", json!("https://user:private@example.org/path")),
            ("repo", json!("https://example.org/path?token=private")),
            ("repo", json!("https://example.org\\@elsewhere.example")),
            ("repo", json!("https://127.0.0.1")),
            ("thumb", json!("/thumbs/../other.webp")),
            ("thumb", json!("/thumbs/other.webp")),
            ("title", json!("  ")),
            ("title", json!("a".repeat(161))),
            ("features", json!(vec!["x"; 65])),
            ("extra", json!("unwanted")),
        ] {
            let mut row = entry("second");
            row[field] = bad;
            let query = json!({"templates": [entry("first"), row], "slug": "first"});
            assert_eq!(
                send(query.to_string(), StatusCode::UNPROCESSABLE_ENTITY).await,
                json!({"error": "invalid_catalog"})
            );
        }
    }

    #[tokio::test]
    async fn bounds_count_and_wire_size() {
        let rows: Vec<_> = (0..=MAX_ENTRIES)
            .map(|i| entry(&format!("entry-{i}")))
            .collect();
        send(
            json!({"templates": rows}).to_string(),
            StatusCode::UNPROCESSABLE_ENTITY,
        )
        .await;
        send(" ".repeat(MAX_BYTES + 1), StatusCode::PAYLOAD_TOO_LARGE).await;
    }
}
