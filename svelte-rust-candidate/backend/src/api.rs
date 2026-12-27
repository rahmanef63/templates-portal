use axum::{Json, Router, routing::get};
use serde::Serialize;

mod catalog;

pub fn router() -> Router {
    Router::new()
        .route("/health", get(health))
        .merge(catalog::router())
}

#[derive(Serialize)]
struct Health {
    ok: bool,
    stack: &'static str,
    version: &'static str,
}

async fn health() -> Json<Health> {
    Json(Health {
        ok: true,
        stack: "Rust + Axum",
        version: env!("CARGO_PKG_VERSION"),
    })
}

#[cfg(test)]
mod tests {
    use axum::{
        body::{Body, to_bytes},
        http::{Request, StatusCode},
    };
    use serde_json::{Value, json};
    use tower::ServiceExt;

    #[tokio::test]
    async fn returns_only_build_metadata() {
        let response = super::router()
            .oneshot(Request::get("/health").body(Body::empty()).unwrap())
            .await
            .unwrap();
        assert_eq!(response.status(), StatusCode::OK);
        let body = to_bytes(response.into_body(), 1024).await.unwrap();
        let body: Value = serde_json::from_slice(&body).unwrap();
        assert_eq!(
            body,
            json!({"ok": true, "stack": "Rust + Axum", "version": env!("CARGO_PKG_VERSION")})
        );
    }
}
