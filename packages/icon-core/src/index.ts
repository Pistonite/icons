import fs from "node:fs";
import { decode } from "fast-png";

const originalBuf = fs.readFileSync("../../img/icons/shrine/shrine.png");
console.log("Original Size: " + originalBuf.length);

// error if decode error
const decoded = decode(originalBuf);
// error if width/height > SIZE
console.log(decoded.width);
console.log(decoded.height);

if (decoded.depth !== 8 && decoded.depth !== 16) {
    throw new Error("invalid depth");
}
