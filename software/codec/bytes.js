// SPDX-License-Identifier: LicenseRef-MITNC-1.0

export class ByteWriter {
  constructor() {
    this.parts = [];
  }

  u8(value) {
    this.parts.push(value & 0xff);
    return this;
  }

  i8(value) {
    return this.u8(value < 0 ? value + 0x100 : value);
  }

  u16(value) {
    this.u8(value);
    this.u8(value >> 8);
    return this;
  }

  i16(value) {
    return this.u16(value < 0 ? value + 0x10000 : value);
  }

  u32(value) {
    this.u16(value & 0xffff);
    this.u16((value >>> 16) & 0xffff);
    return this;
  }

  i32(value) {
    return this.u32(value >>> 0);
  }

  bytes(arr) {
    for (let i = 0; i < arr.length; i += 1) this.u8(arr[i]);
    return this;
  }

  toUint8Array() {
    return Uint8Array.from(this.parts);
  }
}

export class ByteReader {
  constructor(bytes) {
    this.bytes = bytes;
    this.offset = 0;
  }

  remaining() {
    return this.bytes.length - this.offset;
  }

  need(n) {
    if (this.remaining() < n) {
      throw new Error(`truncated payload: need ${n} bytes, have ${this.remaining()}`);
    }
  }

  u8() {
    this.need(1);
    const value = this.bytes[this.offset];
    this.offset += 1;
    return value;
  }

  i8() {
    const value = this.u8();
    return value > 127 ? value - 256 : value;
  }

  u16() {
    const lo = this.u8();
    const hi = this.u8();
    return lo | (hi << 8);
  }

  i16() {
    const value = this.u16();
    return value > 32767 ? value - 65536 : value;
  }

  u32() {
    const lo = this.u16();
    const hi = this.u16();
    return (lo | (hi << 16)) >>> 0;
  }

  i32() {
    return this.u32() | 0;
  }

  take(n) {
    this.need(n);
    const slice = this.bytes.subarray(this.offset, this.offset + n);
    this.offset += n;
    return slice;
  }

  expectEnd() {
    if (this.remaining() !== 0) {
      throw new Error(`payload has ${this.remaining()} trailing bytes`);
    }
  }
}

export function asUint8Array(input) {
  if (input instanceof Uint8Array) return input;
  if (Buffer.isBuffer(input)) return new Uint8Array(input);
  if (Array.isArray(input)) return Uint8Array.from(input);
  if (typeof input === 'string') {
    const hex = input.replace(/\s+/g, '');
    if (hex.length % 2 !== 0 || /[^0-9a-fA-F]/.test(hex)) {
      throw new Error('hex string must contain an even number of hex digits');
    }
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i += 1) {
      out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }
  throw new Error('expected bytes, Buffer, array, or hex string');
}

export function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function hashToBytes(value, length = 8) {
  if (value instanceof Uint8Array) {
    if (value.length !== length) {
      throw new Error(`hash must be ${length} bytes`);
    }
    return value;
  }
  if (typeof value === 'string') {
    const bytes = asUint8Array(value);
    if (bytes.length !== length) {
      throw new Error(`hash must be ${length} bytes`);
    }
    return bytes;
  }
  throw new Error('hash must be a hex string or byte array');
}
