//! CLI-level tests for the hidden `export-bash-scripts` subcommand.

use std::path::PathBuf;
use std::process::Command;

fn binary_path() -> PathBuf {
    PathBuf::from(env!("CARGO_BIN_EXE_ado-aw"))
}

#[test]
fn export_bash_scripts_files_format_writes_sh_files() {
    let dir = tempfile::tempdir().expect("temp dir");
    let out_dir = dir.path().join("nested").join("out");
    let out = Command::new(binary_path())
        .args(["export-bash-scripts", "--output"])
        .arg(&out_dir)
        .output()
        .expect("run export-bash-scripts");
    assert!(
        out.status.success(),
        "stderr:\n{}",
        String::from_utf8_lossy(&out.stderr)
    );
    let files: Vec<_> = std::fs::read_dir(&out_dir)
        .expect("output dir created")
        .map(|e| e.unwrap().path())
        .collect();
    assert!(!files.is_empty(), "expected exported scripts");
    for f in &files {
        let body = std::fs::read_to_string(f).unwrap();
        assert!(
            body.contains("ado-aw generated export"),
            "{} missing provenance header",
            f.display()
        );
    }
}

#[test]
fn export_bash_scripts_json_format_writes_single_document() {
    let dir = tempfile::tempdir().expect("temp dir");
    let out = Command::new(binary_path())
        .args(["export-bash-scripts", "--format", "json", "--output"])
        .arg(dir.path())
        .output()
        .expect("run export-bash-scripts");
    assert!(
        out.status.success(),
        "stderr:\n{}",
        String::from_utf8_lossy(&out.stderr)
    );
    let text = std::fs::read_to_string(dir.path().join("bash-scripts.json")).expect("json written");
    let v: serde_json::Value = serde_json::from_str(&text).expect("valid json");
    let arr = v.as_array().expect("array of scripts");
    assert!(!arr.is_empty());
    assert!(arr[0].get("name").is_some() && arr[0].get("source").is_some());
}

#[test]
fn export_bash_scripts_rejects_unknown_format() {
    let dir = tempfile::tempdir().expect("temp dir");
    let out = Command::new(binary_path())
        .args(["export-bash-scripts", "--format", "xml", "--output"])
        .arg(dir.path())
        .output()
        .expect("run export-bash-scripts");
    assert!(!out.status.success());
    assert!(String::from_utf8_lossy(&out.stderr).contains("xml"));
}
