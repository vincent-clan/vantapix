import { Readable } from "node:stream";
import Busboy from "busboy";
import type { H3Event } from "h3";

export interface UploadedPart {
  filename: string;
  mime: string;
  data: Buffer;
}

export interface UploadForm {
  files: UploadedPart[];
  fields: Record<string, string>;
}

export interface UploadLimits {
  maxFiles: number;
  maxFileBytes: number;
  maxBatchBytes: number;
}

export function readUploadForm(
  event: H3Event,
  limits: UploadLimits,
): Promise<UploadForm> {
  const { promise, resolve, reject } = Promise.withResolvers<UploadForm>();
  const req = event.node.req;
  const contentType = req.headers["content-type"] || "";
  if (!contentType.toLowerCase().includes("multipart/form-data")) {
    reject(
      createError({
        statusCode: 415,
        statusMessage: eventT(event, "Send a multipart/form-data upload."),
      }),
    );
    return promise;
  }

  let busboy: ReturnType<typeof Busboy>;
  try {
    busboy = Busboy({
      headers: req.headers,
      limits: {
        files: limits.maxFiles,
        fileSize: limits.maxFileBytes,
        fields: 10,
        parts: limits.maxFiles + 12,
      },
    });
  } catch {
    reject(
      createError({
        statusCode: 400,
        statusMessage: eventT(event, "The multipart body is malformed."),
      }),
    );
    return promise;
  }

  const files: UploadedPart[] = [];
  const fields: Record<string, string> = {};
  let total = 0;
  let failed = false;
  let pending = 0;

  const fail = (message: string, statusCode = 413) => {
    if (failed) return;
    failed = true;
    reject(createError({ statusCode, statusMessage: message }));
  };

  busboy.on("field", (name, value) => {
    fields[name] = value;
  });

  busboy.on("file", (name, stream, info) => {
    pending += 1;
    const chunks: Buffer[] = [];
    let bytes = 0;
    let truncated = false;

    stream.on("limit", () => {
      truncated = true;
    });
    stream.on("data", (chunk: Buffer) => {
      bytes += chunk.length;
      total += chunk.length;
      if (total > limits.maxBatchBytes) {
        fail(
          eventT(
            event,
            "The upload is over the batch limit. Send fewer files or smaller files.",
          ),
        );
        stream.resume();
        return;
      }
      if (!truncated) chunks.push(chunk);
    });
    stream.on("end", () => {
      pending -= 1;
      if (truncated) {
        fail(
          eventT(event, "{file} is too large for this instance.", {
            file: info.filename || eventT(event, "This file"),
          }),
        );
        return;
      }
      if (!failed) {
        files.push({
          filename: info.filename || "image",
          mime: info.mimeType || "application/octet-stream",
          data: Buffer.concat(chunks),
        });
      }
    });
    stream.on("error", () =>
      fail(eventT(event, "A file stopped while it was being read."), 400),
    );
  });

  busboy.on("filesLimit", () =>
    fail(
      eventT(event, "Send {count} images at a time or fewer.", {
        count: limits.maxFiles,
      }),
    ),
  );
  busboy.on("fieldsLimit", () =>
    fail(eventT(event, "Too many form fields."), 400),
  );
  busboy.on("partsLimit", () =>
    fail(eventT(event, "Too many form parts."), 400),
  );
  busboy.on("error", () =>
    fail(eventT(event, "The upload could not be read."), 400),
  );
  busboy.on("close", () => {
    if (failed) return;
    if (pending !== 0) {
      fail(eventT(event, "The upload ended before every file was read."), 400);
      return;
    }
    if (files.length === 0) {
      reject(
        createError({
          statusCode: 400,
          statusMessage: eventT(event, "Choose at least one image."),
        }),
      );
      return;
    }
    resolve({ files, fields });
  });

  pipeRequestBody(event, req, busboy);
  return promise;
}

function pipeRequestBody(
  event: H3Event,
  req: H3Event["node"]["req"],
  busboy: ReturnType<typeof Busboy>,
): void {
  // Nitro's web-request presets (Netlify Functions, Workers, etc.) run H3 on a
  // mock Node request and expose the real web ReadableStream as `req.body`.
  const body = (req as unknown as { body?: unknown }).body ?? event._requestBody;
  if (body instanceof Uint8Array) {
    busboy.end(Buffer.from(body));
    return;
  }
  if (body && typeof (body as ReadableStream).getReader === "function") {
    const stream = Readable.fromWeb(
      body as import("node:stream/web").ReadableStream<Uint8Array>,
    );
    stream.on("error", () => busboy.destroy());
    stream.pipe(busboy);
    return;
  }
  if (body && typeof (body as NodeJS.ReadableStream).pipe === "function") {
    (body as NodeJS.ReadableStream).pipe(busboy);
    return;
  }
  req.pipe(busboy);
}
