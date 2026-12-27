//! Single-request ABI. The host writes only into the input window and reads the
//! response before the next call. Reacquire memory.buffer after catalog_run, since
//! parsing JSON may grow linear memory. No function accepts a host-supplied address.
use std::sync::Mutex;

use crate::catalog::{INVALID, MAX_BYTES, Query, TOO_LARGE, select};
use serde::Serialize;

const OUTPUT_BYTES: usize = MAX_BYTES * 2;
static INPUT: Mutex<[u8; MAX_BYTES]> = Mutex::new([0; MAX_BYTES]);
static OUTPUT: Mutex<Output> = Mutex::new(Output {
    bytes: [0; OUTPUT_BYTES],
    len: 0,
});

struct Output {
    bytes: [u8; OUTPUT_BYTES],
    len: usize,
}

fn respond(status: u16, value: &impl Serialize) -> u32 {
    let mut output = OUTPUT.lock().unwrap();
    let mut remaining = &mut output.bytes[..];
    if serde_json::to_writer(&mut remaining, value).is_err() {
        let message = br#"{"error":"response_too_large"}"#;
        output.bytes[..message.len()].copy_from_slice(message);
        output.len = message.len();
        return 500;
    }
    let written = OUTPUT_BYTES - remaining.len();
    output.len = written;
    u32::from(status)
}

// SAFETY: these five catalog_* names are unique in the standalone cdylib.
// Exports return offsets into fixed storage, never stack or heap temporaries.
#[unsafe(no_mangle)]
pub extern "C" fn catalog_input_ptr() -> *mut u8 {
    INPUT.lock().unwrap().as_mut_ptr()
}

#[unsafe(no_mangle)]
pub extern "C" fn catalog_input_capacity() -> usize {
    MAX_BYTES
}

#[unsafe(no_mangle)]
pub extern "C" fn catalog_run(len: usize) -> u32 {
    let query = {
        let mut input = INPUT.lock().unwrap();
        let result = match input.get(..len) {
            Some(bytes) => serde_json::from_slice::<Query>(bytes).map_err(|_| INVALID),
            None => Err(TOO_LARGE),
        };
        input[..len.min(MAX_BYTES)].fill(0);
        result
    };
    match query.and_then(select) {
        Ok(catalog) => respond(200, &catalog),
        Err((status, problem)) => respond(status.as_u16(), &problem),
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn catalog_output_ptr() -> *const u8 {
    OUTPUT.lock().unwrap().bytes.as_ptr()
}

#[unsafe(no_mangle)]
pub extern "C" fn catalog_output_len() -> usize {
    OUTPUT.lock().unwrap().len
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{Value, json};

    fn run(bytes: &[u8], length: usize, expected: u32) -> Value {
        INPUT.lock().unwrap()[..bytes.len()].copy_from_slice(bytes);
        assert_eq!(catalog_run(length), expected);
        let len = catalog_output_len();
        assert!(len > 0 && len <= OUTPUT_BYTES);
        serde_json::from_slice(&OUTPUT.lock().unwrap().bytes[..len]).unwrap()
    }

    #[test]
    fn bounded_abi_replaces_previous_result_and_rejects_invalid_lengths() {
        assert!(!catalog_input_ptr().is_null());
        assert!(!catalog_output_ptr().is_null());
        assert_eq!(catalog_input_capacity(), MAX_BYTES);
        let empty = br#"{"templates":[]}"#;
        assert_eq!(
            run(empty, empty.len(), 200),
            json!({"templates": [], "selected": null})
        );
        let missing = br#"{"templates":[],"slug":"missing"}"#;
        assert_eq!(
            run(missing, missing.len(), 404),
            json!({"error":"template_not_found"})
        );
        assert_eq!(run(&[0xff], 1, 422), json!({"error":"invalid_catalog"}));
        assert_eq!(
            run(&[], usize::MAX, 413),
            json!({"error":"catalog_too_large"})
        );
    }
}
