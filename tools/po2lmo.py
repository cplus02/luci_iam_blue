#!/usr/bin/env python3
"""
po2lmo.py - Compile GNU gettext .po files into OpenWrt LuCI .lmo catalogs.

Bit-exact Python 3 implementation of OpenWrt's po2lmo.c and Paul Hsieh's
SuperFastHash (sfh_hash) from lmo.c, with zero external dependencies.

SPDX-License-Identifier: LGPL-3.0-or-later
"""

import os
import struct
import sys


def sfh_hash(data: bytes) -> int:
    """Paul Hsieh's SuperFastHash matching OpenWrt luci-base/src/lib/lmo.c."""
    length = len(data)
    if length <= 0:
        return 0

    h = length & 0xFFFFFFFF
    rem = length & 3
    n = length >> 2
    pos = 0

    for _ in range(n):
        h = (h + (data[pos] | (data[pos + 1] << 8))) & 0xFFFFFFFF
        tmp = ((((data[pos + 2] | (data[pos + 3] << 8)) << 11) & 0xFFFFFFFF) ^ h) & 0xFFFFFFFF
        h = (((h << 16) & 0xFFFFFFFF) ^ tmp) & 0xFFFFFFFF
        pos += 4
        h = (h + (h >> 11)) & 0xFFFFFFFF

    def s8(b: int) -> int:
        return b - 256 if b >= 128 else b

    if rem == 3:
        h = (h + (data[pos] | (data[pos + 1] << 8))) & 0xFFFFFFFF
        h = (h ^ ((h << 16) & 0xFFFFFFFF)) & 0xFFFFFFFF
        h = (h ^ ((s8(data[pos + 2]) << 18) & 0xFFFFFFFF)) & 0xFFFFFFFF
        h = (h + (h >> 11)) & 0xFFFFFFFF
    elif rem == 2:
        h = (h + (data[pos] | (data[pos + 1] << 8))) & 0xFFFFFFFF
        h = (h ^ ((h << 11) & 0xFFFFFFFF)) & 0xFFFFFFFF
        h = (h + (h >> 17)) & 0xFFFFFFFF
    elif rem == 1:
        h = (h + (s8(data[pos]) & 0xFFFFFFFF)) & 0xFFFFFFFF
        h = (h ^ ((h << 10) & 0xFFFFFFFF)) & 0xFFFFFFFF
        h = (h + (h >> 1)) & 0xFFFFFFFF

    h = (h ^ ((h << 3) & 0xFFFFFFFF)) & 0xFFFFFFFF
    h = (h + (h >> 5)) & 0xFFFFFFFF
    h = (h ^ ((h << 4) & 0xFFFFFFFF)) & 0xFFFFFFFF
    h = (h + (h >> 17)) & 0xFFFFFFFF
    h = (h ^ ((h << 25) & 0xFFFFFFFF)) & 0xFFFFFFFF
    h = (h + (h >> 6)) & 0xFFFFFFFF

    return h


def extract_string(line: str) -> str | None:
    """Match po2lmo.c extract_string() unescaping rules."""
    if line.startswith("#"):
        return None
    start = line.find('"')
    if start < 0:
        return None
    out = []
    esc = False
    for ch in line[start + 1:]:
        if esc:
            if ch in ('"', "\\"):
                out[-1] = ch
            else:
                out.append(ch)
            esc = False
        elif ch == "\\":
            out.append(ch)
            esc = True
        elif ch == '"':
            break
        else:
            out.append(ch)
    return "".join(out)


def compile_po(po_path: str, lmo_path: str) -> int:
    entries = []
    chunks = []
    offset = 0

    def emit_value(key_id: int, val_id: int, val_bytes: bytes):
        nonlocal offset
        length = len(val_bytes)
        pad = (4 - (length % 4)) % 4
        chunks.append(val_bytes + (b"\x00" * pad))
        entries.append((key_id, val_id, offset, length))
        offset += length + pad

    msg = {"ctxt": None, "id": None, "id_plural": None, "vals": {}, "plural_num": -1, "fuzzy": False}
    cur = None

    def flush():
        nonlocal msg, cur
        if msg["fuzzy"]:
            msg = {"ctxt": None, "id": None, "id_plural": None, "vals": {}, "plural_num": -1, "fuzzy": False}
            cur = None
            return
        if msg["id"] and msg["vals"].get(0):
            for i in range(msg["plural_num"] + 1):
                val = msg["vals"].get(i)
                if not val:
                    continue
                if msg["ctxt"] and msg["id_plural"]:
                    key = f"{msg['ctxt']}\x01{msg['id']}\x02{i}"
                elif msg["ctxt"]:
                    key = f"{msg['ctxt']}\x01{msg['id']}"
                elif msg["id_plural"]:
                    key = f"{msg['id']}\x02{i}"
                else:
                    key = msg["id"]
                kb = key.encode("utf-8")
                vb = val.encode("utf-8")
                kid = sfh_hash(kb)
                vid = sfh_hash(vb)
                if kid != vid:
                    emit_value(kid, msg["plural_num"] + 1, vb)
        elif msg["vals"].get(0):
            # Extract Plural-Forms from PO header
            for part in msg["vals"][0].split("\\n"):
                if part.lower().startswith("plural-forms: "):
                    pf = part[14:].encode("utf-8")
                    emit_value(0, 0, pf)
                    break
        msg = {"ctxt": None, "id": None, "id_plural": None, "vals": {}, "plural_num": -1, "fuzzy": False}
        cur = None

    with open(po_path, "r", encoding="utf-8") as fh:
        for raw in fh:
            line = raw.rstrip("\r\n")
            if line.startswith("#,") and "fuzzy" in line:
                if msg["id"] or msg["vals"].get(0):
                    flush()
                msg["fuzzy"] = True
                continue
            if line.startswith('msgctxt "'):
                if msg["id"] or msg["vals"].get(0):
                    flush()
                msg["ctxt"] = ""
                cur = ("ctxt", None)
            elif line.startswith('msgid "'):
                if msg["id"] or msg["vals"].get(0):
                    flush()
                msg["id"] = ""
                cur = ("id", None)
            elif line.startswith('msgid_plural "'):
                msg["id_plural"] = ""
                cur = ("id_plural", None)
            elif line.startswith('msgstr "') or line.startswith("msgstr["):
                if line.startswith("msgstr["):
                    idx = int(line[7:line.index("]")])
                else:
                    idx = 0
                msg["plural_num"] = max(msg["plural_num"], idx)
                msg["vals"][idx] = ""
                cur = ("vals", idx)

            if cur is not None:
                s = extract_string(line)
                if s:
                    kind, idx = cur
                    if kind == "vals":
                        msg["vals"][idx] += s
                    else:
                        msg[kind] += s

    flush()

    if offset == 0:
        if os.path.exists(lmo_path):
            os.unlink(lmo_path)
        return 0

    # Deduplicate by key_id (last wins) and sort ascending as required by lmo_lookup
    by_key = {}
    for e in entries:
        by_key[e[0]] = e
    sorted_entries = sorted(by_key.values(), key=lambda x: x[0])

    os.makedirs(os.path.dirname(os.path.abspath(lmo_path)), exist_ok=True)
    with open(lmo_path, "wb") as out:
        for ch in chunks:
            out.write(ch)
        for kid, vid, off, length in sorted_entries:
            out.write(struct.pack(">IIII", kid, vid, off, length))
        out.write(struct.pack(">I", offset))

    return len(sorted_entries)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.stderr.write(f"Usage: {sys.argv[0]} input.po output.lmo\n")
        sys.exit(1)
    count = compile_po(sys.argv[1], sys.argv[2])
    print(f"Compiled {sys.argv[1]} -> {sys.argv[2]} ({count} entries)")
