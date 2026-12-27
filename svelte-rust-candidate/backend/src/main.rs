#[cfg(not(target_arch = "wasm32"))]
use std::{env, error::Error, net::SocketAddr};

#[cfg(not(target_arch = "wasm32"))]
use starter_api::api;
#[cfg(not(target_arch = "wasm32"))]
use tokio::net::TcpListener;

// The Workers entry point is the cdylib built with --lib.
#[cfg(target_arch = "wasm32")]
fn main() {}

#[cfg(not(target_arch = "wasm32"))]
#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    let bind: SocketAddr = env::var("RUST_BIND")
        .unwrap_or_else(|_| "127.0.0.1:8788".into())
        .parse()?;
    let listener = TcpListener::bind(bind).await?;
    println!("Rust API listening on {}", listener.local_addr()?);
    axum::serve(listener, api::router())
        .with_graceful_shutdown(async {
            #[cfg(unix)]
            {
                use tokio::signal::unix::{SignalKind, signal};
                let mut term = signal(SignalKind::terminate()).expect("register SIGTERM");
                tokio::select! {
                    _ = tokio::signal::ctrl_c() => {},
                    _ = term.recv() => {},
                }
            }
            #[cfg(not(unix))]
            let _ = tokio::signal::ctrl_c().await;
        })
        .await?;
    Ok(())
}
