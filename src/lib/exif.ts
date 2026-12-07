// Reads the location and time a photo was taken from its EXIF block, on the
// device. Nothing is uploaded. JPEG only: HEIC and photos re-shared through
// chat apps usually arrive without GPS, and the caller falls back to the
// device position or a typed ward.

export interface PhotoMeta {
  kind: "jpeg" | "other";
  hasExif: boolean;
  lat?: number;
  lon?: number;
  /** as written by the camera, local time, "YYYY-MM-DD HH:MM" */
  takenAt?: string;
}

export async function readPhotoMeta(file: File): Promise<PhotoMeta> {
  const buf = await file.slice(0, 512 * 1024).arrayBuffer();
  const v = new DataView(buf);
  if (v.byteLength < 4 || v.getUint16(0) !== 0xffd8) return { kind: "other", hasExif: false };
  let off = 2;
  try {
    while (off + 10 < v.byteLength) {
      const marker = v.getUint16(off);
      if ((marker & 0xff00) !== 0xff00) break;
      const len = v.getUint16(off + 2);
      // APP1 "Exif\0\0"
      if (marker === 0xffe1 && v.getUint32(off + 4) === 0x45786966) return { kind: "jpeg", ...parseTiff(v, off + 10) };
      if (marker === 0xffda) break; // start of image data: no EXIF before it
      off += 2 + len;
    }
  } catch {
    /* malformed block: treat as no metadata */
  }
  return { kind: "jpeg", hasExif: false };
}

type Entry = { type: number; count: number; at: number };

function parseTiff(v: DataView, t: number): Omit<PhotoMeta, "kind"> {
  const le = v.getUint16(t) === 0x4949;
  const u16 = (o: number) => v.getUint16(t + o, le);
  const u32 = (o: number) => v.getUint32(t + o, le);
  const ifd = (o: number) => {
    const tags = new Map<number, Entry>();
    if (t + o + 2 > v.byteLength) return tags;
    const n = u16(o);
    for (let i = 0; i < n; i++) {
      const e = o + 2 + i * 12;
      if (t + e + 12 > v.byteLength) break;
      tags.set(u16(e), { type: u16(e + 2), count: u32(e + 4), at: e + 8 });
    }
    return tags;
  };
  // Values longer than 4 bytes live at an offset; shorter ones sit inline.
  const dataAt = (e: Entry, size: number) => (e.count * size > 4 ? u32(e.at) : e.at);
  const rational = (e: Entry, i: number) => {
    const p = dataAt(e, 8) + i * 8;
    const d = u32(p + 4);
    return d ? u32(p) / d : NaN;
  };
  const ascii = (e: Entry) => {
    const p = dataAt(e, 1);
    let s = "";
    for (let i = 0; i < e.count - 1 && t + p + i < v.byteLength; i++) s += String.fromCharCode(v.getUint8(t + p + i));
    return s;
  };

  const ifd0 = ifd(u32(4));
  const out: Omit<PhotoMeta, "kind"> = { hasExif: true };

  const exifPtr = ifd0.get(0x8769);
  if (exifPtr) {
    const ex = ifd(u32(exifPtr.at));
    const dt = ex.get(0x9003) ?? ex.get(0x9004);
    const m = dt && ascii(dt).match(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2})/);
    if (m) out.takenAt = `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}`;
  }

  const gpsPtr = ifd0.get(0x8825);
  if (gpsPtr) {
    const g = ifd(u32(gpsPtr.at));
    const lat = g.get(2), lon = g.get(4), latRef = g.get(1), lonRef = g.get(3);
    if (lat && lon && lat.count >= 3 && lon.count >= 3) {
      const dms = (e: Entry) => rational(e, 0) + rational(e, 1) / 60 + rational(e, 2) / 3600;
      let la = dms(lat), lo = dms(lon);
      if (latRef && String.fromCharCode(v.getUint8(t + latRef.at)) === "S") la = -la;
      if (lonRef && String.fromCharCode(v.getUint8(t + lonRef.at)) === "W") lo = -lo;
      // A zeroed GPS block (0,0) means the camera had no fix.
      if (Number.isFinite(la) && Number.isFinite(lo) && !(la === 0 && lo === 0)) { out.lat = la; out.lon = lo; }
    }
  }
  return out;
}

/** Re-encode the photo without any metadata, for attaching to a complaint. */
export async function strippedCopy(file: File, maxSide = 2000): Promise<Blob | null> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((res) => c.toBlob(res, "image/jpeg", 0.88));
  } catch {
    return null;
  }
}
