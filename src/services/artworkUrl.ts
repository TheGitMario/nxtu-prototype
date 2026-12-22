import releaseManifest from '../../public/full-release/manifest.json'
import { publicAssetUrl } from './publicAssetUrl'

const files = new Map(releaseManifest.images.map(asset => [asset.file.slice(0, asset.file.lastIndexOf('.')), asset.web_files.find(file => file.endsWith('.webp')) ?? asset.web_files[0]]))

/** A loadable address for gallery artwork, which may be a manifest name, a bundled /art/ path or an uploaded photo. */
export function artworkUrl(value: string): string {
  const file = files.get(value)
  return file ? `${import.meta.env.BASE_URL}full-release/${file}` : publicAssetUrl(value)
}
