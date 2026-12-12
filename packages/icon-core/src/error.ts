export type PistconErr =
    // codec/png errors
    | "png_decode_error"
    | "png_encode_error"
    | "png_size_too_big"
    | "png_decode_unsupported_bitdepth"
    | "png_decode_unsupported_channels"
    | "png_decode_invalid_palette"
    // codec/nib errors
    | "nib_bad_palette"
    | "nib_bad_dimension"
    | "nib_bad_control"
    | "nib_bad_data"
    | "unknown";
