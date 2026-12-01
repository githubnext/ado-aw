import { describe, expect, it } from "vitest";

import { listZipEntries, readZipEntryByBasename } from "../zip.js";
import { makeZip } from "./zip-fixture.js";

describe("readZipEntryByBasename", () => {
  it("reads stored and deflated entries beneath the artifact root", () => {
    const zip = makeZip([
      { name: "safe_outputs/", data: "" },
      { name: "safe_outputs/logs/agent-output.txt", data: "log" },
      { name: "safe_outputs/safe-outputs-executed.ndjson", data: '{"name":"noop"}\n', deflate: true },
    ]);
    expect(listZipEntries(zip)).toContain("safe_outputs/safe-outputs-executed.ndjson");
    expect(readZipEntryByBasename(zip, "safe-outputs-executed.ndjson")?.toString()).toBe(
      '{"name":"noop"}\n',
    );
    expect(readZipEntryByBasename(zip, "agent-output.txt")?.toString()).toBe("log");
  });

  it("uses central-directory sizes when the local header defers them", () => {
    const zip = makeZip([{ name: "a/x.ndjson", data: "payload", deflate: true, dataDescriptor: true }]);
    expect(readZipEntryByBasename(zip, "x.ndjson")?.toString()).toBe("payload");
  });

  it("returns undefined for a missing entry and rejects ambiguous matches", () => {
    const zip = makeZip([
      { name: "a/x.txt", data: "1" },
      { name: "b/x.txt", data: "2" },
    ]);
    expect(readZipEntryByBasename(zip, "y.txt")).toBeUndefined();
    expect(() => readZipEntryByBasename(zip, "x.txt")).toThrow(/2 entries named 'x.txt'/);
  });

  it("rejects a buffer that is not a zip archive", () => {
    expect(() => readZipEntryByBasename(Buffer.from("<html>sign in</html>"), "x")).toThrow(
      /not a zip archive/,
    );
  });
});

describe("readZipEntryByBasename reject paths", () => {
  const NAME = "safe_outputs/safe-outputs-executed.ndjson";
  const PAYLOAD = '{"name":"noop"}\n';

  // Offsets into the single-entry archive `makeZip` produces.
  const eocdAt = (zip: Buffer): number => zip.length - 22;
  const centralAt = (zip: Buffer): number => zip.readUInt32LE(eocdAt(zip) + 16);
  const dataAt = 30 + Buffer.byteLength(NAME);

  function mutated(deflate: boolean, mutate: (zip: Buffer) => Buffer | void): Buffer {
    const zip = makeZip([{ name: NAME, data: PAYLOAD, deflate }]);
    return mutate(zip) ?? zip;
  }

  it.each<[string, boolean, (zip: Buffer) => Buffer | void, RegExp]>([
    [
      "an encrypted entry (flag bit 0)",
      false,
      (zip) => void zip.writeUInt16LE(0x1, centralAt(zip) + 8),
      /zip entry '.*safe-outputs-executed\.ndjson' is encrypted/,
    ],
    [
      "an unsupported compression method",
      false,
      (zip) => void zip.writeUInt16LE(99, centralAt(zip) + 10),
      /uses unsupported compression method 99/,
    ],
    [
      "a truncated buffer (end of central directory cut off)",
      false,
      (zip) => zip.subarray(0, zip.length - 10),
      /not a zip archive/,
    ],
    [
      "entry data that runs past the end of the archive",
      false,
      (zip) => void zip.writeUInt32LE(0x7fffffff, centralAt(zip) + 20),
      /is truncated/,
    ],
    [
      "a stored entry whose size does not match",
      false,
      (zip) => void zip.writeUInt32LE(Buffer.byteLength(PAYLOAD) + 5, centralAt(zip) + 24),
      new RegExp(`inflated to ${Buffer.byteLength(PAYLOAD)} bytes, expected ${Buffer.byteLength(PAYLOAD) + 5}`),
    ],
    [
      "a deflated entry larger than its declared size",
      true,
      (zip) => void zip.writeUInt32LE(4, centralAt(zip) + 24),
      /could not be inflated/,
    ],
    [
      "corrupt deflate data",
      true,
      (zip) => void zip.fill(0xff, dataAt, dataAt + 4),
      /could not be inflated/,
    ],
    [
      "a ZIP64 entry count",
      false,
      (zip) => void zip.writeUInt16LE(0xffff, eocdAt(zip) + 10),
      /ZIP64 archives are not supported/,
    ],
    [
      "a ZIP64 central-directory offset",
      false,
      (zip) => void zip.writeUInt32LE(0xffffffff, eocdAt(zip) + 16),
      /ZIP64 archives are not supported/,
    ],
    [
      "a corrupt central-directory header",
      false,
      (zip) => void zip.writeUInt32LE(0xdeadbeef, centralAt(zip)),
      /corrupt zip central directory at entry 0/,
    ],
    [
      "a corrupt local header",
      false,
      (zip) => void zip.writeUInt32LE(0xdeadbeef, 0),
      /corrupt zip local header for '.*safe-outputs-executed\.ndjson'/,
    ],
  ])("rejects %s", (_label, deflate, mutate, message) => {
    // Sanity: the unmutated archive reads cleanly, so each case isolates one guard.
    expect(
      readZipEntryByBasename(makeZip([{ name: NAME, data: PAYLOAD, deflate }]), "safe-outputs-executed.ndjson")?.toString(),
    ).toBe(PAYLOAD);
    expect(() =>
      readZipEntryByBasename(mutated(deflate, mutate), "safe-outputs-executed.ndjson"),
    ).toThrow(message);
  });
});
