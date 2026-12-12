import type { Result, Void } from "@pistonite/pure/result";

/** Error codes; Please arange from top to bottom (high level to low level) */
export type PistconErr =
    // network errors
    | "net_request_failed"
    | "net_bad_response"
    // config errors
    | "config_old_version"
    | "config_bad_format"
    | "config_bad_color_length"
    | "config_bad_color_name"
    // codec/png errors
    | "png_decode_error"
    | "png_encode_error"
    | "png_size_too_big"
    | "png_decode_unsupported_bitdepth"
    | "png_decode_unsupported_channels"
    | "png_decode_invalid_palette"
    // codec/pico errors
    | "pico_too_large"
    | "pico_bad_data"
    | "pico_bad_dimension"
    // codec/rgba errors
    | "rgba_empty_css"
    | "rgba_bad_css_hex"
    | "rgba_bad_css_hex_digit"
    | "rgba_bad_css_func"
    | "rgba_bad_css_func_expr"
    | "rgba_bad_css_decimal"
    // codec/base64 errors
    | "base64_decode"
    | "base64_encode"
    | "unknown";

export type PistconResult<T> = Result<T, PistconErr>;
export type PistconPromise<T> = Promise<Result<T, PistconErr>>;
export type PistconVoid = Void<PistconErr>;
export type PistconVoidPromise = Promise<Void<PistconErr>>;
