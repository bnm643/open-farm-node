# Contributing

Keep the tree practical and scrubbed.

- Do not add personal names, email addresses, farm names, or place names.
- Do not add private hostnames or credentials. Demo keys in tests are
  labeled as demo keys and must stay that way.
- Packet changes belong in `protocol/frame-spec.md` first, then in the
  codec, then in the tests.
- A new sensor profile shares the T-post enclosure and the `SENSOR` tag.
  Give it a profile code and a payload layout. Do not invent a second
  radio format for one probe.
- Fence enforcement stays in `open-virtual-fence`. This repository
  handles radio, telemetry, scale, and gateway framing.
- Run `node --test` from the repository root before you open a change.

License: MITNC-1.0. See [LICENSE](LICENSE).
