#!/usr/bin/env bash
# Usage: download-release-asset.sh URL DEST
#
# Retrying, diagnosable download of one public, unauthenticated release asset
# for the smoke orchestrator's own inline steps. The function below is a
# verbatim copy of the generated-pipeline helper DOWNLOAD_RELEASE_ASSET in
# src/compile/common.rs; a unit test there fails if the two drift.
set -euo pipefail

# download_release_asset URL DEST: fetch one public, unauthenticated release
# asset. Never pass a credential to it; on failure it logs response headers.
#
# --retry-all-errors (curl >= 7.71; the Ubuntu 22.04 pools ship 7.81) also
# retries HTTP errors plain --retry treats as final, such as the non-standard
# 618 an intermediary intermittently answers release downloads with. -f still
# fails on the last attempt's error, and callers verify checksums afterwards.
# --no-progress-meter (not -s) keeps curl's "Will retry in" warnings visible.
download_release_asset() {
  local url="$1" dest="$2"
  local headers body meta rc=0
  headers=$(mktemp)
  meta=$(curl -fL --no-progress-meter --retry 3 --retry-delay 5 --retry-all-errors \
    -D "$headers" -o "$dest" -w '%{http_code} %{remote_ip}' "$url") || rc=$?
  if [ "$rc" -eq 0 ]; then
    # A retry recovered: still log who answered the failed attempt(s).
    if awk '/^HTTP\// && $2 >= 400 { found = 1 } END { exit !found }' "$headers"; then
      {
        echo "##[warning]Download recovered after retrying an HTTP error: ${url%%\?*}"
        echo "Response headers from every attempt (allow-listed):"
        download_release_asset_headers "$headers" || true
      } >&2
    fi
    rm -f "$headers"
    return 0
  fi
  rm -f "$dest"
  body=$(mktemp)
  {
    echo "##[error]Download failed after retries (curl exit $rc; last HTTP status and remote IP: ${meta:-none}): ${url%%\?*}"
    echo "Response headers from every attempt (allow-listed):"
    download_release_asset_headers "$headers" || true
    echo "Diagnostic re-request (single attempt, first 500 bytes; an intermittent failure may not reproduce):"
    meta=$(curl -sSL --max-time 30 --range 0-499 \
      -D "$headers" -o "$body" -w '%{http_code} %{remote_ip}' "$url") || true
    echo "  HTTP status and remote IP: ${meta:-none}"
    download_release_asset_headers "$headers" || true
    echo "  Body:"
    head -c 500 "$body" | tr -c '[:print:]\n\t' '?' | sed 's/##/# #/g' || true
    echo
  } >&2
  rm -f "$headers" "$body"
  return "$rc"
}

# Print identifying response headers only (status lines, server, proxy and
# CDN markers, redirect target without its signed query string). Everything
# else, including cookies and any auth challenge, is dropped. "##" is broken
# up so a hostile response cannot inject an Azure DevOps logging command.
download_release_asset_headers() {
  awk '{
    sub(/\r$/, "")
    lower = tolower($0)
    if (lower ~ /^location:/) {
      sub(/\?.*/, "?<query redacted>")
      print "  " $0
    } else if ($0 ~ /^HTTP\// || lower ~ /^(server|via|date|age|content-type|content-length|x-cache[a-z-]*|x-served-by|x-timer|x-fastly-request-id|x-github-request-id|x-azure-ref[a-z-]*|x-msedge-ref|x-ms-request-id|x-squid-error|cf-ray|proxy-status|proxy-connection):/) {
      print "  " $0
    }
  }' "$1" | sed 's/##/# #/g'
}

download_release_asset "$@"
