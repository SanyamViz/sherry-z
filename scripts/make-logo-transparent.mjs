import sharp from 'sharp'
import { writeFileSync } from 'fs'

async function makeLogoTransparent() {
  const inputPath = 'public/logo.png'
  const outputPath = 'public/logo-transparent.png'

  // Read the original image
  const image = sharp(inputPath)
  const metadata = await image.metadata()
  console.log(`Original: ${metadata.width}x${metadata.height}`)

  // Get raw pixel data
  const { data, info } = await image
    .raw()
    .toBuffer({ resolveWithObject: true })

  const { width, height, channels } = info
  console.log(`Channels: ${channels}`)

  // Create new buffer for output (RGBA)
  const outputData = Buffer.alloc(width * height * 4)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * channels
      const outIdx = (y * width + x) * 4

      const r = data[idx]
      const g = data[idx + 1]
      const b = data[idx + 2]
      const a = channels === 4 ? data[idx + 3] : 255

      // Calculate luminance (perceived brightness)
      const luminance = 0.299 * r + 0.587 * g + 0.114 * b

      // For near-white pixels (high luminance), make transparent
      // alpha = clamp((255 - luminance) * 1.6, 0, 255)
      let newAlpha
      if (luminance > 200) {
        newAlpha = Math.max(0, Math.min(255, Math.round((255 - luminance) * 1.6)))
      } else {
        newAlpha = a
      }

      // Keep original RGB for non-white pixels
      outputData[outIdx] = r
      outputData[outIdx + 1] = g
      outputData[outIdx + 2] = b
      outputData[outIdx + 3] = newAlpha
    }
  }

  // Resize to 2x resolution (~400px high)
  const scale = 400 / height
  const newWidth = Math.round(width * scale)
  const newHeight = Math.round(height * scale)
  console.log(`Resizing to: ${newWidth}x${newHeight}`)

  await sharp(outputData, {
    raw: {
      width,
      height,
      channels: 4
    }
  })
    .resize(newWidth, newHeight, {
      kernel: sharp.kernel.lanczos3
    })
    .png()
    .toFile(outputPath)

  console.log(`Written to ${outputPath}`)
}

makeLogoTransparent().catch(console.error)