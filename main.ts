import fs from 'node:fs';

function pushTop(top, word, count) {
    let i = top.length;
    if (i === 10) {
        const last = top[9];
        if (count < last[1] || (count === last[1] && word >= last[0])) {
            return;
        }
    }
    while (i > 0) {
        const prev = top[i - 1];
        if (count > prev[1] || (count === prev[1] && word < prev[0])) {
            top[i] = prev;
            i--;
        } else {
            break;
        }
    }
    top[i] = [word, count];
    if (top.length > 10) {
        top.length = 10;
    }
}

function solve(buf) {
    let size = buf.length > 327680 ? 32768 : 16384;
    const maxCap = 262144;
    while (size < maxCap && size * 10 < buf.length) {
        size *= 2;
    }

    let starts = new Int32Array(size);
    let ends = new Int32Array(size);
    let counts = new Int32Array(size);
    let slots = new Int32Array(size);
    let mask = size - 1;
    let distinct = 0;
    let nslots = 0;

    const n = buf.length;
    let i = 0;

    while (i < n) {
        let c = buf[i];
        if (c < 97 || c > 122) {
            i++;
            continue;
        }

        const st = i;
        let h = 0;
        do {
            h = ((h * 131 + c) | 0);
            i++;
            c = i < n ? buf[i] : 32;
        } while (c >= 97 && c <= 122);

        const len = i - st;
        let idx = (h ^ (h >>> 13)) & mask;

        while (true) {
            const cnt = counts[idx];
            if (cnt === 0) {
                starts[idx] = st;
                ends[idx] = i;
                counts[idx] = 1;
                distinct++;
                slots[nslots++] = idx;

                if (distinct * 4 > size * 3 && size < 1048576) {
                    const oldStarts = starts;
                    const oldEnds = ends;
                    const oldCounts = counts;
                    const oldSlots = slots;
                    const oldNslots = nslots;

                    size *= 2;
                    mask = size - 1;
                    starts = new Int32Array(size);
                    ends = new Int32Array(size);
                    counts = new Int32Array(size);
                    slots = new Int32Array(size);
                    nslots = 0;

                    for (let s = 0; s < oldNslots; s++) {
                        const oidx = oldSlots[s];
                        const ost = oldStarts[oidx];
                        const oen = oldEnds[oidx];
                        const oco = oldCounts[oidx];

                        let oh = 0;
                        for (let k = ost; k < oen; k++) {
                            oh = ((oh * 131 + buf[k]) | 0);
                        }

                        let nidx = (oh ^ (oh >>> 13)) & mask;
                        while (counts[nidx] !== 0) {
                            nidx = (nidx + 1) & mask;
                        }
                        starts[nidx] = ost;
                        ends[nidx] = oen;
                        counts[nidx] = oco;
                        slots[nslots++] = nidx;
                    }
                }
                break;
            }

            const es = starts[idx];
            if ((ends[idx] - es) === len && buf[es] === buf[st]) {
                let match = true;
                for (let k = 1; k < len; k++) {
                    if (buf[es + k] !== buf[st + k]) {
                        match = false;
                        break;
                    }
                }
                if (match) {
                    counts[idx]++;
                    break;
                }
            }

            idx = (idx + 1) & mask;
        }
    }

    const top = [];
    for (let s = 0; s < nslots; s++) {
        const idx = slots[s];
        const c = counts[idx];
        if (top.length < 10 || c >= top[top.length - 1][1]) {
            const word = buf.toString('latin1', starts[idx], ends[idx]);
            pushTop(top, word, c);
        }
    }

    if (top.length === 0) {
        return '';
    }

    let out = '';
    for (let i = 0; i < top.length; i++) {
        out += top[i][0] + ' ' + top[i][1] + '\n';
    }
    return out;
}

function main() {
    const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
    const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

    try {
        const files = fs.readdirNames ? fs.readdirSync(inputDir) : fs.readdirSync(inputDir);
        const inFile = files.find(f => f.endsWith('.in'));
        if (inFile) {
            const inPath = inputDir + '/' + inFile;
            const buf = fs.readFileSync(inPath);
            const result = solve(buf);
            fs.mkdirSync(outputDir, { recursive: true });
            const outPath = outputDir + '/' + inFile.slice(0, -3) + '.out';
            fs.writeFileSync(outPath, result);
            return;
        }
    } catch (_e) {
        // Fall through to stdio
    }

    const buf = fs.readFileSync(0);
    const result = solve(buf);
    fs.writeFileSync(1, result);
}

main();
