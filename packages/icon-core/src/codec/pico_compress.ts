import { type PistconResult, ICON_SIZE } from "#defs";

import { BitReadStream, BitWriteStream } from "./stream.ts";
import { type Pico, PICO_BITS, PICO_MAX, Picos } from "./pico_defs.ts";

/** Compress an array of one pico character per byte to compressed pico bytes */
export const picoCompress = (picos: Uint8Array): PistconResult<Uint8Array> => {
    // max pico length is 1 color pico per pixel, with no control codes.
    // the encode function should ensure this.
    if (picos.length > ICON_SIZE * ICON_SIZE) {
        return { err: "pico_too_large" };
    }

    // === huffman coding tree construction

    const freqs = new Uint32Array(PICO_MAX + 1);
    for (let i = 0; i < picos.length; i++) {
        if (picos[i] > PICO_MAX) {
            return { err: "pico_bad_data" };
        }
        freqs[picos[i]] += 1;
    }
    const nodes: { freq: number; tree: Pico | InternalNode }[] = [];
    for (let i = 0; i < freqs.length; i++) {
        if (freqs[i]) {
            nodes.push({ freq: freqs[i], tree: i as Pico });
        }
    }
    const numLeaves = nodes.length;
    nodes.sort((a, b) => a.freq - b.freq);

    if (numLeaves === 0) {
        // the input is empty
        return { val: new Uint8Array() };
    }
    if (numLeaves === 1) {
        // the input only contains 1 pico
        const stream = new BitWriteStream();
        // write [0 (special case), the pico, the length)]
        stream.writeBits(0b10); // 1: 0b10
        stream.writeBits((1 << PICO_BITS) + (nodes[0].tree as number)); // 5: 0b1xxxxx
        // 26 bits is enough for max size = 4096, makes full 3 bytes
        stream.writeBits((1 << 26) + picos.length);
        return { val: stream.done() };
    }

    let nextLeafIdx = 0;
    let nextNodeIdx = numLeaves;

    // this helper makes it more readable and encoding performance isn't
    // that important (compared to decoding)
    const takeLowestIdx = (): number => {
        if (nextLeafIdx < numLeaves) {
            // there are more leaves:
            // - there is no nodes currently, or
            // - the next leaf has lower freq
            if (nextNodeIdx >= nodes.length || nodes[nextLeafIdx].freq <= nodes[nextNodeIdx].freq) {
                // take leaf
                return nextLeafIdx++;
            }
        }
        return nextNodeIdx++;
    };

    // the number of internal nodes always equals the number of times
    // need to combine all leaves, which is numLeaves-1
    for (let i = 1; i < numLeaves; i++) {
        const a = takeLowestIdx();
        const b = takeLowestIdx();
        nodes.push({
            freq: nodes[a].freq + nodes[b].freq,
            tree: {
                left: nodes[a].tree,
                right: nodes[b].tree,
            },
        });
    }

    // === huffman coding tree encoding

    const { tree } = nodes[nodes.length - 1];
    const stream = new BitWriteStream();
    const codes = new Uint32Array(PICO_MAX + 1);
    // [1 (general case), tree, data]
    stream.writeBits(0b11); // general case
    const encodeTree = (curr: Pico | InternalNode, code: number, codeBitLen: number) => {
        if (typeof curr === "number") {
            stream.writeBits((1 << (PICO_BITS + 1)) + 1 + (curr << 1));
            // store the codes with the highest bit marker
            codes[curr] = (1 << codeBitLen) + code;
            return;
        }
        stream.writeBits(0b10);
        encodeTree(curr.left, code, codeBitLen + 1);
        encodeTree(curr.right, (1 << codeBitLen) + code, codeBitLen + 1);
    };
    encodeTree(tree, 0, 0);

    for (let i = 0; i < picos.length; i++) {
        stream.writeBits(codes[picos[i]]);
    }

    return { val: stream.done() };
};
interface InternalNode {
    left: Pico | InternalNode;
    right: Pico | InternalNode;
}

const MAX_DECODE_TABLE_BITS = 10;
// note: limit decode table, for sane icons it should
// be very similar perf to bigger tables

/** Decompress data into Pico[] */
export const picoDecompress = (rawBytes: Uint8Array): PistconResult<Uint8Array> => {
    const stream = new BitReadStream(rawBytes);
    let remaining = stream.bitLength();
    if (remaining === 0) {
        return { val: new Uint8Array() };
    }
    remaining--;
    // first byte: marker for huffman or special case with only 1 pico
    if (!stream.readBits(1)) {
        // special case
        if (remaining < 31) {
            return { err: "pico_bad_data" };
        }
        const pico = stream.readBits(PICO_BITS);
        const length = stream.readBits(26);
        // max pico length is 1 color pico per pixel, with no control codes.
        // the encode function should ensure this.
        if (length > ICON_SIZE * ICON_SIZE) {
            return { err: "pico_too_large" };
        }
        return { val: new Uint8Array(length).fill(pico) };
    }

    // read the encoded tree, then read the data
    // the tree is a flat array of [left, right][].
    // the value is either:
    // - Another node (always non-negative), node * 2 and node *2 +1 are the left/right children
    // - A leaf node, which is bitwise negated pico
    const tree = new Int8Array(PICO_MAX * 2);
    let numNodes = 0; // avoid tree that is too large
    let maxCodeBits = 0;
    // recursively read the tree, return the allocated node index
    const readTree = (depth: number): number | undefined => {
        remaining--;
        if (remaining < 0) {
            return undefined;
        }
        if (stream.readBits(1)) {
            remaining -= PICO_BITS;
            maxCodeBits = Math.max(maxCodeBits, depth);
            return remaining < 0 ? undefined : ~stream.readBits(PICO_BITS);
        }
        if (numNodes === PICO_MAX) {
            return undefined;
        }
        const node = numNodes++;
        const left = readTree(depth + 1);
        const right = left === undefined ? undefined : readTree(depth + 1);
        if (left === undefined || right === undefined) {
            return undefined;
        }
        tree[node * 2] = left;
        tree[node * 2 + 1] = right;
        return node;
    };
    if (readTree(0) !== 0) {
        // root must be 0 since it's the first one allocated,
        // if it's undefined (bad data) or negative (leaf), it's bad data
        return { err: "pico_bad_data" };
    }
    const tableBits = Math.min(maxCodeBits, MAX_DECODE_TABLE_BITS);
    const table = createDecodeTable(tree, tableBits);

    // read and decode the data
    const out = new Uint8Array(ICON_SIZE * ICON_SIZE);
    let length = 0; // length read into out array
    let buffer = 0; // bit buffer, fill to become an index for table
    let bufferBits = 0; // how many bits in bufferBits, max tableBits
    // note: keeping max tableBits makes the perf 1us worse, since there needs to be more
    // readBits calls. However it makes the code easier to reason
    while (remaining > 0 || bufferBits > 0) {
        if (length >= out.length) {
            return { err: "pico_too_large" };
        }
        if (remaining > 0) {
            const nextReadBits = Math.min(remaining, tableBits - bufferBits);
            buffer |= stream.readBits(nextReadBits) << bufferBits;
            remaining -= nextReadBits; // always within bounds
            bufferBits += nextReadBits;
        }
        const entry = table[buffer];
        let pico: number;
        if (entry >= 0) {
            pico = entry & ((1 << PICO_BITS) - 1);
            const codeBits = entry >>> PICO_BITS;
            // consume bits from buffer
            buffer >>>= codeBits;
            bufferBits -= codeBits;
            // stream cut-off mid-code
            if (bufferBits < 0) {
                return { err: "pico_bad_data" };
            }
        } else {
            let nodeValue = ~entry;
            buffer = 0;
            bufferBits = 0;
            while (nodeValue >= 0) {
                // read until ~pico
                if (remaining === 0) {
                    return { err: "pico_bad_data" };
                }
                remaining--;
                nodeValue = tree[nodeValue * 2 + stream.readBits(1)];
            }
            pico = ~nodeValue;
        }
        out[length++] = pico;
    }

    return { val: out.subarray(0, length) };
};

// The huffman decode table stores all possibility for the next X bits (X is the number
// of bits the table holds). The next x bits form the index of the table (little endian):
//
// The value is either:
// - (Y << 5) | pico: read pico, consumes Y bits
// - ~node: the code is longer than the bits the table can hold, continue from the node
//   iteratively
const createDecodeTable = (tree: Int8Array, tableBits: number): Int16Array => {
    const table = new Int16Array(1 << tableBits);
    fillDecodeTableRecur(
        tree,
        table,
        tableBits,
        0 /* root must be 0 */,
        0 /* empty code */,
        0 /* bit length of code */,
    );
    return table;
};
const fillDecodeTableRecur = (
    // tree to create the table from
    tree: Int8Array,
    // output table
    table: Int16Array,
    // bit depth of the table
    tableBits: number,
    // value of the node being filled, element of the tree array
    nodeValue: number,
    // the code at the current node
    code: number,
    // bit length of code
    depth: number,
) => {
    if (nodeValue < 0) {
        // node is ~pico, entry is (length << 5) | pico
        const entry = (depth << PICO_BITS) | ~nodeValue;
        // the bits after the code can be anything (code is the lower bits)
        for (let i = code; i < table.length; i += 1 << depth) {
            table[i] = entry;
        }
        return;
    }
    if (depth === tableBits) {
        table[code] = ~nodeValue;
        return;
    }

    fillDecodeTableRecur(tree, table, tableBits, tree[nodeValue * 2], code, depth + 1);
    fillDecodeTableRecur(
        tree,
        table,
        tableBits,
        tree[nodeValue * 2 + 1],
        code | (1 << depth),
        depth + 1,
    );
};

if (import.meta.vitest) {
    const { describe, test, expect } = import.meta.vitest;

    const MAX_PICOS = ICON_SIZE * ICON_SIZE;

    /** Make a stream from "0"s and "1"s in stream order. Spaces are ignored */
    const streamOf = (bits: string): Uint8Array => {
        const writer = new BitWriteStream();
        for (const bit of bits.replaceAll(" ", "")) {
            writer.writeBits(bit === "1" ? 0b11 : 0b10);
        }
        return writer.done();
    };

    /** Bits of a number in stream order (lowest bit first) */
    const bitsOf = (value: number, count: number): string => {
        return Array.from({ length: count }, (_, i) => (value >>> i) & 1).join("");
    };

    /** Bits of a leaf in the encoded tree */
    const leafOf = (pico: number): string => `1${bitsOf(pico, PICO_BITS)}`;

    /** Remove bits from the end of the stream */
    const cutBits = (stream: Uint8Array, count: number): Uint8Array => {
        const bitLength = new BitReadStream(stream).bitLength() - count;
        const dataBytes = Math.ceil(bitLength / 8);
        const out = stream.slice(0, 1 + dataBytes);
        out[0] = bitLength - (dataBytes - 1) * 8;
        return out;
    };

    /** Deterministic random integers in [0, max) */
    const createRandom = (seed: number) => {
        let state = seed;
        return (max: number): number => {
            state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
            return Math.floor((state / 2 ** 32) * max);
        };
    };

    /** Fibonacci frequencies make the longest codes: 16 picos have codes up to 15 bits */
    const createLongCodePicos = (): Uint8Array => {
        const picos: number[] = [];
        let count = 1;
        let nextCount = 1;
        for (let pico = 0; pico < 16; pico++) {
            for (let i = 0; i < count; i++) {
                picos.push(pico);
            }
            [count, nextCount] = [nextCount, count + nextCount];
        }
        const random = createRandom(1);
        for (let i = picos.length - 1; i > 0; i--) {
            const j = random(i + 1);
            [picos[i], picos[j]] = [picos[j], picos[i]];
        }
        return Uint8Array.from(picos);
    };

    const compress = (picos: Uint8Array): Uint8Array => {
        const { val, err } = picoCompress(picos);
        expect(err).toBeUndefined();
        return val as Uint8Array;
    };

    const expectRoundTrip = (picos: Uint8Array) => {
        expect(picoDecompress(compress(picos))).toEqual({ val: picos });
    };

    describe("pico stream format", () => {
        test("one distinct pico is stored with its count", () => {
            expect(compress(new Uint8Array(5).fill(3))).toEqual(
                streamOf(`0 ${bitsOf(3, PICO_BITS)} ${bitsOf(5, 26)}`),
            );
        });

        test("general case is the tree, then the codes", () => {
            expect(compress(Uint8Array.of(1, 2, 2))).toEqual(
                streamOf(`1 0 ${leafOf(1)} ${leafOf(2)} 0 1 1`),
            );
        });
    });

    describe("pico stream round trip", () => {
        test("empty", () => {
            expectRoundTrip(new Uint8Array());
        });

        test("solid icon is only one pico", () => {
            for (let pico = 0; pico <= PICO_MAX; pico++) {
                expectRoundTrip(Uint8Array.of(pico));
            }
        });

        test.each([2, 100, MAX_PICOS])("same pico %i times", (length) => {
            expectRoundTrip(new Uint8Array(length).fill(Picos.ControlDiv4Four));
        });

        test("control codes", () => {
            expectRoundTrip(
                Uint8Array.of(
                    Picos.ControlDiv4Four,
                    Picos.Transparent,
                    Picos.ControlMirrorVertical,
                    Picos.FillFrame,
                    Picos.ControlDiv4Two_0110,
                    Picos.FillFrame,
                    Picos.OutlineFrame,
                    Picos.FillIconPrimary,
                ),
            );
        });

        test("raw color map with one color per pixel", () => {
            const random = createRandom(2);
            expectRoundTrip(
                Uint8Array.from({ length: MAX_PICOS }, () => random(Picos.OutlineModifier + 1)),
            );
        });

        test("every alphabet size with various lengths", () => {
            const random = createRandom(3);
            for (let size = 2; size <= PICO_MAX + 1; size++) {
                for (let i = 0; i < 20; i++) {
                    const length = 2 + random(300);
                    expectRoundTrip(Uint8Array.from({ length }, () => random(size)));
                }
            }
        });

        test("codes longer than the decode table", () => {
            expectRoundTrip(createLongCodePicos());
        });
    });

    describe("picoCompress errors", () => {
        test("too many picos", () => {
            expect(picoCompress(new Uint8Array(MAX_PICOS + 1))).toEqual({ err: "pico_too_large" });
        });

        test("value is not a pico", () => {
            expect(picoCompress(Uint8Array.of(0, PICO_MAX + 1))).toEqual({ err: "pico_bad_data" });
        });
    });

    describe("picoDecompress", () => {
        // 32 leaves in a chain, so the deepest 2 leaves have 31 bit codes
        test.each(["0", "1"])("longest possible codes, deeper on the %s side", (deep) => {
            const shallow = deep === "0" ? "1" : "0";
            let tree = leafOf(0);
            for (let pico = 1; pico <= PICO_MAX; pico++) {
                tree = deep === "0" ? `0${tree}${leafOf(pico)}` : `0${leafOf(pico)}${tree}`;
            }
            let data = deep.repeat(PICO_MAX);
            for (let pico = 1; pico <= PICO_MAX; pico++) {
                data += deep.repeat(PICO_MAX - pico) + shallow;
            }
            expect(picoDecompress(streamOf(`1 ${tree} ${data}`))).toEqual({
                val: Uint8Array.from({ length: PICO_MAX + 1 }, (_, i) => i),
            });
        });

        test("too many picos", () => {
            const single = `0 ${bitsOf(1, PICO_BITS)}`;
            expect(picoDecompress(streamOf(`${single} ${bitsOf(MAX_PICOS + 1, 26)}`))).toEqual({
                err: "pico_too_large",
            });

            const tree = `1 0 ${leafOf(1)} ${leafOf(2)}`;
            expect(picoDecompress(streamOf(tree + "0".repeat(MAX_PICOS)))).toEqual({
                val: new Uint8Array(MAX_PICOS).fill(1),
            });
            expect(picoDecompress(streamOf(tree + "0".repeat(MAX_PICOS + 1)))).toEqual({
                err: "pico_too_large",
            });
        });

        test.each([
            ["one pico with incomplete count", `0 ${bitsOf(1, PICO_BITS)} ${bitsOf(1, 25)}`],
            ["no tree", "1"],
            ["root is a leaf", `1 ${leafOf(1)} 0`],
            ["tree is missing a child", `1 0 ${leafOf(1)}`],
            ["tree ends inside a leaf", `1 0 ${leafOf(1)} 1 010`],
            ["tree has too many nodes", `1 ${"0".repeat(PICO_MAX + 1)} ${leafOf(1).repeat(33)}`],
            ["ends inside a code", `1 0 ${leafOf(0)} 0 ${leafOf(1)} ${leafOf(2)} 0 1`],
        ])("bad data: %s", (_, bits) => {
            expect(picoDecompress(streamOf(bits))).toEqual({ err: "pico_bad_data" });
        });

        test("cut-off stream is an error, or ends between 2 codes", () => {
            const picos = createLongCodePicos();
            const stream = compress(picos);
            const bitLength = new BitReadStream(stream).bitLength();
            const lengths = new Set<number>();
            for (let count = 1; count < bitLength; count++) {
                const { val, err } = picoDecompress(cutBits(stream, count));
                if (val) {
                    // each length is only possible with 1 cut position
                    expect(lengths).not.toContain(val.length);
                    lengths.add(val.length);
                    expect(val).toEqual(picos.subarray(0, val.length));
                } else {
                    expect(err).toBe("pico_bad_data");
                }
            }
            // every length from 0 to 1 less than the full length
            expect(lengths.size).toBe(picos.length);
        });

        test("random bytes don't throw", () => {
            const random = createRandom(4);
            for (let i = 0; i < 2000; i++) {
                const bytes = Uint8Array.from({ length: random(80) }, () => random(256));
                if (bytes.length > 0) {
                    bytes[0] = 1 + random(8);
                }
                expect(() => picoDecompress(bytes)).not.toThrow();
            }
        });
    });
}
