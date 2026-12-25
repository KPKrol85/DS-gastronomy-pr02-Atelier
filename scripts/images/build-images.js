const net = require("net");
const os = require("os");
const path = require("path");
const fs = require("fs/promises");
const { Buffer } = require("buffer");
const { once } = require("events");
const { setTimeout: delay } = require("timers/promises");
const fg = require("fast-glob");
const sharp = require("sharp");
const { sourceNames } = require("./responsive-masters.js");

const ROOT = path.resolve(__dirname, "..", "..");
const ASSETS_DIR = path.join(ROOT, "assets");
const SRC_DIR = path.join(ASSETS_DIR, "img-src");
const OUT_DIR = path.join(ASSETS_DIR, "img-optimized");
// Siblings of the output, so replacing it takes only directory renames within one filesystem.
const STAGING_DIR = path.join(ASSETS_DIR, ".img-optimized.staging");
const PREVIOUS_DIR = path.join(ASSETS_DIR, ".img-optimized.previous");

const RASTER_EXTS = [".jpg", ".jpeg", ".png"];
const SVG_EXT = ".svg";
// Only "warning" rejects damaged JPEG data; the more lenient levels encode it as if it were intact.
const DECODE_OPTIONS = { failOn: "warning" };
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
// What XML allows before the root element: a byte order mark, instructions, comments and a document type.
const SVG_PROLOG = /^(?:\xEF\xBB\xBF)?(?:\s|<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE(?:[^>"'[]|"[^"]*"|'[^']*'|\[[\s\S]*?\](?=\s*>))*>)*/;
const SVG_ROOT = /^<((?:[\w.-]+:)?svg)(?=[\s/>])((?:[^"'>]|"[^"]*"|'[^']*')*)>/;
// Windows reports these while an antivirus, indexer or editor briefly holds a file.
const TRANSIENT_ERRORS = ["EACCES", "EBUSY", "EPERM"];
const RENAME_DELAYS = [100, 200, 400, 800, 1600];
const REMOVE_OPTIONS = { recursive: true, force: true, maxRetries: 5, retryDelay: 200 };

let receivedSignal = null;

// A failure with a known cause: the stage names what failed, the message what to do about it.
class BuildError extends Error {
  constructor(stage, message, cause) {
    super(cause ? `${message}\n  Cause: ${cause.message}` : message, { cause });
    this.stage = stage;
  }
}

function display(file) {
  const relative = path.relative(ROOT, file).split(path.sep).join("/");
  return path.extname(relative) ? relative : `${relative}/`;
}

async function pathExists(p) {
  try {
    await fs.lstat(p);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

function assertNotInterrupted() {
  if (receivedSignal) throw new BuildError("Generation", `Interrupted by ${receivedSignal}.`);
}

/*
 One run at a time, because the staging and backup directories have fixed names. The lock is a listening
 socket instead of a file: Windows and Linux grant its name to a single process and free it as soon as
 that process ends, however it ends. No abandoned lock is left there, so no run ever has to remove one and
 risk taking it from another run. The directory identity names it, whatever path leads to the checkout.
*/
function lockAddress({ dev, ino }) {
  const name = `atelier-images-build-${dev}-${ino}`;
  if (process.platform === "win32") return `\\\\.\\pipe\\${name}`;
  // Abstract sockets exist only on Linux. Elsewhere a killed run leaves a socket file, which only a person may delete.
  return process.platform === "linux" ? `\0${name}` : path.join(os.tmpdir(), `${name}.sock`);
}

async function acquireLock() {
  await fs.mkdir(ASSETS_DIR, { recursive: true });
  const address = lockAddress(await fs.stat(ASSETS_DIR, { bigint: true }));
  const lock = net.createServer((socket) => socket.destroy());
  lock.unref();
  lock.listen(address);
  try {
    await once(lock, "listening");
  } catch (error) {
    if (error.code !== "EADDRINUSE") throw error;
    throw new BuildError("Startup", "Another image build is running in this repository. Wait for it to finish and run the command again."
      + (address.endsWith(".sock") ? ` If no build is running, delete ${address}.` : ""));
  }
  return lock;
}

async function moveDirectory(from, to) {
  for (const wait of RENAME_DELAYS) {
    try {
      return await fs.rename(from, to);
    } catch (error) {
      if (!TRANSIENT_ERRORS.includes(error.code)) throw error;
      await delay(wait);
    }
  }
  return fs.rename(from, to);
}

// Leftovers never invalidate the output, and the next run removes them.
async function discard(target) {
  try {
    await fs.rm(target, REMOVE_OPTIONS);
  } catch (error) {
    console.warn(`[images] Could not remove ${display(target)} (${error.message}). The next run will retry.`);
  }
}

/*
 Finishes what an interrupted run left behind. The two renames in replaceOutput() leave the backup
 either without an output, where it is restored, or beside the new output, where it is obsolete. The
 backup, the staging directory and an output together mean that the output was recreated by hand after
 an unfinished replacement, so none of them is deleted.
*/
async function recoverInterruptedRun() {
  if (await pathExists(PREVIOUS_DIR)) {
    if (!(await pathExists(OUT_DIR))) {
      try {
        await moveDirectory(PREVIOUS_DIR, OUT_DIR);
      } catch (error) {
        throw recoveryError(error);
      }
      console.warn(`[images] Restored ${display(OUT_DIR)} from the backup left by an interrupted run.`);
    } else if (await pathExists(STAGING_DIR)) {
      throw new BuildError("Recovery", `${display(OUT_DIR)} was recreated while ${display(PREVIOUS_DIR)} still held `
        + `the backup from an unfinished replacement. Check which one to keep, delete ${display(PREVIOUS_DIR)} and run the command again.`);
    }
  }
  try {
    await fs.rm(STAGING_DIR, REMOVE_OPTIONS);
    await fs.rm(PREVIOUS_DIR, REMOVE_OPTIONS);
  } catch (error) {
    throw new BuildError("Recovery", `Could not remove the leftovers of an interrupted run; ${display(OUT_DIR)} was not changed. `
      + "Close programs using them and run the command again.", error);
  }
}

function parseSizeFromName(filename) {
  const match = filename.match(/-(\d+)x(\d+)(?=\.[^.]+$)/);
  if (!match) return null;
  return { width: parseInt(match[1], 10), height: parseInt(match[2], 10) };
}

// Every file one source name produces, named relative to the output directory.
function outputsOf(relPath) {
  const ext = path.extname(relPath).toLowerCase();
  if (ext === SVG_EXT) return [{ path: relPath, format: "svg" }];

  const baseRel = relPath.slice(0, -ext.length);
  return [
    { path: `${baseRel}.webp`, format: "webp", options: { quality: 75 } },
    // sharp 0.35 defaults AVIF to the "iq" tune; "ssim" keeps the encoder behaviour the committed images were built with.
    { path: `${baseRel}.avif`, format: "avif", options: { quality: 45, tune: "ssim" } },
    ext === ".png"
      ? { path: baseRel + ext, format: "png", options: { quality: 80, compressionLevel: 9, adaptiveFiltering: true } }
      : { path: baseRel + ext, format: "jpeg", options: { quality: 82, mozjpeg: true } },
  ];
}

async function planImages() {
  const stats = await fs.stat(SRC_DIR).catch(() => null);
  if (!stats || !stats.isDirectory()) {
    throw new BuildError("Source validation", `Source directory ${display(SRC_DIR)} does not exist. Restore it and run the command again.`);
  }

  const entries = await fg(["**/*.*"], { cwd: SRC_DIR, dot: false });
  const images = entries
    .filter((rel) => [...RASTER_EXTS, SVG_EXT].includes(path.extname(rel).toLowerCase()))
    .flatMap((rel) => sourceNames(rel).map((name) => ({ rel, name, srcPath: path.join(SRC_DIR, rel), outputs: outputsOf(name) })));
  if (!images.length) {
    throw new BuildError("Source validation", `${display(SRC_DIR)} contains no supported images (${[...RASTER_EXTS, SVG_EXT].join(", ")}). `
      + "Add source images and run the command again.");
  }
  return images;
}

// Compared without letter case, because Windows and macOS store such names as one file.
function outputConflicts(images) {
  const sources = new Map();
  for (const image of images) {
    for (const output of image.outputs) {
      const key = output.path.toLowerCase();
      sources.set(key, [...(sources.get(key) || []), image.rel]);
    }
  }
  const conflicts = new Map();
  for (const [output, rels] of sources) {
    if (rels.length < 2) continue;
    const names = rels.sort().join(" and ");
    conflicts.set(names, [...(conflicts.get(names) || []), output]);
  }
  return [...conflicts].map(([names, outputs]) => `${names} would both produce ${outputs.join(", ")}; keep only one of these sources`);
}

/*
 SVG files are copied, not rendered, so they have to be well-formed but may have nothing to render, like
 a symbol sprite. The decoder therefore reads a copy whose root element has a size and is not hidden:
 every error it still reports concerns the document itself. The latin1 encoding keeps all other bytes.
*/
async function checkSvg(srcPath) {
  const markup = await fs.readFile(srcPath, "latin1");
  const [prolog] = markup.match(SVG_PROLOG);
  const root = markup.slice(prolog.length).match(SVG_ROOT);
  if (!root || !(prolog + root[0]).includes(SVG_NAMESPACE)) {
    throw new Error(`The document does not start with an <svg> element in the ${SVG_NAMESPACE} namespace`);
  }
  const [startTag, name, attributes] = root;
  const renamed = attributes.replace(/(\s)(width|height|viewBox|style|display)(?=\s*=)/g, "$1_$2");
  const renderable = `${prolog}<${name} width="1" height="1"${renamed}>${markup.slice(prolog.length + startTag.length)}`;
  await sharp(Buffer.from(renderable, "latin1"), { unlimited: true }).metadata();
}

// Decodes every source in full and reports all problems at once, before anything is written.
async function validateSources(images) {
  const problems = outputConflicts(images);
  for (const [rel, srcPath] of new Map(images.map((image) => [image.rel, image.srcPath]))) {
    assertNotInterrupted();
    try {
      if (path.extname(rel).toLowerCase() === SVG_EXT) await checkSvg(srcPath);
      else await sharp(srcPath, DECODE_OPTIONS).raw().toBuffer();
    } catch (error) {
      problems.push(`${rel}: ${error.message.trim()}`);
    }
  }
  if (problems.length) {
    throw new BuildError("Source validation", `Fix these problems in ${display(SRC_DIR)}:\n${problems.map((problem) => `  - ${problem}`).join("\n")}`);
  }
}

async function buildRaster({ name, srcPath, outputs }) {
  const size = parseSizeFromName(name);

  const img = sharp(srcPath, DECODE_OPTIONS);
  const meta = await img.metadata();

  let pipeline = img;
  if (size && (meta.width !== size.width || meta.height !== size.height)) {
    pipeline = pipeline.resize(size.width, size.height, { fit: "cover", position: "centre" });
  }

  // Every encoder has to finish before a failure may remove the directory they write to.
  const results = await Promise.allSettled(
    outputs.map((output) => pipeline.clone()[output.format](output.options).toFile(path.join(STAGING_DIR, output.path)))
  );
  const failed = results.find((result) => result.status === "rejected");
  if (failed) throw failed.reason;
}

async function generateImages(images) {
  await fs.mkdir(STAGING_DIR);
  for (const image of images) {
    assertNotInterrupted();
    try {
      await fs.mkdir(path.join(STAGING_DIR, path.dirname(image.rel)), { recursive: true });
      if (image.outputs[0].format === "svg") await fs.copyFile(image.srcPath, path.join(STAGING_DIR, image.rel));
      else await buildRaster(image);
    } catch (error) {
      throw new BuildError("Generation", `Could not generate the variants of ${display(image.srcPath)}.`, error);
    }
  }
}

// Throws unless the staged file is an exact copy of its SVG source or a fully decodable image in the planned format.
async function checkStagedImage(output, srcPath) {
  // Read into memory: Sharp may keep a file it opened by path, which blocks the rename on Windows.
  const content = await fs.readFile(path.join(STAGING_DIR, output.path));
  if (output.format === "svg") {
    if (!content.equals(await fs.readFile(srcPath))) throw new Error("differs from its source");
    return;
  }
  const image = sharp(content, DECODE_OPTIONS);
  const { format } = await image.metadata();
  if ((format === "heif" ? "avif" : format) !== output.format) throw new Error(`expected ${output.format}, found ${format}`);
  // The header alone reads correctly even when the pixel data behind it is cut off or damaged.
  await image.raw().toBuffer().catch((error) => {
    throw new Error(`cannot be decoded (${error.message.trim()})`);
  });
}

// The staged tree must hold exactly the planned files, and each of them has to be intact.
async function verifyStagedImages(images) {
  const problems = [];
  const staged = new Set(await fg(["**/*"], { cwd: STAGING_DIR, dot: true }));
  for (const { srcPath, outputs } of images) {
    for (const output of outputs) {
      assertNotInterrupted();
      if (!staged.delete(output.path)) {
        problems.push(`${output.path}: missing`);
        continue;
      }
      try {
        await checkStagedImage(output, srcPath);
      } catch (error) {
        problems.push(`${output.path}: ${error.message.trim()}`);
      }
    }
  }
  problems.push(...[...staged].map((file) => `${file}: unexpected file`));
  if (problems.length) {
    throw new BuildError("Generation", `The generated image set is incomplete or damaged:\n${problems.map((problem) => `  - ${problem}`).join("\n")}`);
  }
}

function recoveryError(cause) {
  return new BuildError("Recovery", `${display(OUT_DIR)} is missing and could not be restored. `
    + `The previous images are preserved in ${display(PREVIOUS_DIR)}. Close programs using these directories and `
    + `run the command again, which restores them first, or rename the directory to ${path.basename(OUT_DIR)} yourself.`, cause);
}

// The previous output is only renamed aside here; it is deleted after the new one is in place.
async function replaceOutput() {
  let hasPrevious = true;
  try {
    await moveDirectory(OUT_DIR, PREVIOUS_DIR);
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw new BuildError("Replacement", `Could not move ${display(OUT_DIR)} aside; it was left unchanged. `
        + "Close programs using this directory and run the command again.", error);
    }
    hasPrevious = false;
  }

  try {
    await moveDirectory(STAGING_DIR, OUT_DIR);
  } catch (error) {
    if (hasPrevious) {
      try {
        await moveDirectory(PREVIOUS_DIR, OUT_DIR);
      } catch (rollbackError) {
        throw recoveryError(rollbackError);
      }
    }
    throw new BuildError("Replacement", `Could not move the new images to ${display(OUT_DIR)}; `
      + `${hasPrevious ? "the previous images were restored" : "there was no previous output to restore"}. `
      + "Close programs using this directory and run the command again.", error);
  }
}

async function buildAll() {
  const lock = await acquireLock();
  try {
    await recoverInterruptedRun();
    const images = await planImages();
    await validateSources(images);
    try {
      await generateImages(images);
      await verifyStagedImages(images);
      await replaceOutput();
    } catch (error) {
      // After a failed rollback the staged and the previous images are the only copies left.
      if (error.stage !== "Recovery") await discard(STAGING_DIR);
      throw error;
    }
    await discard(PREVIOUS_DIR);
    console.log(`[images] Generated ${images.flatMap((image) => image.outputs).length} files in ${display(OUT_DIR)} from ${new Set(images.map((image) => image.rel)).size} sources.`);
  } finally {
    lock.close();
  }
}

// A signal is acted on between images, so running encoders finish and the replacement is never cut short.
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => {
    receivedSignal = signal;
  });
}

buildAll().catch((error) => {
  console.error(error.stage ? `[images] ${error.stage} failed: ${error.message}` : error);
  if (["Source validation", "Generation"].includes(error.stage)) {
    console.error(`[images] ${display(OUT_DIR)} was not replaced.`);
  }
  process.exitCode = receivedSignal ? 128 + os.constants.signals[receivedSignal] : 1;
});
