//! Stateless projection of the caller's public catalog. Never fetch links or load files.
use std::collections::BTreeSet;

use http::{StatusCode, Uri};
use serde::{Deserialize, Deserializer, Serialize};

pub(crate) const MAX_BYTES: usize = 256 * 1024;
pub(crate) const MAX_ENTRIES: usize = 128;

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub(crate) struct Query {
    templates: Vec<Entry>,
    slug: Option<String>,
}

#[derive(Clone, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
struct Entry {
    slug: String,
    title: String,
    vertical: String,
    blurb: String,
    #[serde(
        default,
        deserialize_with = "link",
        skip_serializing_if = "Option::is_none"
    )]
    demo: Option<String>,
    #[serde(
        default,
        deserialize_with = "link",
        skip_serializing_if = "Option::is_none"
    )]
    repo: Option<String>,
    thumb: String,
    features: Vec<String>,
}

#[derive(Serialize)]
pub(crate) struct Catalog {
    templates: Vec<Entry>,
    selected: Option<Entry>,
}

#[derive(Serialize)]
pub(crate) struct Problem {
    error: &'static str,
}

pub(crate) type Failure = (StatusCode, Problem);
pub(crate) const TOO_LARGE: Failure = (
    StatusCode::PAYLOAD_TOO_LARGE,
    Problem {
        error: "catalog_too_large",
    },
);
pub(crate) const INVALID: Failure = (
    StatusCode::UNPROCESSABLE_ENTITY,
    Problem {
        error: "invalid_catalog",
    },
);

// An omitted link stays omitted, an empty string stays empty. Reject non-string values.
fn link<'de, D: Deserializer<'de>>(input: D) -> Result<Option<String>, D::Error> {
    let value = String::deserialize(input)?;
    if value.is_empty() || safe_link(&value) {
        Ok(Some(value))
    } else {
        Err(serde::de::Error::custom("invalid link"))
    }
}

fn safe_link(value: &str) -> bool {
    // Only plain HTTPS links to DNS names, without userinfo, ports or signed query data.
    if value.len() > 2048 || !value.starts_with("https://") || value.contains(['?', '#', '\\']) {
        return false;
    }
    let Ok(uri) = value.parse::<Uri>() else {
        return false;
    };
    let Some(authority) = uri.authority() else {
        return false;
    };
    let host = authority.as_str();
    host.len() <= 253
        && host
            .rsplit_once('.')
            .is_some_and(|(_, tld)| tld.starts_with(|c: char| c.is_ascii_alphabetic()))
        && host.split('.').all(|label| {
            !label.is_empty()
                && label.len() <= 63
                && !label.starts_with('-')
                && !label.ends_with('-')
                && label
                    .bytes()
                    .all(|b| b.is_ascii_alphanumeric() || b == b'-')
        })
}

fn valid_slug(s: &str) -> bool {
    s.len() <= 80
        && s.split('-').all(|part| {
            !part.is_empty()
                && part
                    .bytes()
                    .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit())
        })
}

fn text(value: &str, max_bytes: usize) -> bool {
    value.len() <= max_bytes && !value.trim().is_empty() && !value.chars().any(char::is_control)
}

impl Entry {
    fn valid(&self) -> bool {
        valid_slug(&self.slug)
            && text(&self.title, 160)
            && text(&self.vertical, 160)
            && text(&self.blurb, 2048)
            && self.features.len() <= 64
            && self.features.iter().all(|item| text(item, 256))
            && self
                .thumb
                .strip_prefix("/thumbs/")
                .and_then(|file| file.rsplit_once('.'))
                .is_some_and(|(name, ext)| name == self.slug && matches!(ext, "webp" | "png"))
    }
}

pub(crate) fn select(Query { templates, slug }: Query) -> Result<Catalog, Failure> {
    if templates.len() > MAX_ENTRIES || slug.as_deref().is_some_and(|s| !valid_slug(s)) {
        return Err(INVALID);
    }
    let mut seen = BTreeSet::new();
    if !templates
        .iter()
        .all(|entry| entry.valid() && seen.insert(&entry.slug))
    {
        return Err(INVALID);
    }
    let selected = match slug {
        None => None,
        Some(slug) => Some(
            templates
                .iter()
                .find(|entry| entry.slug == slug)
                .cloned()
                .ok_or((
                    StatusCode::NOT_FOUND,
                    Problem {
                        error: "template_not_found",
                    },
                ))?,
        ),
    };
    Ok(Catalog {
        templates,
        selected,
    })
}
