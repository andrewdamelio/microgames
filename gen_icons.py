#!/usr/bin/env python3
"""Generate MICROBLOCKIES icons using only Python stdlib."""
import struct, zlib, os

# 16x16 pattern — pink bg, yellow M, cyan accents
# 1=pink #ff2e9a, 2=yellow #ffd400, 3=dark outline #200040, 4=cyan #00ffe0
PATTERN = [
    "3333333333333333",
    "3111111111111113",
    "3122211112122213",
    "3122211112122213",
    "3122112221112213",
    "3122112221112213",
    "3122112221112213",
    "3122114441112213",
    "3122111111112213",
    "3122111111112213",
    "3122111111112213",
    "3122111111112213",
    "3122111111112213",
    "3122111111112213",
    "3111111111111113",
    "3333333333333333",
]

PALETTE = {
    '1': (255, 46, 154, 255),
    '2': (255, 212, 0, 255),
    '3': (32, 0, 64, 255),
    '4': (0, 255, 224, 255),
}

def make_chunk(chunk_type, data):
    return (struct.pack('>I', len(data)) + chunk_type + data
            + struct.pack('>I', zlib.crc32(chunk_type + data) & 0xffffffff))

def write_png(path, width, height, rgba_rows):
    """rgba_rows: list of bytes, one per row, each width*4 bytes."""
    signature = b'\x89PNG\r\n\x1a\n'
    ihdr = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    raw = b''.join(b'\x00' + row for row in rgba_rows)
    idat = zlib.compress(raw, 9)
    with open(path, 'wb') as f:
        f.write(signature)
        f.write(make_chunk(b'IHDR', ihdr))
        f.write(make_chunk(b'IDAT', idat))
        f.write(make_chunk(b'IEND', b''))

def scale_pattern(size):
    """Scale 16x16 pattern to size x size, return list of row bytes."""
    rows = []
    step = size / 16
    for y in range(size):
        sy = min(15, int(y / step))
        row = bytearray()
        for x in range(size):
            sx = min(15, int(x / step))
            ch = PATTERN[sy][sx]
            r, g, b, a = PALETTE[ch]
            row += bytes([r, g, b, a])
        rows.append(bytes(row))
    return rows

def main():
    out_dir = os.path.dirname(os.path.abspath(__file__))
    for size, name in [
        (16,  'favicon-16.png'),
        (32,  'favicon-32.png'),
        (180, 'apple-touch-icon.png'),
        (192, 'icon-192.png'),
        (512, 'icon-512.png'),
    ]:
        path = os.path.join(out_dir, name)
        rows = scale_pattern(size)
        write_png(path, size, size, rows)
        print(f'wrote {path} ({size}x{size})')

if __name__ == '__main__':
    main()
