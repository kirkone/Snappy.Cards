/**
 * Shorter share links: the parameter string is compressed with the browser's built-in
 * deflate and stored as `c=<version>.<base64url>`.
 *
 * The version makes it possible to change the format later without breaking links.
 * The lz format of the old app (`data=`) is intentionally not supported (#99).
 */

import { pipe } from "../fp/function";
import * as O from "../fp/option";
import * as R from "../fp/result";

export const COMPRESSED_PARAM = "c";
const FORMAT_VERSION = "1";

export type ExpandError =
    | Readonly<{ type: "UnknownVersion"; version: string }>
    | Readonly<{ type: "InvalidData" }>;

const transform = async (
    bytes: Uint8Array<ArrayBuffer>,
    stream: CompressionStream | DecompressionStream,
): Promise<Uint8Array<ArrayBuffer>> =>
    new Uint8Array(
        await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer(),
    );

const toBase64Url = (bytes: Uint8Array): string =>
    btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""))
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replace(/=+$/, "");

const fromBase64Url = (text: string): Uint8Array<ArrayBuffer> =>
    Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (char) =>
        char.charCodeAt(0),
    );

/** Compresses a parameter string into the `c=` parameter. */
export const compressParams = async (params: string): Promise<string> => {
    const compressed = await transform(
        new TextEncoder().encode(params),
        new CompressionStream("deflate-raw"),
    );

    return `${COMPRESSED_PARAM}=${FORMAT_VERSION}.${toBase64Url(compressed)}`;
};

const splitVersion = (value: string): R.Result<string, ExpandError> => {
    const [version = "", data = ""] = value.split(".", 2);

    return version === FORMAT_VERSION ? R.ok(data) : R.err({ type: "UnknownVersion", version });
};

const decompress = (data: string): Promise<R.Result<string, ExpandError>> =>
    R.fromPromise(
        async () =>
            new TextDecoder("utf-8", { fatal: true }).decode(
                await transform(fromBase64Url(data), new DecompressionStream("deflate-raw")),
            ),
        (): ExpandError => ({ type: "InvalidData" }),
    );

/**
 * Turns a compressed parameter string back into the plain one.
 * Parameter strings without `c=` are returned unchanged.
 */
export const expandParams = async (params: string): Promise<R.Result<string, ExpandError>> =>
    pipe(
        new URLSearchParams(params).get(COMPRESSED_PARAM),
        O.fromNullable,
        O.match({
            onNone: async () => R.ok(params),
            onSome: async (value) =>
                pipe(
                    splitVersion(value),
                    R.match({
                        onErr: async (error) => R.err(error),
                        onOk: decompress,
                    }),
                ),
        }),
    );
