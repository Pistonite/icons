
export class RgbaArray {
    width: number;
    /** Each pixel is 0xAABBGGRR */
    public data: Uint32Array;
    constructor(width: number, data: Uint32Array) {
        this.width = width;
        this.data = data;
    }

    public get height(): number {
        return this.data.length / this.width;
    }

    public get(x: number, y: number): number {
        if (x < 0 || x>=this.width || y < 0 || y >=this.height) {
            return 0;
        }
        return this.data[y*this.width+x];
    }

    public set(x: number, y: number, rgba: number) {
        if (x < 0 || x>=this.width || y < 0 || y >=this.height) {
            return;
        }
        this.data[y*this.width+x] = rgba;
    }

    /**
     * Copy rect from src to dst (this). If data is this and
     * the src/dst overlap, then the updated dst pixel may
     * get applied again.
     */
    public drawData(
        data: RgbaArray, 
        srcX: number, 
        srcY: number, 
        dstX: number,
        dstY: number,
        width: number, height: number) {
        // clip the rect to the src and dst bounds
        if (srcX < 0) {
            dstX -= srcX;
            width += srcX;
            srcX = 0;
        }
        if (srcY < 0) {
            dstY -= srcY;
            height += srcY;
            srcY = 0;
        }
        if (dstX < 0) {
            srcX -= dstX;
            width += dstX;
            dstX = 0;
        }
        if (dstY < 0) {
            srcY -= dstY;
            height += dstY;
            dstY = 0;
        }
        width = Math.min(width, data.width - srcX, this.width - dstX);
        height = Math.min(height, data.height - srcY, this.height - dstY);
        if (width <= 0 || height <= 0) {
            return;
        }
        const src = data.data;
        const dst = this.data;
        for (let row = 0; row < height; row++) {
            const srcStart = (srcY + row) * data.width + srcX;
            dst.set(src.subarray(srcStart, srcStart + width), (dstY + row) * this.width + dstX);
        }
    }
}

if (import.meta.vitest) {
    const { describe, it, expect } = import.meta.vitest;
    // w x h image with pixel value = y * 100 + x + 1
    const make = (w: number, h: number) =>
        new RgbaArray(w, Uint32Array.from({ length: w * h }, (_, i) => Math.floor(i / w) * 100 + (i % w) + 1));
    const rows = (a: RgbaArray) =>
        Array.from({ length: a.height }, (_, y) => Array.from(a.data.subarray(y * a.width, (y + 1) * a.width)));

    describe("RgbaArray.drawData", () => {
        it("copies a rect", () => {
            const dst = new RgbaArray(4, new Uint32Array(12));
            dst.drawData(make(3, 3), 1, 1, 2, 0, 2, 2);
            expect(rows(dst)).toEqual([
                [0, 0, 102, 103],
                [0, 0, 202, 203],
                [0, 0, 0, 0],
            ]);
        });
        it("clips to the dst bounds", () => {
            const dst = new RgbaArray(3, new Uint32Array(9));
            dst.drawData(make(3, 3), 0, 0, 2, -1, 3, 3);
            expect(rows(dst)).toEqual([
                [0, 0, 101],
                [0, 0, 201],
                [0, 0, 0],
            ]);
        });
        it("clips to the src bounds", () => {
            const dst = new RgbaArray(3, new Uint32Array(9));
            dst.drawData(make(2, 2), -1, 1, 0, 0, 3, 3);
            expect(rows(dst)).toEqual([
                [0, 101, 102],
                [0, 0, 0],
                [0, 0, 0],
            ]);
        });
        it("does nothing when the rect is out of bounds or empty", () => {
            const dst = new RgbaArray(2, new Uint32Array(4));
            dst.drawData(make(2, 2), 0, 0, 2, 0, 2, 2);
            dst.drawData(make(2, 2), 0, 0, 0, 0, 0, 2);
            dst.drawData(make(2, 2), 5, 5, 0, 0, 2, 2);
            expect(Array.from(dst.data)).toEqual([0, 0, 0, 0]);
        });
        it("copies within itself", () => {
            const a = make(3, 1);
            a.drawData(a, 0, 0, 1, 0, 2, 1);
            expect(rows(a)).toEqual([[1, 1, 2]]);
        });
    });
}
