/**
 * JavaScript-only benchmark to get baseline numbers
 * Run with: node benchmark-js-only.cjs
 */

const { performance } = require('perf_hooks')

// JavaScript XOR decoder
function jsXorBuffer(input, frameCount, bytesPerFrame) {
  const output = new Uint8Array(input.length)

  // Copy first frame
  for (let i = 0; i < bytesPerFrame; i++) {
    output[i] = input[i]
  }

  // XOR decode remaining frames
  for (let frame = 1; frame < frameCount; frame++) {
    const currOffset = frame * bytesPerFrame
    const prevOffset = (frame - 1) * bytesPerFrame

    for (let i = 0; i < bytesPerFrame; i++) {
      output[currOffset + i] = output[prevOffset + i] ^ input[currOffset + i]
    }
  }

  return output
}

// Generate test data
function generateTestData(frameCount, bytesPerFrame) {
  const totalBytes = frameCount * bytesPerFrame
  const data = new Uint8Array(totalBytes)

  // Generate pseudo-random data
  for (let i = 0; i < totalBytes; i++) {
    data[i] = (i * 137 + i % 256) & 0xFF
  }

  return data
}

// Run benchmark
function benchmark(fn, iterations = 10) {
  const times = []

  // Warmup
  for (let i = 0; i < 3; i++) {
    fn()
  }

  // Measure
  for (let i = 0; i < iterations; i++) {
    const start = performance.now()
    fn()
    const end = performance.now()
    times.push(end - start)
  }

  // Return median
  times.sort((a, b) => a - b)
  return times[Math.floor(times.length / 2)]
}

// Main
function runBenchmarks() {
  console.log('=== JavaScript XOR Decoder Benchmark ===\n')
  console.log('Running benchmarks (10 iterations each)...\n')

  const tests = [
    { name: 'Small (50×50)', frames: 100, bytesPerFrame: 50 * 50 * 3 },
    { name: 'Cherub (120×116)', frames: 56, bytesPerFrame: 120 * 116 * 3 },
    { name: 'Mona (80×122)', frames: 63, bytesPerFrame: 80 * 122 * 3 },
    { name: 'Supper (180×79)', frames: 80, bytesPerFrame: 180 * 79 * 3 },
    { name: 'Creation (180×101)', frames: 81, bytesPerFrame: 180 * 101 * 3 },
    { name: 'Posts (200×112)', frames: 100, bytesPerFrame: 200 * 112 * 3 },
  ]

  for (const test of tests) {
    const testData = generateTestData(test.frames, test.bytesPerFrame)
    const totalMB = (testData.length / 1024 / 1024).toFixed(2)

    console.log(`${test.name}`)
    console.log(`  Frames: ${test.frames}`)
    console.log(`  Bytes/frame: ${test.bytesPerFrame.toLocaleString()}`)
    console.log(`  Total size: ${totalMB} MB`)

    // Benchmark JavaScript
    const jsTime = benchmark(() => {
      jsXorBuffer(testData, test.frames, test.bytesPerFrame)
    })

    console.log(`  Time: ${jsTime.toFixed(2)} ms\n`)
  }

  console.log('=== Benchmark Complete ===')
  console.log('\nUse these numbers for the WASM article!')
}

runBenchmarks()
