
export class RgbaArray {

    width: number;
    data: Uint32Array;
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
}
