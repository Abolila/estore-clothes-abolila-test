/**
 * Runs local receiving vision on a real clothing photo.
 * Run: pnpm exec tsx scripts/receiving-vision-smoke.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { inspectLocalVisionFiles, proposeFromGoodsPhoto } from '../src/lib/receiving-vision'

async function main() {
  const files = inspectLocalVisionFiles()
  console.log('local vision files', files)
  const photo = resolve('public/images/lookbook/real/flat-lay.jpg')
  const buffer = readFileSync(photo)
  const result = await proposeFromGoodsPhoto(buffer)
  console.log(JSON.stringify(result, null, 2))
  if (!files.u2net && !files.clipText) {
    if (result.proposedQty != null || result.proposedType != null) {
      throw new Error('invented proposal while models missing')
    }
    console.log('receiving-vision-smoke: honest offline (models missing)')
    return
  }
  if (files.clipText && files.clipVision && files.clipTokenizer && !result.proposedType) {
    throw new Error('CLIP type model present but no type returned')
  }
  if (files.u2net && result.proposedQty == null) {
    throw new Error('U2Net present but no quantity returned')
  }
  console.log('receiving-vision-smoke: real model ran')
}

main().catch((err) => {
  console.error('receiving-vision-smoke FAIL', err)
  process.exit(1)
})
