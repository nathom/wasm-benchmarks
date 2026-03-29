# WASM Decoder Benchmarks

Standalone benchmark suite for measuring JavaScript vs WASM performance on XOR delta decoding for the [Seurat animation system](https://neiltthomas.com/animations).

## Background

This benchmarks the XOR delta decoder used in the Seurat animations. Read the full article: [How WASM Works: Compiling C++ for the Browser](https://neiltthomas.com/wasm)

XOR delta encoding compresses animation frames by XOR'ing each frame with the previous one. Identical pixels produce zeros, which compress well under gzip.

## Measured Results

Benchmarked on all Seurat animations (median of 10 runs, Node.js v22):

| Animation | Dimensions | Bytes/Frame | JS Time | WASM Time | Speedup |
|-----------|------------|-------------|---------|-----------|---------|
| Small     | 50×50      | 7,500       | 0.79ms  | 0.15ms    | 5.3x    |
| Mona      | 80×122     | 29,280      | 1.93ms  | 0.22ms    | 8.6x    |
| Cherub    | 120×116    | 41,760      | 2.46ms  | 0.25ms    | 9.9x    |
| Supper    | 180×79     | 42,660      | 3.53ms  | 0.39ms    | 9.1x    |
| Creation  | 180×101    | 54,540      | 4.56ms  | 0.65ms    | 7.1x    |
| Posts     | 200×112    | 67,200      | 7.10ms  | 0.90ms    | 7.9x    |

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

JavaScript can't reliably do this: even with typed arrays, the JIT can't guarantee alignment or eliminate bounds checks.

## Requirements

- Node.js 16+
- Emscripten (for building WASM)

No other dependencies needed.

## Links

- [Article: How WASM Works](https://neiltthomas.com/wasm)
- [Seurat Animation System](https://neiltthomas.com/animations)
- [Portfolio](https://neiltthomas.com)
