import AppKit
import Foundation

// Convert the repository artwork at build time. No Finder or GUI session required.
let dir = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
let image = NSImage(byReferencingFile: "public/favicon.svg")
guard let image, image.isValid else { fatalError("Missing or unreadable app icon") }
for size in [16, 32, 128, 256, 512] {
    for factor in [1, 2] {
        let pixels = size * factor
        let bmp = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: pixels, pixelsHigh: pixels,
                                   bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true,
                                   isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
        let context = NSGraphicsContext(bitmapImageRep: bmp)!
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = context
        context.imageInterpolation = .high
        let rect = CGRect(x: 0, y: 0, width: pixels, height: pixels)
        let inset = CGFloat(pixels) * 0.075
        image.draw(in: rect.insetBy(dx: inset, dy: inset))
        NSGraphicsContext.restoreGraphicsState()
        let suffix = factor == 1 ? "" : "@2x"
        let name = "icon_\(size)x\(size)\(suffix).png"
        try bmp.representation(using: .png, properties: [:])!.write(to: dir.appendingPathComponent(name))
    }
}
