/**
 * Standalone XOR Delta Decoder for benchmarking
 */

#include <emscripten/emscripten.h>
#include <cstdint>
#include <cstring>

extern "C" {

EMSCRIPTEN_KEEPALIVE
void xorBuffer(
    const uint8_t* input,
    uint8_t* output,
    uint32_t frameCount,
    uint32_t bytesPerFrame
) {
    // Copy first frame as-is
    memcpy(output, input, bytesPerFrame);

    // XOR decode remaining frames
    for (uint32_t frame = 1; frame < frameCount; frame++) {
        const uint32_t currOffset = frame * bytesPerFrame;
        const uint32_t prevOffset = (frame - 1) * bytesPerFrame;

        // Process 8 bytes at a time (vectorized)
        const uint32_t chunks = bytesPerFrame / 8;
        const uint64_t* prev64 = reinterpret_cast<const uint64_t*>(output + prevOffset);
        const uint64_t* curr64 = reinterpret_cast<const uint64_t*>(input + currOffset);
        uint64_t* out64 = reinterpret_cast<uint64_t*>(output + currOffset);

        for (uint32_t i = 0; i < chunks; i++) {
            out64[i] = prev64[i] ^ curr64[i];
        }

        // Handle remaining bytes
        const uint32_t remainder = bytesPerFrame % 8;
        const uint32_t offset = chunks * 8;
        for (uint32_t i = 0; i < remainder; i++) {
            output[currOffset + offset + i] =
                output[prevOffset + offset + i] ^ input[currOffset + offset + i];
        }
    }
}

EMSCRIPTEN_KEEPALIVE
uint8_t* allocate(uint32_t size) {
    return new uint8_t[size];
}

EMSCRIPTEN_KEEPALIVE
void deallocate(uint8_t* ptr) {
    delete[] ptr;
}

} // extern "C"
