/**
 * Project photo galleries, collected automatically from
 *
 *   src/assets/projects/<project-id>/*.jpg|jpeg|png|webp
 *
 * Drop photos into a project's folder and they appear in its gallery — no
 * code changes. Photos are sorted by file name (so 01.jpg, 02.jpg … control
 * the order); the first one is the cover. At build time each photo is
 * resized and converted to WebP in three sizes (originals stay untouched).
 */

export type GalleryPhoto = {
  /** ~2000px wide — full-screen gallery */
  full: string
  /** ~1200px wide — project card */
  card: string
  /** ~400px wide — gallery thumbnail strip */
  thumb: string
  /** Original file name, for alt text / debugging */
  name: string
}

// One glob per size (import.meta.glob needs the pattern written out literally
// each time). `withoutEnlargement` keeps small photos at their own size.
const full = import.meta.glob<string>('../assets/projects/*/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  import: 'default',
  query: '?w=2000&format=webp&quality=80&withoutEnlargement',
})
const card = import.meta.glob<string>('../assets/projects/*/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  import: 'default',
  query: '?w=1200&format=webp&quality=78&withoutEnlargement',
})
const thumb = import.meta.glob<string>('../assets/projects/*/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  import: 'default',
  query: '?w=400&format=webp&quality=70&withoutEnlargement',
})

/** Natural sort so "photo 2" comes before "photo 10". */
const byName = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })

function collect(): Record<string, GalleryPhoto[]> {
  const result: Record<string, GalleryPhoto[]> = {}

  for (const path of Object.keys(full).sort(byName)) {
    // path: ../assets/projects/<id>/<file>
    const [, , , id, name] = path.split('/')
    if (!id || !name) continue
    ;(result[id] ??= []).push({
      full: full[path],
      card: card[path] ?? full[path],
      thumb: thumb[path] ?? full[path],
      name,
    })
  }
  return result
}

/** Photos per project id, e.g. galleries.kyoto */
export const galleries = collect()
