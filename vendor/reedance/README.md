# Vendored Reedance Studio validator

Source: `khodehydro/reedance-desktop`, commit `d95f2051b58d0052201df67a265f2f8d1757759c`.
`main/validation.ts`, `shared/highlights.ts`, `shared/types.ts`, and the schemas and test fixtures in `contracts/` are copied from that commit. The sole source modification is the bundled validator's local `contractsDir()` fallback: because the bundle is in the repository root, it uses `path.join(__dirname, "contracts")`. The `REEDANCE_CONTRACTS_DIR` override is unchanged.

Rebuild the checked-in CommonJS bundle using `npm run build:contracts`. The validation code supports Studio-specific language widening and highlight extensions, so a successful check does not by itself prove compatibility with every Android build. The local package is not a complete `.rdpack` verifier.

`main/crypto/pack.ts`, `zip.ts`, `sign.ts`, and `appkey.ts` are copied unchanged from the same commit; `main/crypto/index.ts` is the local entrypoint. Rebuild `pack-primitives.cjs` with `npm run build:pack`. The fixed distribution keys are publicly embedded upstream; they are not secret and do not provide trustworthy publisher authentication against someone who can obtain them.
