/**
 * Full benchmark with actual WASM measurements
 * Based on Emscripten docs: https://emscripten.org/docs/compiling/Modularized-Output.html
 */

const { performance } = require('perf_hooks')

// JavaScript XOR decoder (original byte-by-byte)
function jsXorBuffer(input, frameCount, bytesPerFrame) {
  const output = new Uint8Array(input.length)
  for (let i = 0; i < bytesPerFrame; i++) output[i] = input[i]
  for (let frame = 1; frame < frameCount; frame++) {
    const currOffset = frame * bytesPerFrame
    const prevOffset = (frame - 1) * bytesPerFrame
    for (let i = 0; i < bytesPerFrame; i++) {
      output[currOffset + i] = output[prevOffset + i] ^ input[currOffset + i]
    }
  }
  return output
}

// Optimized JavaScript XOR decoder (4 bytes at a time via Uint32Array)
function jsXorBufferOptimized(input, frameCount, bytesPerFrame) {
  const output = new Uint8Array(input.length)

  // Copy first frame using TypedArray.set
  output.set(input.subarray(0, bytesPerFrame))

  const wordsPerFrame = bytesPerFrame >>> 2
  const tailBytes = bytesPerFrame & 3

  if (wordsPerFrame > 0) {
    const input32 = new Uint32Array(input.buffer, input.byteOffset, input.byteLength >>> 2)
    const output32 = new Uint32Array(output.buffer, output.byteOffset, output.byteLength >>> 2)

    for (let frame = 1; frame < frameCount; frame++) {
      const currByte = frame * bytesPerFrame
      const prevByte = currByte - bytesPerFrame
      const currWord = currByte >>> 2
      const prevWord = prevByte >>> 2

      for (let i = 0; i < wordsPerFrame; i++) {
        output32[currWord + i] = output32[prevWord + i] ^ input32[currWord + i]
      }

      // Handle remaining bytes if bytesPerFrame is not a multiple of 4
      if (tailBytes > 0) {
        const tailStart = currByte + (wordsPerFrame << 2)
        const prevTailStart = prevByte + (wordsPerFrame << 2)
        for (let i = 0; i < tailBytes; i++) {
          output[tailStart + i] = output[prevTailStart + i] ^ input[tailStart + i]
        }
      }
    }
  } else {
    for (let frame = 1; frame < frameCount; frame++) {
      const currOffset = frame * bytesPerFrame
      const prevOffset = currOffset - bytesPerFrame
      for (let i = 0; i < bytesPerFrame; i++) {
        output[currOffset + i] = output[prevOffset + i] ^ input[currOffset + i]
      }
    }
  }

  return output
}

// WASM XOR decoder
function wasmXorBuffer(module, input, frameCount, bytesPerFrame) {
  const inputPtr = module._allocate(input.length)
  const outputPtr = module._allocate(input.length)
  try {
    module.HEAPU8.set(input, inputPtr)
    module._xorBuffer(inputPtr, outputPtr, frameCount, bytesPerFrame)
    const result = new Uint8Array(input.length)
    result.set(module.HEAPU8.subarray(outputPtr, outputPtr + input.length))
    return result
  } finally {
    module._deallocate(inputPtr)
    module._deallocate(outputPtr)
  }
}

function generateTestData(frameCount, bytesPerFrame) {
  const totalBytes = frameCount * bytesPerFrame
  const data = new Uint8Array(totalBytes)
  for (let i = 0; i < totalBytes; i++) {
    data[i] = (i * 137 + i % 256) & 0xFF
  }
  return data
}

function benchmark(fn, iterations = 10) {
  const times = []
  for (let i = 0; i < 3; i++) fn()
  for (let i = 0; i < iterations; i++) {
    const start = performance.now()
    fn()
    const end = performance.now()
    times.push(end - start)
  }
  times.sort((a, b) => a - b)
  return times[Math.floor(times.length / 2)]
}

async function runBenchmarks() {
  console.log('=== XOR Decoder Benchmark ===\n')

  // Load WASM module using factory pattern
  const factory = require('./decoder.js')
  const module = await factory()
  console.log('WASM module loaded ✓')
  console.log('Has HEAPU8:', !!module.HEAPU8)
  console.log('Has _xorBuffer:', typeof module._xorBuffer)
  console.log()

  const tests = [
    { name: 'Small', dims: '50×50', frames: 100, bytesPerFrame: 7500 },
    { name: 'Mona', dims: '80×122', frames: 63, bytesPerFrame: 29280 },
    { name: 'Cherub', dims: '120×116', frames: 56, bytesPerFrame: 41760 },
    { name: 'Supper', dims: '180×79', frames: 80, bytesPerFrame: 42660 },
    { name: 'Creation', dims: '180×101', frames: 81, bytesPerFrame: 54540 },
    { name: 'Posts', dims: '200×112', frames: 100, bytesPerFrame: 67200 },
  ]

  // Verify optimized JS produces same results as original
  console.log('Verifying optimized JS correctness...')
  const verifyData = generateTestData(10, 100)
  const origResult = jsXorBuffer(verifyData, 10, 100)
  const optResult = jsXorBufferOptimized(verifyData, 10, 100)
  for (let i = 0; i < origResult.length; i++) {
    if (origResult[i] !== optResult[i]) {
      console.error(`Mismatch at byte ${i}: ${origResult[i]} vs ${optResult[i]}`)
      process.exit(1)
    }
  }
  console.log('Correctness verified ✓\n')

  console.log('| Animation | Dimensions | Bytes/Frame | JS (orig) | JS (opt)  | WASM      | Orig/WASM | Opt/WASM |')
  console.log('|-----------|------------|-------------|-----------|-----------|-----------|-----------|----------|')

  for (const test of tests) {
    const testData = generateTestData(test.frames, test.bytesPerFrame)

    const jsTime = benchmark(() => jsXorBuffer(testData, test.frames, test.bytesPerFrame))
    const jsOptTime = benchmark(() => jsXorBufferOptimized(testData, test.frames, test.bytesPerFrame))
    const wasmTime = benchmark(() => wasmXorBuffer(module, testData, test.frames, test.bytesPerFrame))
    const origSpeedup = jsTime / wasmTime
    const optSpeedup = jsOptTime / wasmTime

    console.log(`| ${test.name.padEnd(9)} | ${test.dims.padEnd(10)} | ${test.bytesPerFrame.toLocaleString().padEnd(11)} | ${jsTime.toFixed(2).padStart(7)}ms | ${jsOptTime.toFixed(2).padStart(7)}ms | ${wasmTime.toFixed(2).padStart(7)}ms | ${origSpeedup.toFixed(2).padStart(7)}x  | ${optSpeedup.toFixed(2).padStart(6)}x  |`)
  }

  console.log('\n=== Complete ===')
}

runBenchmarks().catch(console.error)
