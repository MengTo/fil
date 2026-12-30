import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { proof } from "./print.mjs";

export async function makePressProof(
  source,
  dir,
  width,
  bleed,
  icc,
  definition,
) {
  if (!Number.isFinite(bleed) || bleed <= 0 || bleed > 20)
    throw Error("Explicit bleed in mm required");
  const profile = fs.readFileSync(icc);
  if (
    profile.toString("ascii", 16, 20) !== "CMYK" ||
    profile.toString("ascii", 36, 40) !== "acsp" ||
    profile.toString("ascii", 12, 16) !== "prtr"
  )
    throw Error("Expected CMYK printer profile");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ptf-"));
  try {
    const frames = JSON.parse(fs.readFileSync(source)).children;
    const summary = JSON.parse(fs.readFileSync(path.join(dir, "report.json")));
    if (
      !summary.frames.every(
        (f, i) =>
          f.svg && f.width === frames[i].width && f.height === frames[i].height,
      )
    )
      throw Error("Vector source required");
    for (const n of frames) {
      if (
        !/^#[a-f0-9]{6}$/i.test(n.fill) ||
        n.rotation ||
        n.cornerRadius ||
        n.children?.some(
          (v) =>
            v.rotation ||
            v.x < 0 ||
            v.y < 0 ||
            v.x + v.width >= n.width ||
            v.y + v.height >= n.height,
        )
      )
        throw Error("Review edge artwork manually");
    }
    fs.writeFileSync(path.join(tmp, "profile.icc"), profile);
    const ps = fs
      .readFileSync(definition, "utf8")
      .replaceAll("(ISO Coated sb.icc)", "(profile.icc)")
      .replaceAll("(Title)", "(Vector print proof)")
      .replace("(CGATS TR001)", "(Custom)")
      .replace(
        "(Commercial and specialty printing)",
        "(Proof with supplied CMYK output profile)",
      )
      .replace("(none)", "(See embedded ICC profile)");
    if (!ps.includes("(profile.icc)")) throw Error("Unexpected GS template");
    fs.writeFileSync(path.join(tmp, "proof.ps"), ps);
    fs.copyFileSync(
      path.join(dir, "report.json"),
      path.join(tmp, "report.json"),
    );
    await proof(source, tmp, width, bleed);
    for (const frame of summary.frames) {
      const out = path.join(dir, frame.id + "-PDFX4.pdf");
      const result = spawnSync(
        "gs",
        [
          "-q",
          "-dSAFER",
          "-dBATCH",
          "-dNOPAUSE",
          "-dPDFX=4",
          "-sDEVICE=pdfwrite",
          "-sColorConversionStrategy=CMYK",
          "-sOutputICCProfile=profile.icc",
          "--permit-file-read=profile.icc",
          "-sOutputFile=out.pdf",
          "proof.ps",
          frame.id + "-RGB.pdf",
        ],
        { cwd: tmp, encoding: "utf8" },
      );
      if (
        result.error ||
        result.status !== 0 ||
        /error|warning|invalid/i.test(result.stdout + result.stderr)
      )
        throw Error(result.stdout + result.stderr + String(result.error || ""));
      fs.copyFileSync(
        path.join(tmp, "out.pdf"),
        out,
        fs.constants.COPYFILE_EXCL,
      );
      fs.chmodSync(out, 0o600);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
