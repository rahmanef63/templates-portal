#[cfg(not(target_arch = "wasm32"))]
pub mod api;
mod catalog;
#[cfg(any(target_arch = "wasm32", test))]
mod wasm;
