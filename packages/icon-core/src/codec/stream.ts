/** A stream of bytes, which is just the buffer and a tracking length */
export interface ByteStream {
    data: Uint8Array;
    len: number;
}

/** Stream for writing bits */
export class BitWriteStream {
    /** Underlying buffer that grows when needed (each byte stores little-endian bits) */
    private data: Uint8Array;
    /** Number of full bytes written */
    private len: number;
    /** Bits not written to data yet. The lowest bit is the first bit in the stream */
    private buffer: number;
    /** Number of bits in the buffer, at most 31 */
    private bufferBits: number;

    private encoded: Uint8Array | undefined;
    constructor() {
        this.data = new Uint8Array(2048);
        // first byte is how many bits in the last byte
        this.len = 1;
        this.buffer = 0;
        this.bufferBits = 0;
    }

    /** Write the number as little-endian bits. The highest 1 bit serves as the end marker */
    public writeBits(bits: number) {
        const count = 31 - Math.clz32(bits);
        if (count <= 0) {
            // only the end marker, or 0
            return;
        }
        const value = bits ^ (1 << count);
        const used = this.bufferBits;
        this.buffer |= value << used;
        if (used + count < 32) {
            this.bufferBits = used + count;
            return;
        }
        // the buffer has all 32 bits, write it and keep the bits that didn't fit.
        // used is at least 1 here, since count is at most 31
        this.reserve(4);
        for (let shift = 0; shift < 32; shift += 8) {
            this.data[this.len++] = this.buffer >>> shift;
        }
        this.buffer = value >>> (32 - used);
        this.bufferBits = used + count - 32;
    }

    /** Encodes the bit array. It must be decoded by BitReadStream */
    public done(): Uint8Array {
        if (this.encoded) {
            return this.encoded;
        }
        this.reserve(4);
        for (let shift = 0; shift < this.bufferBits; shift += 8) {
            this.data[this.len++] = this.buffer >>> shift;
        }
        // the last byte is full if there are no partial bits, unless nothing was written
        this.data[0] = this.len === 1 ? 0 : this.bufferBits % 8 || 8;
        this.encoded = this.data.subarray(0, this.len);
        return this.encoded;
    }

    /** Make sure that many more bytes can be written to data */
    private reserve(count: number) {
        if (this.len + count > this.data.byteLength) {
            const bigger = new Uint8Array(this.data.byteLength * 2);
            bigger.set(this.data);
            this.data = bigger;
        }
    }
}

export class BitReadStream {
    /** Underlying buffer being read, must be encoded with BitWriteStream */
    private data: Uint8Array;
    /** Index of the next byte in data to load into the buffer */
    private idx: number;
    /** Bits loaded from data but not read yet. The lowest bit is the next bit in the stream */
    private buffer: number;
    /** Number of bits in the buffer, at most 32 (the buffer can be negative if it is full) */
    private bufferBits: number;

    constructor(encoded: Uint8Array) {
        this.data = encoded;
        // first byte is how many bits in the last byte to read
        this.idx = 1;
        this.buffer = 0;
        this.bufferBits = 0;

        if (this.data.byteLength > 0 && this.data[0] > 8) {
            // likely invalid, but don't throw here
            this.data[0] = 0;
        }
    }

    public bitLength() {
        if (this.data.byteLength <= 1) {
            return 0;
        }
        return this.data[0] + (this.data.byteLength - 2) * 8;
    }

    /**
     * Read X bits from the stream, NO BOUNDS CHECK. Caller must count with bitLength().
     *
     * Count can at most be 31. NOT CHECKED!
     *
     * Output is a number whose lower X bits are the next `count` bits read from the stream,
     * little endian (i.e. the lowest bit is the next bit in the stream)
     */
    public readBits(count: number): number {
        if (this.bufferBits < count) {
            this.fillBuffer();
            if (this.bufferBits < count) {
                // the buffer now has at least 25 bits, so this is only for reading 26+ bits:
                // take the whole buffer, then get the rest (at most 6 bits) after filling again
                const low = this.buffer;
                const lowBits = this.bufferBits;
                this.buffer = 0;
                this.bufferBits = 0;
                return low | (this.readBits(count - lowBits) << lowBits);
            }
        }
        const out = this.buffer & ((1 << count) - 1);
        this.buffer >>>= count;
        this.bufferBits -= count;
        return out;
    }

    /** Load as many full bytes as possible, so the buffer has 25-32 bits. Past the end is all 0 */
    private fillBuffer() {
        while (this.bufferBits <= 24) {
            if (this.idx < this.data.length) {
                this.buffer |= this.data[this.idx++] << this.bufferBits;
            }
            this.bufferBits += 8;
        }
    }
}

if (import.meta.vitest) {
    const { describe, test, expect } = import.meta.vitest;

    /** [bit count, value] */
    type Item = [number, number];

    const encode = (items: Item[]): Uint8Array => {
        const writer = new BitWriteStream();
        for (const [count, value] of items) {
            writer.writeBits((1 << count) | value);
        }
        return writer.done();
    };

    const expectRoundTrip = (items: Item[]) => {
        const reader = new BitReadStream(encode(items));
        expect(reader.bitLength()).toBe(items.reduce((sum, [count]) => sum + count, 0));
        const actual = items.map(([count]): Item => [count, reader.readBits(count)]);
        expect(actual).toEqual(items);
    };

    describe("BitWriteStream", () => {
        test("empty", () => {
            expect([...new BitWriteStream().done()]).toEqual([0]);
        });

        test("writing only the end marker, or 0, writes nothing", () => {
            const writer = new BitWriteStream();
            writer.writeBits(1);
            writer.writeBits(0);
            expect([...writer.done()]).toEqual([0]);
        });

        test("partial byte is little-endian", () => {
            expect([...encode([[3, 0b110]])]).toEqual([3, 0b110]);
        });

        test("full byte", () => {
            expect([...encode([[8, 0xa6]])]).toEqual([8, 0xa6]);
        });

        test("value spanning bytes", () => {
            expect([...encode([[12, 0xabc]])]).toEqual([4, 0xbc, 0xa]);
        });

        test("later writes go to higher bits", () => {
            expect([
                ...encode([
                    [3, 0b001],
                    [5, 0b10110],
                    [2, 0b10],
                ]),
            ]).toEqual([2, 0b10110001, 0b10]);
        });

        test("done can be called multiple times", () => {
            const writer = new BitWriteStream();
            writer.writeBits(0b1101);
            expect([...writer.done()]).toEqual([3, 0b101]);
            expect([...writer.done()]).toEqual([3, 0b101]);
        });
    });

    describe("BitReadStream", () => {
        test("bitLength", () => {
            expect(new BitReadStream(new Uint8Array([])).bitLength()).toBe(0);
            expect(new BitReadStream(new Uint8Array([0])).bitLength()).toBe(0);
            expect(new BitReadStream(new Uint8Array([3, 0])).bitLength()).toBe(3);
            expect(new BitReadStream(new Uint8Array([8, 0])).bitLength()).toBe(8);
            expect(new BitReadStream(new Uint8Array([1, 0, 0])).bitLength()).toBe(9);
        });

        test("reading 0 bits does not advance", () => {
            const reader = new BitReadStream(encode([[8, 0xa6]]));
            expect(reader.readBits(0)).toBe(0);
            expect(reader.readBits(4)).toBe(0x6);
            expect(reader.readBits(0)).toBe(0);
            expect(reader.readBits(4)).toBe(0xa);
        });

        test("reads can be split differently from writes", () => {
            const reader = new BitReadStream(encode([[24, 0xabcdef]]));
            expect(reader.readBits(4)).toBe(0xf);
            expect(reader.readBits(16)).toBe(0xbcde);
            expect(reader.readBits(4)).toBe(0xa);
        });
    });

    describe("round trip", () => {
        const counts = Array.from({ length: 31 }, (_, i) => i + 1);

        test.each(counts)("%i bits at every bit offset", (count) => {
            const max = 2 ** count - 1;
            const values = [0, 1, max, 2 ** (count - 1), 0x2aaaaaaa & max, 0x55555555 & max];
            for (let offset = 0; offset < 8; offset++) {
                for (const value of values) {
                    // the trailing item checks the reader state is still valid
                    expectRoundTrip([
                        [offset, 0],
                        [count, value],
                        [7, 0b1010011],
                    ]);
                    expectRoundTrip([
                        [offset, 2 ** offset - 1],
                        [count, value],
                        [7, 0b0101100],
                    ]);
                }
            }
        });

        // initial buffer is 2048 bytes, including 1 for the header
        test.each([
            ["exactly full", 2047 * 8],
            ["partial byte does not fit", 2047 * 8 + 3],
            ["grown once", 2048 * 8],
            ["grown twice", 5000 * 8 + 5],
        ])("buffer growth: %s", (_, totalBits) => {
            const items: Item[] = [];
            for (let i = 0; i < totalBits; i++) {
                items.push([1, i % 3 === 0 ? 1 : 0]);
            }
            expect(encode(items).byteLength).toBe(1 + Math.ceil(totalBits / 8));
            expectRoundTrip(items);
        });

        test("mixed widths", () => {
            // fixed-seed LCG so failures are reproducible
            let seed = 12345;
            const next = () => {
                seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
                return seed >>> 1;
            };
            const items: Item[] = [];
            for (let i = 0; i < 5000; i++) {
                const count = 1 + (next() % 31);
                items.push([count, next() % 2 ** count]);
            }
            expectRoundTrip(items);
        });
    });
}
