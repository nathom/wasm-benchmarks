# WASM Decoder Benchmarks

Standalone benchmark suite for measuring JavaScript vs WASM performance on XOR delta decoding for the [Seurat animation system](https://neiltthomas.com/animations).

## Background

This benchmarks the XOR delta decoder used in the Seurat animations. Read the full article: [How WASM Works: Compiling C++ for the Browser](https://neiltthomas.com/wasm)

XOR delta encoding compresses animation frames by XOR'ing each frame with the previous one. Identical pixels produce zeros, which compress well under gzip.

## Measured Results

Benchmarked on all Seurat animations (median of 10 runs, Node.js v22):

| Animation | Dimensions | Bytes/Frame | JS (orig) | JS (opt)  | WASM      | Orig/WASM | Opt/WASM |
|-----------|------------|-------------|-----------|-----------|-----------|-----------|----------|
| Small     | 50×50      | 7,500       |    1.00ms |    0.22ms |    0.20ms |    5.07x  |   1.13x  |
| Mona      | 80×122     | 29,280      |    2.46ms |    0.55ms |    0.33ms |    7.34x  |   1.63x  |
| Cherub    | 120×116    | 41,760      |    3.09ms |    0.66ms |    0.33ms |    9.32x  |   1.97x  |
| Supper    | 180×79     | 42,660      |    4.57ms |    1.02ms |    0.60ms |    7.57x  |   1.69x  |
| Creation  | 180×101    | 54,540      |    5.87ms |    1.32ms |    0.98ms |    6.00x  |   1.35x  |
| Posts     | 200×112    | 67,200      |    8.99ms |    1.98ms |    1.25ms |    7.20x  |   1.59x  |

The original JS processes 1 byte at a time. The optimized JS uses `Uint32Array` views to XOR 4 bytes per iteration, reducing the WASM advantage from ~5-9x down to ~1.1-2x.

## Setup

1. Install Emscripten:
```bash
brew install emscripten
```

2. Build the WASM module:
```bash
./build.sh
```

3. Run benchmarks:
```bash
# JavaScript only
node benchmark-js-only.cjs

# Full comparison (JS vs WASM)
node benchmark-wasm.cjs
```

## Files

- `decoder.cpp` - C++ XOR decoder with 64-bit vectorization
- `benchmark-js-only.cjs` - JavaScript-only benchmarks
- `benchmark-wasm.cjs` - Full JS vs WASM comparison
- `build.sh` - Emscripten build script
- `decoder.wasm` - Compiled WASM binary (8.3KB)
- `decoder.js` - Emscripten glue code (12KB)

## How It Works

The C++ decoder processes 8 bytes at a time using 64-bit integers:

```cpp
for (uint32_t i = 0; i < chunks; i++) {
    out64[i] = prev64[i] ^ curr64[i];  // 8 bytes per iteration
}
```

JavaScript can approach similar performance using `Uint32Array` views on the same buffer to XOR 4 bytes per iteration:

```js
const input32 = new Uint32Array(input.buffer, input.byteOffset, input.byteLength >>> 2)
const output32 = new Uint32Array(output.buffer, output.byteOffset, output.byteLength >>> 2)

for (let i = 0; i < wordsPerFrame; i++) {
    output32[currWord + i] = output32[prevWord + i] ^ input32[currWord + i]
}
```

## Requirements

- Node.js 16+
- Emscripten (for building WASM)

No other dependencies needed.

## Links

- [Article: How WASM Works](https://neiltthomas.com/wasm)
- [Seurat Animation System](https://neiltthomas.com/animations)
- [Portfolio](https://neiltthomas.com)
