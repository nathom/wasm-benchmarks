#!/bin/bash
set -e

echo "Building WASM decoder for benchmarking..."

emcc decoder.cpp \
    -O3 \
    -ffast-math \
    -flto \
    -s WASM=1 \
    -s EXPORTED_RUNTIME_METHODS='["ccall","cwrap"]' \
    -s EXPORTED_FUNCTIONS='["_xorBuffer","_allocate","_deallocate"]' \
    -s ALLOW_MEMORY_GROWTH=1 \
    -s MODULARIZE=1 \
    -s EXPORT_NAME='createDecoderModule' \
    -s ENVIRONMENT='node' \
    -s SINGLE_FILE=0 \
    -o decoder.js

echo "Build complete!"
echo "  decoder.js   (glue code)"
echo "  decoder.wasm (binary)"
